// First decide if a response can be assessed. Invalid drawings and unavailable
// tooling must never turn into attempts. Only a valid comparison can do that.
import { inchiKey, readMol, dou, loadRDKit } from './spec.js';
import { checkProduct } from './product.js';

export async function examine(sk, { load = loadRDKit, timeout = 12000 } = {}) {
  const info = sk.inspect();
  if (info.status !== 'valid') return info;
  if (info.net !== 0) return { status: 'charge', message: 'This task expects a neutral structure. Check the formal charges and implied hydrogens.' };
  const rev = sk.revision();
  let rd, timer;
  try {
    rd = await Promise.race([load(), new Promise((_,reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), timeout);
    })]);
  } catch (e) {
    return e?.message === 'timeout'
      ? { status:'timeout', message:'The local checker took too long. Your drawing is still here. Retry the check in a moment.' }
      : { status:'unavailable', message:'The local checker could not load. Reconnect to download it, then retry. No attempt was counted.' };
  } finally { clearTimeout(timer); }
  if (rev !== sk.revision()) return { status:'changed', message:'Your drawing changed while it was being checked. Submit again.' };
  let key;
  try { key = inchiKey(rd, info.smiles); } catch { /* No readable InChI for this graph. */ }
  if (!key) return { status:'invalid', message:'The checker could not read this structure. Check bond orders, ring closures and charges.' };
  return { ...info, rd, key };
}

// Use just one distinguishing feature. The learner can repair the drawing
// without seeing a target or being told to undo a correct alternative.
export function mismatch(rd, smiles, targets, unchanged = false) {
  if (unchanged) return 'That is the starting material. Which bond changes when the reagent reacts?';
  const given = readMol(rd, smiles), expected = targets.map(s => readMol(rd, s)).filter(Boolean);
  const generic = 'Look at which atoms are directly joined. Check the site of the new bond.';
  if (!given || !expected.length) return generic;
  const carbon = g => g.formula.count.C || 0, n = carbon(given);
  const sameC = expected.filter(g => carbon(g) === n);
  if (!sameC.length) return `You drew ${n} carbon${n === 1 ? '' : 's'}. Trace the carbon skeleton and check which carbons are added or removed.${expected.every(g => carbon(g) > n) ? ' The chain or a branch is short.' : expected.every(g => carbon(g) < n) ? ' There are extra carbons.' : ''}`;
  const sameUnsat = sameC.filter(g => dou(g.formula.count) === dou(given.formula.count));
  if (!sameUnsat.length) return 'The carbon count fits. Recount rings and π bonds. A triple bond contributes two units of unsaturation.';
  const family = g => g.groups.map(t => t.id).sort().join(',');
  if (!sameUnsat.some(g => family(g) === family(given))) return 'The carbon count and unsaturation fit. Recheck the functional group, especially which atom carries each bond.';
  if (sameUnsat.some(g => g.formula.text === given.formula.text && family(g) === family(given)))
    return 'The formula and functional groups fit. Check the position of each substituent and where the new bond was made.';
  return generic;
}

export function judgePrediction(x, checked, geometry) {
  if (checked.status !== 'valid') return checked;
  if (x.geometry && !geometry) return { status:'incomplete', message:'Choose E or Z before submitting.' };
  const { hit, correct } = checkProduct(x, checked.key, geometry);
  const note = correct ? '' : hit >= 0 ? `Connectivity matched. The required configuration is ${x.geometry}.`
    : mismatch(checked.rd, checked.smiles, [x.product,...(x.alts || [])], checked.key.slice(0,14) === x.startKey);
  return { status: correct ? 'correct' : 'mismatch', hit, correct, note };
}
