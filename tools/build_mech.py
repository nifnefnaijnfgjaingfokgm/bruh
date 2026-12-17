"""Build data/mechanisms.json: original arrow-pushing exercises.
Atoms: (id, label, x, y, lone pairs, charge). Label '' is a bare skeletal vertex.
Optional: ca = where the charge sits, lpa = where the lone pairs sit (degrees clockwise from the right), for crowded atoms.
Arrows: (source, target). Source 'lp:ID' or 'b:ID-ID'; target 'ID' (atom) or 'b:ID-ID' (bond).
Usage: python -I -X utf8 tools/build_mech.py data/mechanisms.json"""
import json, sys

def A(i, t, x, y, lp=0, c=None, ca=None, lpa=None):
    d = {'id': i, 't': t, 'x': x, 'y': y}
    if lp: d['lp'] = lp
    if c: d['c'] = c
    if ca is not None: d['ca'] = ca
    if lpa: d['lpa'] = lpa
    return d

def step(note, atoms, bonds, arrows=(), after='', alts=None, say=None):
    """say: optional captions for Watch mode, one per arrow (None keeps the generated caption).
    Use it where the generated one would be unclear, e.g. two atoms with the same label."""
    d = {'note': note, 'atoms': atoms, 'bonds': [list(b) for b in bonds], 'arrows': [list(a) for a in arrows], 'after': after}
    if alts: d['alts'] = [[list(a) for a in s] for s in alts]
    if say: assert len(say) == len(arrows); d['say'] = list(say)
    return d

def methyls(c, pts, pre='M'):
    return [A(f'{pre}{k}', 'CH₃', x, y) for k, (x, y) in enumerate(pts, 1)], [(c, f'{pre}{k}') for k in range(1, len(pts) + 1)]

M = []
def mech(id, title, ch, kind, steps, summary):
    M.append({'id': id, 'title': title, 'ch': ch, 'kind': kind, 'summary': summary, 'steps': steps})

# 1 SN2
mech('sn2', 'SN2: hydroxide + bromomethane', 7, 'Substitution', [
  step('Hydroxide attacks bromomethane. Draw both arrows of this one-step reaction.',
    [A('O', 'HO', 90, 120, 3, '-'), A('C', 'C', 250, 120), A('H1', 'H', 250, 68), A('H2', 'H', 212, 162), A('H3', 'H', 288, 162), A('Br', 'Br', 370, 120, 3)],
    [('C', 'H1'), ('C', 'H2'), ('C', 'H3'), ('C', 'Br')],
    [('lp:O', 'C'), ('b:C-Br', 'Br')],
    'One step: the O–C bond forms as the C–Br bond breaks. Hydroxide attacks from the back, opposite bromine, so a stereocenter here would be inverted.'),
  step('Products: methanol and bromide.', [A('O', 'HO', 160, 120, 2), A('C', 'CH₃', 240, 120), A('Br', 'Br', 380, 120, 4, '-')], [('O', 'C')])
], 'Concerted backside attack; rate depends on both the substrate and the nucleophile.')

# 2 SN1
def tbutyl(x, y, flat=False):
    """Three methyls around a carbon at (x, y) whose fourth bond goes right; flat: a carbocation, 120 degrees apart."""
    pts = [(31, -54), (-62, 0), (31, 54)] if flat else [(0, -60), (-64, 0), (0, 60)]
    ms, bs = methyls('C', [(x + dx, y + dy) for dx, dy in pts])
    ms[1]['t'] = 'H₃C'
    return ms, bs
m, mb = tbutyl(220, 120)
m2, mb2 = tbutyl(200, 120)
mc, mbc = tbutyl(200, 120, flat=True)
m3, mb3 = tbutyl(170, 120)
WATER = [135, 225]
mech('sn1', 'SN1: tert-butyl bromide in water', 7, 'Substitution', [
  step('Step 1 of 3: the leaving group leaves on its own.',
    [A('C', 'C', 220, 120), *m, A('Br', 'Br', 330, 120, 3)], [*mb, ('C', 'Br')],
    [('b:C-Br', 'Br')],
    'The C–Br bond breaks with bromide taking both electrons. This slow step makes a tertiary carbocation, so the rate depends only on the substrate.'),
  step('Step 2 of 3: water meets the carbocation.',
    [A('C', 'C', 200, 120, 0, '+', ca=-120), *mc, A('O', 'O', 340, 120, 2, lpa=WATER), A('Ha', 'H', 385, 88), A('Hb', 'H', 385, 152)], [*mbc, ('O', 'Ha'), ('O', 'Hb')],
    [('lp:O', 'C')],
    "Water's lone pair bonds to the carbocation's empty p orbital, giving an oxonium ion."),
  step('Step 3 of 3: lose a proton.',
    [A('C', 'C', 170, 120), *m3, A('O', 'O', 265, 120, 1, '+', ca=-135), A('Ha', 'H', 275, 68), A('Hb', 'H', 335, 140), A('W', 'O', 430, 150, 2, lpa=WATER), A('W1', 'H', 465, 118), A('W2', 'H', 465, 182)],
    [*mb3, ('C', 'O'), ('O', 'Ha'), ('O', 'Hb'), ('W', 'W1'), ('W', 'W2')],
    [('lp:W', 'Hb'), ('b:O-Hb', 'O')],
    'A second water takes the proton, leaving neutral tert-butanol.',
    alts=[[('lp:W', 'Ha'), ('b:O-Ha', 'O')]]),
  step('Products: tert-butanol and hydronium.', [A('C', 'C', 200, 120), *m2, A('O', 'OH', 285, 120, 2), A('X', 'H₃O', 420, 120, 1, '+')], [*mb2, ('C', 'O')])
], 'Ionization first (slow), then capture by the nucleophile, then proton transfer.')

# 3 E2
mech('e2', 'E2: ethoxide + 2-bromopropane', 7, 'Elimination', [
  step('Ethoxide acts as a base. Draw the three arrows of this one-step elimination.',
    [A('O', 'EtO', 70, 55, 3, '-'), A('H1', 'H', 185, 62), A('Cb', 'CH₂', 200, 120), A('Ca', 'C', 290, 120), A('Hc', 'H', 290, 66), A('Me', 'CH₃', 365, 100), A('Br', 'Br', 305, 185, 3)],
    [('Cb', 'H1'), ('Cb', 'Ca'), ('Ca', 'Hc'), ('Ca', 'Me'), ('Ca', 'Br')],
    [('lp:O', 'H1'), ('b:Cb-H1', 'b:Cb-Ca'), ('b:Ca-Br', 'Br')],
    'All at once: the base pulls off a β-hydrogen, the C–H electrons become the new π bond, and bromide leaves. The H and Br must be anti-periplanar.'),
  step('Products: propene, ethanol and bromide.', [A('Cb', 'H₂C', 190, 120), A('Ca', 'CH', 280, 120), A('Me', 'CH₃', 350, 150), A('E', 'EtOH', 100, 50, 2), A('Br', 'Br', 400, 60, 4, '-')], [('Cb', 'Ca', 2), ('Ca', 'Me')])
], 'Concerted: base, β-hydrogen and leaving group act together; anti-periplanar geometry required.')

# 4 E1 dehydration
mech('e1', 'E1: dehydration of tert-butanol', 12, 'Elimination', [
  step('Step 1 of 3: the acid protonates the alcohol.',
    [A('C', 'C', 170, 120), *m3, A('O', 'O', 260, 120, 2, lpa=[-90, 0]), A('Ho', 'H', 290, 165), A('Ha', 'H', 360, 100), A('Ow', 'O', 430, 100, 1, '+', ca=135), A('W1', 'H', 470, 70), A('W2', 'H', 470, 130)],
    [*mb3, ('C', 'O'), ('O', 'Ho'), ('Ha', 'Ow'), ('Ow', 'W1'), ('Ow', 'W2')],
    [('lp:O', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'Protonating the OH turns it into water, a far better leaving group than hydroxide.'),
  step('Step 2 of 3: the leaving group leaves.',
    [A('C', 'C', 170, 120), *m3, A('O', 'O', 265, 120, 1, '+', ca=-135), A('H1', 'H', 295, 78), A('H2', 'H', 295, 162)],
    [*mb3, ('C', 'O'), ('O', 'H1'), ('O', 'H2')],
    [('b:C-O', 'O')],
    'Water leaves with the C–O electrons, giving the tertiary carbocation. This is the slow step.'),
  step('Step 3 of 3: lose a β-proton.',
    [A('C', 'C', 210, 110, 0, '+'), A('M1', 'CH₃', 210, 50), A('M2', 'H₃C', 150, 140), A('Cb', 'CH₂', 290, 150), A('Hb', 'H', 320, 205), A('W', 'O', 430, 195, 2, lpa=WATER), A('W1', 'H', 465, 165), A('W2', 'H', 465, 225)],
    [('C', 'M1'), ('C', 'M2'), ('C', 'Cb'), ('Cb', 'Hb'), ('W', 'W1'), ('W', 'W2')],
    [('lp:W', 'Hb'), ('b:Cb-Hb', 'b:C-Cb')],
    'Water removes a proton from a carbon next to the cation, and the C–H electrons form the C=C bond.'),
  step('Products: 2-methylpropene and hydronium.', [A('C', 'C', 210, 120), A('M1', 'CH₃', 210, 60), A('M2', 'H₃C', 150, 150), A('Cb', 'CH₂', 290, 150), A('X', 'H₃O', 420, 120, 1, '+')], [('C', 'M1'), ('C', 'M2'), ('C', 'Cb', 2)])
], 'Protonate, ionize, deprotonate. The most substituted alkene usually wins (Zaitsev).')

# 5 HBr addition
mech('hbr', 'Adding HBr to propene', 8, 'Addition', [
  step('Step 1 of 2: the π bond meets H–Br.',
    [A('C1', 'H₂C', 150, 130), A('C2', 'CH', 235, 130), A('C3', 'CH₃', 305, 100), A('H', 'H', 150, 50), A('Br', 'Br', 240, 45, 3)],
    [('C1', 'C2', 2), ('C2', 'C3'), ('H', 'Br')],
    [('b:C1-C2', 'H'), ('b:H-Br', 'Br')],
    'The π electrons take the proton. The H goes to the CH₂ end so the positive charge sits on the more substituted carbon (Markovnikov), and bromide leaves.'),
  step('Step 2 of 2: bromide meets the carbocation.',
    [A('C1', 'H₃C', 150, 120), A('C2', 'CH', 235, 120, 0, '+'), A('C3', 'CH₃', 305, 90), A('Br', 'Br', 310, 185, 4, '-')],
    [('C1', 'C2'), ('C2', 'C3')],
    [('lp:Br', 'C2')], 'Bromide bonds to the secondary carbocation.'),
  step('Product: 2-bromopropane.', [A('C1', 'H₃C', 150, 120), A('C2', 'CH', 235, 120), A('C3', 'CH₃', 305, 90), A('Br', 'Br', 250, 185, 3)], [('C1', 'C2'), ('C2', 'C3'), ('C2', 'Br')])
], 'Electrophilic addition through the more stable carbocation.')

# 6 Br2 addition
mech('br2', 'Adding Br₂ to ethene', 8, 'Addition', [
  step('Step 1 of 2: the π bond meets Br₂. Show all the electron pairs that form the bridged bromonium ion.',
    [A('C1', 'H₂C', 195, 160), A('C2', 'CH₂', 295, 160), A('B1', 'Br', 245, 92, 3), A('B2', 'Br', 245, 28, 3)],
    [('C1', 'C2', 2), ('B1', 'B2')],
    [('b:C1-C2', 'B1'), ('lp:B1', 'C1'), ('b:B1-B2', 'B2')],
    'The π bond attacks one bromine as the Br–Br bond breaks, and that bromine uses a lone pair to bridge to the other carbon: a three-membered bromonium ion.',
    alts=[[('b:C1-C2', 'B1'), ('lp:B1', 'C2'), ('b:B1-B2', 'B2')]]),
  step('Step 2 of 2: bromide opens the bromonium ion.',
    [A('C1', 'H₂C', 195, 140), A('C2', 'CH₂', 295, 140), A('B1', 'Br', 245, 75, 2, '+'), A('B2', 'Br', 120, 210, 4, '-')],
    [('C1', 'C2'), ('C1', 'B1'), ('C2', 'B1')],
    [('lp:B2', 'C1'), ('b:C1-B1', 'B1')],
    'Bromide attacks from the side opposite the bridge, so the two bromines end up anti.',
    alts=[[('lp:B2', 'C2'), ('b:C2-B1', 'B1')]]),
  step('Product: 1,2-dibromoethane.', [A('B2', 'Br', 130, 190, 3), A('C1', 'H₂C', 195, 140), A('C2', 'CH₂', 295, 140), A('B1', 'Br', 360, 80, 3)], [('B2', 'C1'), ('C1', 'C2'), ('C2', 'B1')])
], 'Bromonium ion, then anti attack: anti addition.')

# 7 Hydroboration
mech('hydroboration', 'Hydroboration of propene', 8, 'Addition', [
  step('One concerted step. Boron and hydrogen add across the C=C.',
    [A('C1', 'H₂C', 160, 150), A('C2', 'CH', 255, 150), A('C3', 'CH₃', 330, 180), A('B', 'BH₂', 165, 60), A('H', 'H', 250, 60)],
    [('C1', 'C2', 2), ('C2', 'C3'), ('B', 'H')],
    [('b:C1-C2', 'B'), ('b:B-H', 'C2')],
    'Boron bonds to the less substituted carbon while its hydride moves to the other carbon, on the same face (syn). Later, H₂O₂ and NaOH swap the boron for OH.'),
  step('Product: an alkylborane (then propan-1-ol after oxidation).', [A('B', 'H₂B', 160, 90), A('C1', 'CH₂', 160, 150), A('C2', 'CH₂', 255, 150), A('C3', 'CH₃', 330, 180), A('H', 'H', 255, 90)], [('B', 'C1'), ('C1', 'C2'), ('C2', 'C3'), ('C2', 'H')])
], 'Concerted, syn, anti-Markovnikov, no carbocation.')

# 8 NaBH4
mech('nabh4', 'NaBH₄ reduces acetone', 19, 'Carbonyl', [
  step('Step 1 of 2: hydride meets the carbonyl. (That hydride is me!)',
    [A('B', 'H₃B', 70, 140, 0, '-'), A('Hh', 'H', 150, 140), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('M1', 'CH₃', 295, 180), A('M2', 'CH₃', 240, 205)],
    [('B', 'Hh'), ('C', 'O', 2), ('C', 'M1'), ('C', 'M2')],
    [('b:B-Hh', 'C'), ('b:C-O', 'O')],
    'The B–H electrons carry a hydride to the carbonyl carbon, and the C=O π electrons move onto oxygen.'),
  step('Step 2 of 2: the alkoxide meets the solvent.',
    [A('C', 'C', 240, 140), A('Hh', 'H', 180, 140), A('O', 'O', 240, 72, 3, '-'), A('M1', 'CH₃', 295, 180), A('M2', 'CH₃', 240, 205), A('Hm', 'H', 330, 55), A('O2', 'OCH₃', 410, 40, 2)],
    [('C', 'Hh'), ('C', 'O'), ('C', 'M1'), ('C', 'M2'), ('Hm', 'O2')],
    [('lp:O', 'Hm'), ('b:Hm-O2', 'O2')], 'The alkoxide takes a proton from methanol.'),
  step('Product: propan-2-ol.', [A('C', 'C', 240, 140), A('Hh', 'H', 180, 140), A('O', 'OH', 240, 72, 2), A('M1', 'CH₃', 295, 180), A('M2', 'CH₃', 240, 205)], [('C', 'Hh'), ('C', 'O'), ('C', 'M1'), ('C', 'M2')])
], 'Hydride addition, then protonation: ketone to secondary alcohol.')

# 9 Grignard
mech('grignard', 'Grignard addition to acetaldehyde', 23, 'Carbonyl', [
  step('Step 1 of 2: the Grignard carbon attacks.',
    [A('Mg', 'MgBr', 60, 95), A('Cg', 'H₃C', 140, 140), A('C', 'C', 260, 140), A('O', 'O', 260, 72, 2), A('Me', 'CH₃', 315, 180), A('H', 'H', 260, 200)],
    [('Mg', 'Cg'), ('C', 'O', 2), ('C', 'Me'), ('C', 'H')],
    [('b:Cg-Mg', 'C'), ('b:C-O', 'O')],
    'The C–Mg bond is so polarized that carbon acts like a carbanion. It attacks the carbonyl carbon, and the π electrons move to oxygen.'),
  step('Step 2 of 2: acid workup.',
    [A('Cg', 'H₃C', 190, 140), A('C', 'C', 260, 140), A('O', 'O', 260, 72, 3, '-'), A('Me', 'CH₃', 315, 180), A('H', 'H', 260, 200), A('Ha', 'H', 340, 60), A('Ow', 'O', 410, 45, 1, '+'), A('W1', 'H', 450, 20), A('W2', 'H', 450, 75)],
    [('Cg', 'C'), ('C', 'O'), ('C', 'Me'), ('C', 'H'), ('Ha', 'Ow'), ('Ow', 'W1'), ('Ow', 'W2')],
    [('lp:O', 'Ha'), ('b:Ha-Ow', 'Ow')], 'Aqueous acid protonates the alkoxide.'),
  step('Product: propan-2-ol.', [A('Cg', 'H₃C', 190, 140), A('C', 'C', 260, 140), A('O', 'OH', 260, 72, 2), A('Me', 'CH₃', 315, 180), A('H', 'H', 260, 200)], [('Cg', 'C'), ('C', 'O'), ('C', 'Me'), ('C', 'H')])
], 'New C–C bond from a carbon nucleophile; aldehyde to secondary alcohol.')

# 10 Cyanohydrin
mech('cyanohydrin', 'Cyanohydrin formation', 19, 'Carbonyl', [
  step('Step 1 of 2: cyanide attacks acetone.',
    [A('N', 'N', 40, 140, 1), A('Cn', 'C', 100, 140, 1, '-'), A('C', 'C', 225, 140), A('O', 'O', 225, 72, 2), A('M1', 'CH₃', 285, 175), A('M2', 'CH₃', 210, 205)],
    [('N', 'Cn', 3), ('C', 'O', 2), ('C', 'M1'), ('C', 'M2')],
    [('lp:Cn', 'C'), ('b:C-O', 'O')], "Cyanide's carbon lone pair attacks the carbonyl carbon."),
  step('Step 2 of 2: proton from HCN.',
    [A('N', 'N', 90, 190, 1), A('Cn', 'C', 150, 170), A('C', 'C', 225, 140), A('O', 'O', 225, 72, 3, '-'), A('M1', 'CH₃', 285, 175), A('M2', 'CH₃', 160, 100), A('H', 'H', 305, 55), A('Ch', 'C', 370, 55), A('Nh', 'N', 430, 55, 1)],
    [('N', 'Cn', 3), ('Cn', 'C'), ('C', 'O'), ('C', 'M1'), ('C', 'M2'), ('H', 'Ch'), ('Ch', 'Nh', 3)],
    [('lp:O', 'H'), ('b:H-Ch', 'Ch')], 'The alkoxide takes a proton from HCN, which regenerates cyanide: cyanide is a catalyst here.'),
  step('Product: acetone cyanohydrin.', [A('N', 'N', 90, 190, 1), A('Cn', 'C', 150, 170), A('C', 'C', 225, 140), A('O', 'OH', 225, 72, 2), A('M1', 'CH₃', 285, 175), A('M2', 'CH₃', 160, 100)], [('N', 'Cn', 3), ('Cn', 'C'), ('C', 'O'), ('C', 'M1'), ('C', 'M2')])
], 'Nucleophilic addition, then protonation.')

# 11 Acid chloride + ammonia
mech('acylsub', 'Acid chloride + ammonia', 20, 'Acyl substitution', [
  step('Step 1 of 3: addition.',
    [A('N', 'NH₃', 85, 105, 1), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Cl', 'Cl', 305, 180, 3), A('Me', 'H₃C', 180, 185)],
    [('C', 'O', 2), ('C', 'Cl'), ('C', 'Me')],
    [('lp:N', 'C'), ('b:C-O', 'O')], 'Ammonia adds to the carbonyl carbon, giving a tetrahedral intermediate.'),
  step('Step 2 of 3: elimination.',
    [A('N', 'NH₃', 160, 110, 0, '+'), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 3, '-'), A('Cl', 'Cl', 310, 180, 3), A('Me', 'CH₃', 225, 210)],
    [('N', 'C'), ('C', 'O'), ('C', 'Cl'), ('C', 'Me')],
    [('lp:O', 'b:C-O'), ('b:C-Cl', 'Cl')], 'The C=O re-forms and chloride, an excellent leaving group, leaves.'),
  step('Step 3 of 3: deprotonation.',
    [A('Nb', 'NH₃', 45, 80, 1), A('Hn', 'H', 110, 125), A('N', 'N', 170, 160, 0, '+'), A('H2', 'H', 150, 215), A('H3', 'H', 215, 205), A('C', 'C', 240, 120), A('O', 'O', 240, 55, 2), A('Me', 'CH₃', 315, 150)],
    [('Hn', 'N'), ('N', 'H2'), ('N', 'H3'), ('N', 'C'), ('C', 'O', 2), ('C', 'Me')],
    [('lp:Nb', 'Hn'), ('b:Hn-N', 'N')], 'A second ammonia removes a proton from nitrogen. That is why two equivalents of amine are used.'),
  step('Products: acetamide and ammonium chloride.', [A('N', 'H₂N', 170, 160, 1), A('C', 'C', 240, 120), A('O', 'O', 240, 55, 2), A('Me', 'CH₃', 315, 150), A('X', 'NH₄⁺ Cl⁻', 420, 60)], [('N', 'C'), ('C', 'O', 2), ('C', 'Me')])
], 'Addition–elimination: the carbonyl survives; the leaving group is swapped.')

# 12 Saponification
mech('saponification', 'Saponification of methyl acetate', 20, 'Acyl substitution', [
  step('Step 1 of 3: hydroxide adds.',
    [A('Oh', 'HO', 110, 95, 3, '-'), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'H₃C', 305, 180), A('Om', 'O', 185, 185, 2), A('Cm', 'CH₃', 120, 215)],
    [('C', 'O', 2), ('C', 'Me'), ('C', 'Om'), ('Om', 'Cm')],
    [('lp:Oh', 'C'), ('b:C-O', 'O')], 'Hydroxide adds to the ester carbonyl.'),
  step('Step 2 of 3: methoxide leaves.',
    [A('Oh', 'HO', 165, 105, 2), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 3, '-'), A('Me', 'CH₃', 310, 175), A('Om', 'O', 225, 205, 2), A('Cm', 'CH₃', 160, 225)],
    [('C', 'Oh'), ('C', 'O'), ('C', 'Me'), ('C', 'Om'), ('Om', 'Cm')],
    [('lp:O', 'b:C-O'), ('b:C-Om', 'Om')], 'The C=O re-forms and methoxide leaves.'),
  step('Step 3 of 3: the acid–base step that drives it.',
    [A('Ome', 'H₃CO', 60, 90, 3, '-'), A('H', 'H', 125, 140), A('Oh', 'O', 170, 175, 2), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 310, 170)],
    [('H', 'Oh'), ('Oh', 'C'), ('C', 'O', 2), ('C', 'Me')],
    [('lp:Ome', 'H'), ('b:H-Oh', 'Oh')], 'Methoxide is a far stronger base than acetate, so it takes the acid proton. This step is essentially irreversible, which pulls saponification to completion.'),
  step('Products: acetate and methanol.', [A('Oh', 'O', 170, 175, 3, '-'), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 310, 170), A('X', 'CH₃OH', 420, 80)], [('Oh', 'C'), ('C', 'O', 2), ('C', 'Me')])
], 'Addition–elimination, then an irreversible proton transfer.')

# 13 Aldol
mech('aldol', 'Aldol addition of acetaldehyde', 21, 'Enolate', [
  step('Step 1 of 3: make the enolate.',
    [A('Oh', 'HO', 60, 75, 3, '-'), A('Ha', 'H', 150, 85), A('Ca', 'CH₂', 190, 140), A('C1', 'C', 280, 140), A('O', 'O', 310, 78, 2), A('H1', 'H', 310, 195)],
    [('Ha', 'Ca'), ('Ca', 'C1'), ('C1', 'O', 2), ('C1', 'H1')],
    [('lp:Oh', 'Ha'), ('b:Ca-Ha', 'b:Ca-C1'), ('b:C1-O', 'O')],
    'Hydroxide removes an α-hydrogen. The electrons flow into the carbonyl, so the negative charge is shared by the α-carbon and oxygen.',
    alts=[[('lp:Oh', 'Ha'), ('b:Ca-Ha', 'Ca')]]),
  step('Step 2 of 3: the enolate attacks another aldehyde.',
    [A('O', 'O', 60, 95, 3, '-'), A('C1', 'CH', 115, 145), A('Ca', 'CH₂', 200, 145), A('Cx', 'C', 300, 145), A('Ox', 'O', 300, 75, 2), A('Mx', 'CH₃', 360, 180), A('Hx', 'H', 300, 205)],
    [('O', 'C1'), ('C1', 'Ca', 2), ('Cx', 'Ox', 2), ('Cx', 'Mx'), ('Cx', 'Hx')],
    [('lp:O', 'b:O-C1'), ('b:C1-Ca', 'Cx'), ('b:Cx-Ox', 'Ox')],
    "The enolate's α-carbon attacks the second aldehyde's carbonyl carbon, forming the new C–C bond."),
  step('Step 3 of 3: protonate the alkoxide.',
    [A('O', 'O', 60, 95, 2), A('C1', 'CH', 115, 145), A('Ca', 'CH₂', 200, 145), A('Cx', 'CH', 290, 145), A('Ox', 'O', 290, 75, 3, '-'), A('Mx', 'CH₃', 350, 180), A('Hw', 'H', 370, 50), A('Ow', 'OH', 440, 40, 2)],
    [('O', 'C1', 2), ('C1', 'Ca'), ('Ca', 'Cx'), ('Cx', 'Ox'), ('Cx', 'Mx'), ('Hw', 'Ow')],
    [('lp:Ox', 'Hw'), ('b:Hw-Ow', 'Ow')], 'Water protonates the alkoxide and regenerates hydroxide.'),
  step('Product: 3-hydroxybutanal (heat would dehydrate it to but-2-enal).', [A('O', 'O', 60, 95, 2), A('C1', 'CH', 115, 145), A('Ca', 'CH₂', 200, 145), A('Cx', 'CH', 290, 145), A('Ox', 'OH', 290, 75, 2), A('Mx', 'CH₃', 350, 180)], [('O', 'C1', 2), ('C1', 'Ca'), ('Ca', 'Cx'), ('Cx', 'Ox'), ('Cx', 'Mx')])
], 'Enolate formation, C–C bond formation, protonation.')

# 14 Enolate alkylation
mech('alkylation', 'Alkylating an enolate', 21, 'Enolate', [
  step('The enolate of acetone meets methyl iodide.',
    [A('O', 'O', 80, 80, 3, '-'), A('C1', 'C', 130, 135), A('Me', 'CH₃', 85, 190), A('Ca', 'CH₂', 215, 135), A('Cm', 'CH₃', 310, 135), A('I', 'I', 390, 135, 3)],
    [('O', 'C1'), ('C1', 'Me'), ('C1', 'Ca', 2), ('Cm', 'I')],
    [('lp:O', 'b:O-C1'), ('b:C1-Ca', 'Cm'), ('b:Cm-I', 'I')],
    "The enolate's α-carbon does an SN2 on methyl iodide: a new C–C bond at the α-carbon."),
  step('Products: butan-2-one and iodide.', [A('O', 'O', 80, 80, 2), A('C1', 'C', 130, 135), A('Me', 'CH₃', 85, 190), A('Ca', 'CH₂', 215, 135), A('Cm', 'CH₃', 290, 105), A('I', 'I', 400, 150, 4, '-')], [('O', 'C1', 2), ('C1', 'Me'), ('C1', 'Ca'), ('Ca', 'Cm')])
], 'Enolates are carbon nucleophiles; methyl and primary halides work best.')

# 15 EAS bromination (ring of bare vertices)
ring = [('a1', 170, 85), ('a2', 209, 108), ('a3', 209, 152), ('a4', 170, 175), ('a5', 131, 152), ('a6', 131, 108)]
R = [A(i, '', x, y) for i, x, y in ring]
mech('eas', 'Brominating benzene', 18, 'Aromatic', [
  step('Step 1 of 2: the ring attacks Br₂ activated by FeBr₃.',
    [*R, A('B1', 'Br', 290, 108, 3), A('B2', 'Br', 360, 108, 2, '+'), A('Fe', 'FeBr₃', 445, 108, 0, '-')],
    [('a1', 'a2', 2), ('a2', 'a3'), ('a3', 'a4', 2), ('a4', 'a5'), ('a5', 'a6', 2), ('a6', 'a1'), ('B1', 'B2'), ('B2', 'Fe')],
    [('b:a1-a2', 'B1'), ('b:B1-B2', 'B2')],
    'A π bond of the ring attacks the activated bromine. The ring gives up its aromaticity for now, which makes this the slow step. The arenium ion (sigma complex) is stabilized by resonance.'),
  step('Step 2 of 2: restore aromaticity.',
    [A('a1', '', 170, 85, 0, '+'), *R[1:], A('H', 'H', 230, 60), A('B1', 'Br', 265, 135, 3), A('Bb', 'Br', 310, 40, 3), A('Fe', 'FeBr₃', 395, 40, 0, '-')],
    [('a1', 'a2'), ('a2', 'a3'), ('a3', 'a4', 2), ('a4', 'a5'), ('a5', 'a6', 2), ('a6', 'a1'), ('a2', 'H'), ('a2', 'B1'), ('Bb', 'Fe')],
    [('lp:Bb', 'H'), ('b:a2-H', 'b:a1-a2')],
    'A base removes the proton from the sp³ carbon, and those electrons restore the aromatic ring.'),
  step('Products: bromobenzene, HBr and FeBr₃ (the catalyst is regenerated).',
    [*R, A('B1', 'Br', 270, 90, 3)], [('a1', 'a2', 2), ('a2', 'a3'), ('a3', 'a4', 2), ('a4', 'a5'), ('a5', 'a6', 2), ('a6', 'a1'), ('a2', 'B1')])
], 'Electrophilic aromatic substitution: attack (slow), then deprotonation.')

# 16 Diels-Alder
mech('diels', 'Diels–Alder: butadiene + ethene', 16, 'Pericyclic', [
  step('One concerted step with three arrows. Go around the ring.',
    [A('C1', '', 150, 65), A('C2', '', 100, 110), A('C3', '', 100, 170), A('C4', '', 150, 215), A('C5', '', 265, 195), A('C6', '', 265, 85)],
    [('C1', 'C2', 2), ('C2', 'C3'), ('C3', 'C4', 2), ('C5', 'C6', 2)],
    [('b:C1-C2', 'b:C2-C3'), ('b:C3-C4', 'C5'), ('b:C5-C6', 'C1')],
    'Six π electrons move around a ring at once: two new σ bonds form, and a new π bond appears between the middle carbons of the diene.',
    alts=[[('b:C3-C4', 'b:C2-C3'), ('b:C1-C2', 'C6'), ('b:C5-C6', 'C4')]]),
  step('Product: cyclohexene.', [A('C1', '', 150, 65), A('C2', '', 100, 110), A('C3', '', 100, 170), A('C4', '', 150, 215), A('C5', '', 215, 185), A('C6', '', 215, 95)],
    [('C1', 'C2'), ('C2', 'C3', 2), ('C3', 'C4'), ('C4', 'C5'), ('C5', 'C6'), ('C6', 'C1')])
], 'A [4+2] cycloaddition: concerted, stereospecific.')

# 17 Epoxide opening (base)
mech('epoxide', 'Opening an epoxide with methoxide', 13, 'Substitution', [
  step('Step 1 of 2: methoxide opens the ring.',
    [A('Om', 'H₃CO', 120, 175, 3, '-'), A('Ca', 'CH₂', 250, 140), A('Cb', 'CH', 335, 140), A('Oe', 'O', 292, 75, 2), A('Me', 'CH₃', 395, 180)],
    [('Ca', 'Cb'), ('Ca', 'Oe'), ('Cb', 'Oe'), ('Cb', 'Me')],
    [('lp:Om', 'Ca'), ('b:Ca-Oe', 'Oe')],
    'Under basic conditions the nucleophile attacks the less hindered carbon (SN2), and ring strain helps break the C–O bond.'),
  step('Step 2 of 2: protonate the alkoxide.',
    [A('Om', 'H₃CO', 170, 160, 2), A('Ca', 'CH₂', 250, 140), A('Cb', 'CH', 335, 140), A('Oe', 'O', 335, 70, 3, '-'), A('Me', 'CH₃', 395, 180), A('Hm', 'H', 400, 45), A('O2', 'OCH₃', 470, 30, 2)],
    [('Om', 'Ca'), ('Ca', 'Cb'), ('Cb', 'Oe'), ('Cb', 'Me'), ('Hm', 'O2')],
    [('lp:Oe', 'Hm'), ('b:Hm-O2', 'O2')], 'Methanol protonates the alkoxide and regenerates methoxide.'),
  step('Product: 1-methoxypropan-2-ol.', [A('Om', 'H₃CO', 170, 160, 2), A('Ca', 'CH₂', 250, 140), A('Cb', 'CH', 335, 140), A('Oe', 'OH', 335, 70, 2), A('Me', 'CH₃', 395, 180)], [('Om', 'Ca'), ('Ca', 'Cb'), ('Cb', 'Oe'), ('Cb', 'Me')])
], 'Basic conditions: attack at the less substituted carbon.')

# 18 Wittig
mech('wittig', 'Wittig reaction', 19, 'Carbonyl', [
  step('Step 1 of 3: the ylide carbon attacks acetone.',
    [A('P', 'PPh₃', 100, 65, 0, '+'), A('Cy', 'H₂C', 100, 140, 1, '-'), A('C', 'C', 235, 140), A('O', 'O', 235, 72, 2), A('M1', 'CH₃', 295, 175), A('M2', 'CH₃', 235, 205)],
    [('P', 'Cy'), ('C', 'O', 2), ('C', 'M1'), ('C', 'M2')],
    [('lp:Cy', 'C'), ('b:C-O', 'O')], 'The nucleophilic ylide carbon adds to the carbonyl carbon.'),
  step('Step 2 of 3: close the four-membered ring.',
    [A('P', 'PPh₃', 120, 70, 0, '+'), A('Cy', 'H₂C', 120, 145), A('C', 'C', 215, 145), A('O', 'O', 215, 70, 3, '-'), A('M1', 'CH₃', 280, 180), A('M2', 'CH₃', 215, 210)],
    [('P', 'Cy'), ('Cy', 'C'), ('C', 'O'), ('C', 'M1'), ('C', 'M2')],
    [('lp:O', 'P')], 'Oxygen bonds to phosphorus, giving an oxaphosphetane. (Many chemists now think this ring forms in a single step.)'),
  step('Step 3 of 3: the ring falls apart.',
    [A('P', 'PPh₃', 120, 70), A('Cy', 'H₂C', 120, 145), A('C', 'C', 215, 145), A('O', 'O', 215, 70, 2), A('M1', 'CH₃', 280, 180), A('M2', 'CH₃', 215, 210)],
    [('P', 'Cy'), ('Cy', 'C'), ('C', 'O'), ('P', 'O'), ('C', 'M1'), ('C', 'M2')],
    [('b:Cy-P', 'b:Cy-C'), ('b:C-O', 'b:O-P')], 'The ring splits into an alkene and triphenylphosphine oxide; the very strong P=O bond drives it.'),
  step('Products: 2-methylpropene and Ph₃P=O.', [A('Cy', 'H₂C', 120, 145), A('C', 'C', 215, 145), A('M1', 'CH₃', 280, 180), A('M2', 'CH₃', 215, 210), A('P', 'Ph₃P', 300, 60), A('O', 'O', 380, 60, 2)], [('Cy', 'C', 2), ('C', 'M1'), ('C', 'M2'), ('P', 'O', 2)])
], 'C=O becomes C=C at exactly the carbonyl position.')

# 19 Keto-enol tautomerization
mech('tautomer', 'Enol to ketone (acid)', 9, 'Proton transfer', [
  step('Step 1 of 2: protonate the enol on carbon.',
    [A('O', 'O', 130, 80, 2), A('Ho', 'H', 90, 45), A('C1', 'C', 170, 140), A('Me', 'CH₃', 125, 190), A('C2', 'CH₂', 255, 140), A('Ha', 'H', 335, 140), A('Ow', 'O', 405, 140, 1, '+'), A('W1', 'H', 445, 110), A('W2', 'H', 445, 170)],
    [('O', 'Ho'), ('O', 'C1'), ('C1', 'Me'), ('C1', 'C2', 2), ('Ha', 'Ow'), ('Ow', 'W1'), ('Ow', 'W2')],
    [('b:C1-C2', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'The C=C π bond picks up a proton on carbon. The cation is stabilized by the oxygen lone pair.',
    alts=[[('lp:O', 'b:O-C1'), ('b:C1-C2', 'Ha'), ('b:Ha-Ow', 'Ow')]]),
  step('Step 2 of 2: remove the proton on oxygen.',
    [A('Ow', 'O', 40, 120, 2), A('W1', 'H', 15, 160), A('W2', 'H', 15, 85), A('Ho', 'H', 90, 60), A('O', 'O', 145, 80, 1, '+'), A('C1', 'C', 185, 140), A('Me', 'CH₃', 140, 195), A('C2', 'CH₃', 270, 140)],
    [('Ow', 'W1'), ('Ow', 'W2'), ('O', 'Ho'), ('O', 'C1', 2), ('C1', 'Me'), ('C1', 'C2')],
    [('lp:Ow', 'Ho'), ('b:O-Ho', 'O')], 'Water removes the O–H proton, giving the ketone, which is usually far more stable than the enol.'),
  step('Product: acetone.', [A('O', 'O', 145, 80, 2), A('C1', 'C', 185, 140), A('Me', 'CH₃', 140, 195), A('C2', 'CH₃', 270, 140)], [('O', 'C1', 2), ('C1', 'Me'), ('C1', 'C2')])
], 'Tautomers differ by where a proton and a π bond sit.')

# 20 Acylium ion
mech('acylium', 'Making an acylium ion (Friedel–Crafts)', 18, 'Aromatic', [
  step('Step 1 of 2: chlorine meets aluminum chloride.',
    [A('C', 'C', 200, 130), A('O', 'O', 200, 62, 2), A('Me', 'H₃C', 140, 170), A('Cl', 'Cl', 265, 170, 3), A('Al', 'AlCl₃', 380, 170)],
    [('C', 'O', 2), ('C', 'Me'), ('C', 'Cl')],
    [('lp:Cl', 'Al')], "A chlorine lone pair fills aluminum's empty orbital: AlCl₃ is a Lewis acid."),
  step('Step 2 of 2: the C–Cl bond breaks.',
    [A('C', 'C', 200, 130), A('O', 'O', 200, 62, 2), A('Me', 'H₃C', 140, 170), A('Cl', 'Cl', 265, 170, 2, '+'), A('Al', 'AlCl₃', 355, 170, 0, '-')],
    [('C', 'O', 2), ('C', 'Me'), ('C', 'Cl'), ('Cl', 'Al')],
    [('b:C-Cl', 'Cl')], 'The C–Cl bond breaks, giving the acylium ion and AlCl₄⁻.'),
  step('Product: the acylium ion, the electrophile for acylation. Its C≡O⁺ form keeps it from rearranging.',
    [A('Me', 'H₃C', 130, 120), A('C', 'C', 210, 120), A('O', 'O', 290, 120, 1, '+'), A('X', 'AlCl₄⁻', 420, 120)], [('Me', 'C'), ('C', 'O', 3)])
], 'Lewis acid activation creates a strong electrophile.')

# 21 Decarboxylation
mech('decarboxylation', 'Decarboxylating a β-keto acid', 21, 'Pericyclic', [
  step('One cyclic step through six atoms. Draw all three arrows.',
    [A('Me', 'H₃C', 50, 160), A('Ck', 'C', 110, 125), A('Ok', 'O', 140, 62, 2), A('Ca', 'CH₂', 195, 165), A('Cc', 'C', 275, 130), A('Oc', 'O', 330, 170, 2), A('Oh', 'O', 275, 62, 2), A('H', 'H', 205, 38)],
    [('Me', 'Ck'), ('Ck', 'Ok', 2), ('Ck', 'Ca'), ('Ca', 'Cc'), ('Cc', 'Oc', 2), ('Cc', 'Oh'), ('Oh', 'H')],
    [('b:Ck-Ok', 'H'), ('b:Oh-H', 'b:Cc-Oh'), ('b:Ca-Cc', 'b:Ca-Ck')],
    'The ketone oxygen takes the acid proton, the O–H electrons become a C=O of CO₂, and the C–C bond electrons become the enol C=C.',
    alts=[[('lp:Ok', 'H'), ('b:Oh-H', 'b:Cc-Oh'), ('b:Ca-Cc', 'b:Ca-Ck'), ('b:Ck-Ok', 'Ok')]],
    say=['The ketone C=O π electrons reach across the ring to take the acid proton.',
         'The O–H electrons fall back between carbon and oxygen, becoming a C=O of the leaving CO₂.',
         'The C–C bond to the carboxyl carbon breaks; its electrons become the enol C=C.']),
  step('Products: an enol (it tautomerizes to acetone) and CO₂.',
    [A('Me', 'H₃C', 50, 160), A('Ck', 'C', 110, 125), A('Ok', 'OH', 140, 62, 2), A('Ca', 'CH₂', 195, 165), A('Cc', 'C', 330, 120), A('Oc', 'O', 390, 120, 2), A('Oh', 'O', 270, 120, 2)],
    [('Me', 'Ck'), ('Ck', 'Ok'), ('Ck', 'Ca', 2), ('Cc', 'Oc', 2), ('Cc', 'Oh', 2)])
], 'β-Keto acids lose CO₂ on gentle heating, the last step of the acetoacetic and malonic ester syntheses.')

# 22 Conjugate (1,4) addition of HBr to 1,3-butadiene
def bd(c2='', c4='', br=None):
    at = [A('C1', 'H₂C', 100, 150), A('C2', 'CH', 165, 115, 0, c2 or None), A('C3', 'CH', 235, 150), A('C4', 'CH₂', 300, 115, 0, c4 or None), A('H', 'H', 70, 85)]
    return at + ([br] if br else [])
mech('conj14', 'HBr + 1,3-butadiene: 1,2 and 1,4 addition', 16, 'Addition', [
  step('Step 1 of 3: the end π bond takes the proton.',
    [A('C1', 'H₂C', 100, 150), A('C2', 'CH', 165, 115), A('C3', 'CH', 235, 150), A('C4', 'CH₂', 300, 115), A('H', 'H', 100, 60), A('Br', 'Br', 180, 40, 3)],
    [('C1', 'C2', 2), ('C2', 'C3'), ('C3', 'C4', 2), ('H', 'Br')],
    [('b:C1-C2', 'H'), ('b:H-Br', 'Br')],
    'Protonating an end carbon leaves the positive charge next to the other C=C: an allylic cation, stabilized by resonance.'),
  step('Step 2 of 3: draw the other resonance form of the allylic cation.',
    bd(c2='+', br=A('Br', 'Br', 380, 190, 4, '-')),
    [('C1', 'C2'), ('C2', 'C3'), ('C3', 'C4', 2), ('C1', 'H')],
    [('b:C3-C4', 'b:C2-C3')],
    'The π bond shifts toward the cation, so the charge now shows on C4. The real ion is a blend: positive charge is shared by C2 and C4.'),
  step('Step 3 of 3: bromide adds at C4 (the 1,4 product).',
    bd(c4='+', br=A('Br', 'Br', 380, 190, 4, '-')),
    [('C1', 'C2'), ('C2', 'C3', 2), ('C3', 'C4'), ('C1', 'H')],
    [('lp:Br', 'C4')],
    'Attack at C4 gives 1-bromo-2-butene, with the more substituted (internal) C=C. Attack at C2 instead gives 3-bromo-1-butene, the 1,2 product. Cold, the 1,2 product wins because it forms faster (kinetic control). Warm, the more stable 1,4 product wins (thermodynamic control).'),
  step('Product: 1-bromo-2-butene (the 1,4 adduct).',
    bd(br=A('Br', 'Br', 340, 185, 3)), [('C1', 'C2'), ('C2', 'C3', 2), ('C3', 'C4'), ('C1', 'H'), ('C4', 'Br')])
], 'Protonation gives an allylic cation; its two ends lead to the 1,2 (kinetic) and 1,4 (thermodynamic) products.')

# 23 Nitration of benzene
RB = [('a1', 'a2', 2), ('a2', 'a3'), ('a3', 'a4', 2), ('a4', 'a5'), ('a5', 'a6', 2), ('a6', 'a1')]
mech('nitration', 'Nitrating benzene', 18, 'Aromatic', [
  step('Step 1 of 2: the ring attacks the nitronium ion. (H₂SO₄ made NO₂⁺ from HNO₃ by protonating it and driving off water.)',
    [*R, A('O1', 'O', 300, 45, 2), A('N', 'N', 300, 108, 0, '+'), A('O2', 'O', 300, 171, 2)],
    [*RB, ('N', 'O1', 2), ('N', 'O2', 2)],
    [('b:a1-a2', 'N'), ('b:N-O1', 'O1')],
    'A ring π bond bonds to nitrogen, and one N=O π bond moves onto oxygen so nitrogen keeps an octet. The arenium ion has lost aromaticity: the slow step.'),
  step('Step 2 of 2: restore aromaticity.',
    [A('a1', '', 170, 85, 0, '+'), *R[1:], A('H', 'H', 230, 60), A('N', 'N', 265, 140, 0, '+'), A('O1', 'O', 325, 115, 3, '-'), A('O2', 'O', 270, 200, 2),
     A('W', 'OSO₃H', 330, 40, 3, '-')],
    [('a1', 'a2'), ('a2', 'a3'), ('a3', 'a4', 2), ('a4', 'a5'), ('a5', 'a6', 2), ('a6', 'a1'), ('a2', 'H'), ('a2', 'N'), ('N', 'O1'), ('N', 'O2', 2)],
    [('lp:W', 'H'), ('b:a2-H', 'b:a1-a2')],
    'HSO₄⁻ (or water) removes the proton from the sp³ carbon; the C–H electrons rebuild the aromatic ring.'),
  step('Product: nitrobenzene.',
    [*R, A('N', 'N', 265, 130, 0, '+'), A('O1', 'O', 320, 105, 3, '-'), A('O2', 'O', 270, 190, 2)],
    [*RB, ('a2', 'N'), ('N', 'O1'), ('N', 'O2', 2)])
], 'Nitronium ion attack, then loss of a proton: the same two steps as every electrophilic aromatic substitution.')

# 24 SNAr: addition–elimination through a Meisenheimer complex
ringS = [('a1', 170, 52), ('a2', 209, 75), ('a3', 209, 119), ('a4', 170, 142), ('a5', 131, 119), ('a6', 131, 75)]
RS = lambda chg=None: [A(i, '', x, y, *(chg.get(i, (0, None)) if chg else (0, None))) for i, x, y in ringS]
def nitro(o1lp=3, o1c='-', o2lp=2, o2c=None):
    return [A('N', 'N', 170, 188, 0, '+'), A('O1', 'O', 122, 214, o1lp, o1c), A('O2', 'O', 218, 214, o2lp, o2c)]
mech('snar', 'SNAr: methoxide + 4-chloronitrobenzene', 18, 'Aromatic', [
  step('Step 1 of 3: methoxide adds to the carbon that carries chlorine.',
    [*RS(), A('Cl', 'Cl', 120, 22, 3), A('Om', 'O', 285, 40, 3, '-'), A('Me', 'CH₃', 345, 40), *nitro()],
    [*RB, ('a1', 'Cl'), ('Om', 'Me'), ('a4', 'N'), ('N', 'O1'), ('N', 'O2', 2)],
    [('lp:Om', 'a1'), ('b:a1-a2', 'a2')],
    'The nucleophile adds to the ring, and a ring π bond moves onto the next carbon as a lone pair. The ring is now a negatively charged Meisenheimer complex.'),
  step('Step 2 of 3: push that charge onto the nitro group.',
    [*RS({'a2': (1, '-')}), A('Cl', 'Cl', 120, 22, 3), A('Om', 'O', 230, 25, 2), A('Me', 'CH₃', 290, 25), *nitro()],
    [('a1', 'a2'), ('a2', 'a3'), ('a3', 'a4', 2), ('a4', 'a5'), ('a5', 'a6', 2), ('a6', 'a1'), ('a1', 'Cl'), ('a1', 'Om'), ('Om', 'Me'), ('a4', 'N'), ('N', 'O1'), ('N', 'O2', 2)],
    [('lp:a2', 'b:a2-a3'), ('b:a3-a4', 'b:a4-N'), ('b:N-O2', 'O2')],
    'The charge travels around the ring to the carbon bearing the nitro group, then onto oxygen. This is why SNAr needs an electron-withdrawing group ortho or para to the leaving group.'),
  step('Step 3 of 3: rebuild the ring and push out chloride.',
    [*RS(), A('Cl', 'Cl', 120, 22, 3), A('Om', 'O', 230, 25, 2), A('Me', 'CH₃', 290, 25), *nitro(o2lp=3, o2c='-')],
    [('a1', 'a2'), ('a2', 'a3', 2), ('a3', 'a4'), ('a4', 'a5'), ('a5', 'a6', 2), ('a6', 'a1'), ('a1', 'Cl'), ('a1', 'Om'), ('Om', 'Me'), ('a4', 'N', 2), ('N', 'O1'), ('N', 'O2')],
    [('lp:O2', 'b:N-O2'), ('b:a4-N', 'b:a3-a4'), ('b:a2-a3', 'b:a1-a2'), ('b:a1-Cl', 'Cl')],
    'The electrons flow back around the ring, and the C–Cl bond breaks. Aromaticity returns.'),
  step('Products: 4-nitroanisole and chloride.',
    [*RS(), A('Om', 'O', 230, 25, 2), A('Me', 'CH₃', 290, 25), *nitro(), A('Cl', 'Cl', 400, 120, 4, '-')],
    [*RB, ('a1', 'Om'), ('Om', 'Me'), ('a4', 'N'), ('N', 'O1'), ('N', 'O2', 2)])
], 'Nucleophilic aromatic substitution: addition first (the slow step), then loss of the leaving group. Unlike SN2, it happens at an sp² carbon, and it needs an electron-poor ring.')

# 25 Benzyne: elimination–addition
def ringB(chg=None):
    return [A(i, '', x, y, *(chg.get(i, (0, None)) if chg else (0, None))) for i, x, y in ring]
RB3 = [('a1', 'a2', 3), ('a2', 'a3'), ('a3', 'a4', 2), ('a4', 'a5'), ('a5', 'a6', 2), ('a6', 'a1')]
mech('benzyne', 'Benzyne: chlorobenzene + NaNH₂', 18, 'Aromatic', [
  step('Step 1 of 3: amide removes the hydrogen next to chlorine, and chloride leaves.',
    [*ringB(), A('Cl', 'Cl', 170, 35, 3), A('H', 'H', 255, 88), A('N', 'H₂N', 330, 60, 2, '-')],
    [*RB, ('a1', 'Cl'), ('a2', 'H')],
    [('lp:N', 'H'), ('b:a2-H', 'b:a1-a2'), ('b:a1-Cl', 'Cl')],
    'An E2-like elimination on the ring: it makes benzyne, a very strained, very reactive ring with a "triple" bond. The extra π bond lies in the ring plane, so it overlaps poorly.'),
  step('Step 2 of 3: a second amide adds to benzyne.',
    [*ringB(), A('N2', 'H₂N', 170, 25, 2, '-')],
    RB3,
    [('lp:N2', 'a1'), ('b:a1-a2', 'a2')],
    'Amide adds to one end of the strained bond, leaving a lone pair on the other carbon: an aryl anion. With a substituted ring, amide can add to either end, so the NH₂ may end up on the carbon next to where Cl was.'),
  step('Step 3 of 3: the aryl anion takes a proton from ammonia.',
    [*ringB({'a2': (1, '-')}), A('N2', 'NH₂', 170, 35, 1), A('Hn', 'H', 270, 110), A('N3', 'NH₂', 340, 110, 1)],
    [('a1', 'a2', 2), ('a2', 'a3'), ('a3', 'a4', 2), ('a4', 'a5'), ('a5', 'a6', 2), ('a6', 'a1'), ('a1', 'N2'), ('Hn', 'N3')],
    [('lp:a2', 'Hn'), ('b:N3-Hn', 'N3')],
    'Ammonia (the solvent) protonates the anion and gives back amide.'),
  step('Product: aniline.',
    [*ringB(), A('N2', 'NH₂', 170, 35, 1), A('Hn', 'H', 250, 92)],
    [('a1', 'a2', 2), ('a2', 'a3'), ('a3', 'a4', 2), ('a4', 'a5'), ('a5', 'a6', 2), ('a6', 'a1'), ('a1', 'N2'), ('a2', 'Hn')])
], 'Elimination–addition: a strong base makes benzyne, then the nucleophile adds. No electron-withdrawing group is needed.')

# ---------- Sprint 4: the carbonyl block (chapters 19 and 20, nitriles) ----------
def h3o(h='Ha', o='Ow', x=345, y=62):
    """A hydronium ion whose proton h is about to be taken: atoms and bonds."""
    return ([A(h, 'H', x, y), A(o, 'O', x + 62, y - 8, 1, '+'), A(o + '1', 'H', x + 98, y - 38), A(o + '2', 'H', x + 98, y + 22)],
            [(h, o), (o, o + '1'), (o, o + '2')])

# 26 Hydrate (acid catalyzed)
w1, wb1 = h3o()
mech('hydrate', 'Hydrate formation (acid catalyzed)', 19, 'Carbonyl', [
  step('Step 1 of 3: acid protonates the carbonyl oxygen.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 180, 180), *w1],
    [('C', 'O', 2), ('C', 'M1'), ('C', 'M2'), *wb1],
    [('lp:O', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'An oxygen lone pair takes a proton from hydronium. The positive charge makes the carbonyl carbon a much stronger electrophile, so even a weak nucleophile such as water can add.'),
  step('Step 2 of 3: water adds to the carbonyl carbon.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 1, '+'), A('Ha', 'H', 290, 45), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 180, 180),
     A('Wo', 'O', 120, 110, 2), A('Wa', 'H', 95, 70), A('Wb', 'H', 70, 140)],
    [('C', 'O', 2), ('O', 'Ha'), ('C', 'M1'), ('C', 'M2'), ('Wo', 'Wa'), ('Wo', 'Wb')],
    [('lp:Wo', 'C'), ('b:C-O', 'O')],
    'A water lone pair bonds to the carbonyl carbon, and the C=O π electrons move onto the protonated oxygen, which becomes a neutral OH.'),
  step('Step 3 of 3: lose a proton.',
    [A('C', 'C', 240, 140), A('O', 'OH', 240, 72, 2), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 240, 210),
     A('Wo', 'O', 165, 125, 1, '+'), A('Wa', 'H', 150, 75), A('Wb', 'H', 120, 160), A('Bw', 'H₂O', 60, 50, 2)],
    [('C', 'O'), ('C', 'M1'), ('C', 'M2'), ('C', 'Wo'), ('Wo', 'Wa'), ('Wo', 'Wb')],
    [('lp:Bw', 'Wa'), ('b:Wo-Wa', 'Wo')],
    'Another water takes a proton from the oxonium ion. The acid catalyst is given back.'),
  step('Product: propane-2,2-diol, the hydrate of acetone.',
    [A('C', 'C', 240, 140), A('O', 'OH', 240, 72, 2), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 240, 210), A('Wo', 'HO', 165, 125, 2)],
    [('C', 'O'), ('C', 'M1'), ('C', 'M2'), ('C', 'Wo')])
], 'Protonate, add water, deprotonate. Every step is reversible, and for most ketones the equilibrium lies on the ketone side.')

# 27 Acetal (acid catalyzed, seven arrow steps)
w1, wb1 = h3o()
w2, wb2 = h3o('Hb', 'Ox', 330, 70)
mech('acetal', 'Acetal formation: acetone + methanol', 19, 'Carbonyl', [
  step('Step 1 of 7: protonate the carbonyl oxygen.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 180, 180), *w1],
    [('C', 'O', 2), ('C', 'M1'), ('C', 'M2'), *wb1],
    [('lp:O', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'Acid makes the carbonyl carbon more electrophilic, because methanol is a weak nucleophile.'),
  step('Step 2 of 7: methanol adds.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 1, '+'), A('Ha', 'H', 290, 45), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 240, 210),
     A('Om', 'O', 125, 115, 2), A('Hm', 'H', 105, 70), A('Cm', 'CH₃', 60, 140)],
    [('C', 'O', 2), ('O', 'Ha'), ('C', 'M1'), ('C', 'M2'), ('Om', 'Hm'), ('Om', 'Cm')],
    [('lp:Om', 'C'), ('b:C-O', 'O')],
    'The methanol oxygen bonds to the carbonyl carbon; the π electrons go to the protonated oxygen.'),
  step('Step 3 of 7: lose a proton to make the hemiacetal.',
    [A('C', 'C', 240, 140), A('O', 'OH', 240, 72, 2), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 240, 210),
     A('Om', 'O', 165, 125, 1, '+'), A('Hm', 'H', 150, 75), A('Cm', 'CH₃', 105, 165), A('Bo', 'HOCH₃', 60, 50, 2)],
    [('C', 'O'), ('C', 'M1'), ('C', 'M2'), ('C', 'Om'), ('Om', 'Hm'), ('Om', 'Cm')],
    [('lp:Bo', 'Hm'), ('b:Om-Hm', 'Om')],
    'A solvent methanol removes the proton. The hemiacetal (one OH and one OCH₃ on the same carbon) is only halfway.'),
  step('Step 4 of 7: protonate the OH so it can leave as water.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Ho', 'H', 200, 45), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 240, 210),
     A('Om', 'O', 165, 125, 2), A('Cm', 'CH₃', 105, 165), *w2],
    [('C', 'O'), ('O', 'Ho'), ('C', 'M1'), ('C', 'M2'), ('C', 'Om'), ('Om', 'Cm'), *wb2],
    [('lp:O', 'Hb'), ('b:Hb-Ox', 'Ox')],
    'Hydroxide is a poor leaving group; water is a good one.'),
  step('Step 5 of 7: water leaves, pushed out by the OCH₃ lone pair.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 1, '+'), A('Ho', 'H', 200, 45), A('Hb', 'H', 285, 45), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 240, 210),
     A('Om', 'O', 165, 125, 2), A('Cm', 'CH₃', 105, 165)],
    [('C', 'O'), ('O', 'Ho'), ('O', 'Hb'), ('C', 'M1'), ('C', 'M2'), ('C', 'Om'), ('Om', 'Cm')],
    [('lp:Om', 'b:C-Om'), ('b:C-O', 'O')],
    'The OCH₃ oxygen forms a π bond to carbon as water departs. The result, an oxocarbenium ion, is a carbocation with every atom keeping an octet.'),
  step('Step 6 of 7: a second methanol adds.',
    [A('C', 'C', 240, 140), A('Om', 'O', 165, 125, 1, '+'), A('Cm', 'CH₃', 105, 165), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 240, 210),
     A('On', 'O', 300, 70, 2), A('Hn', 'H', 345, 40), A('Cn', 'CH₃', 375, 95)],
    [('C', 'Om', 2), ('Om', 'Cm'), ('C', 'M1'), ('C', 'M2'), ('On', 'Hn'), ('On', 'Cn')],
    [('lp:On', 'C'), ('b:C-Om', 'Om')],
    'The oxocarbenium carbon is strongly electrophilic, and methanol adds to it just as in step 2.'),
  step('Step 7 of 7: lose the last proton.',
    [A('C', 'C', 240, 140), A('Om', 'O', 165, 125, 2), A('Cm', 'CH₃', 105, 165), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 240, 210),
     A('On', 'O', 265, 75, 1, '+'), A('Hn', 'H', 320, 55), A('Cn', 'CH₃', 230, 30), A('Bo', 'HOCH₃', 410, 50, 2)],
    [('C', 'Om'), ('Om', 'Cm'), ('C', 'M1'), ('C', 'M2'), ('C', 'On'), ('On', 'Hn'), ('On', 'Cn')],
    [('lp:Bo', 'Hn'), ('b:On-Hn', 'On')],
    'Deprotonation gives the neutral acetal and returns the acid catalyst.'),
  step('Product: 2,2-dimethoxypropane, an acetal (and water).',
    [A('C', 'C', 240, 140), A('Om', 'O', 165, 125, 2), A('Cm', 'CH₃', 105, 165), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 240, 210),
     A('On', 'O', 265, 75, 2), A('Cn', 'CH₃', 230, 30)],
    [('C', 'Om'), ('Om', 'Cm'), ('C', 'M1'), ('C', 'M2'), ('C', 'On'), ('On', 'Cn')])
], 'Seven steps, all reversible: add an alcohol (via the hemiacetal), lose water through an oxocarbenium ion, add a second alcohol. Removing water pushes it to the acetal; excess water with acid runs it backward.')

# 28 Imine
w1, wb1 = h3o('Ha', 'Ow', 330, 60)
mech('imine', 'Imine formation: acetone + methylamine', 19, 'Carbonyl', [
  step('Step 1 of 5: the amine adds to the carbonyl carbon.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 70, 2), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 185, 190),
     A('N', 'N', 115, 125, 1), A('Hn1', 'H', 120, 75), A('Hn2', 'H', 90, 170), A('Cn', 'CH₃', 50, 115)],
    [('C', 'O', 2), ('C', 'M1'), ('C', 'M2'), ('N', 'Hn1'), ('N', 'Hn2'), ('N', 'Cn')],
    [('lp:N', 'C'), ('b:C-O', 'O')],
    'The nitrogen lone pair attacks the carbonyl carbon, and the π electrons move onto oxygen.'),
  step('Step 2 of 5: move a proton from nitrogen to oxygen.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 70, 3, '-'), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 225, 210),
     A('N', 'N', 165, 125, 0, '+'), A('Hn1', 'H', 175, 75), A('Hn2', 'H', 145, 175), A('Cn', 'CH₃', 95, 110)],
    [('C', 'O'), ('C', 'M1'), ('C', 'M2'), ('C', 'N'), ('N', 'Hn1'), ('N', 'Hn2'), ('N', 'Cn')],
    [('lp:O', 'Hn1'), ('b:N-Hn1', 'N')],
    'The proton moves from the positive nitrogen to the negative oxygen. (In solution a solvent molecule carries it across.) The neutral product is a carbinolamine.'),
  step('Step 3 of 5: protonate the OH.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 70, 2), A('Hn1', 'H', 200, 40), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 225, 210),
     A('N', 'N', 165, 125, 1), A('Hn2', 'H', 145, 175), A('Cn', 'CH₃', 95, 110), *w1],
    [('C', 'O'), ('O', 'Hn1'), ('C', 'M1'), ('C', 'M2'), ('C', 'N'), ('N', 'Hn2'), ('N', 'Cn'), *wb1],
    [('lp:O', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'Mild acid turns the OH into a water leaving group. Too much acid would protonate the amine instead and stop step 1, which is why imines form best near pH 4 to 5.'),
  step('Step 4 of 5: the nitrogen lone pair pushes out water.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 70, 1, '+'), A('Hn1', 'H', 200, 40), A('Ha', 'H', 285, 40), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 225, 210),
     A('N', 'N', 165, 125, 1), A('Hn2', 'H', 145, 175), A('Cn', 'CH₃', 95, 110)],
    [('C', 'O'), ('O', 'Hn1'), ('O', 'Ha'), ('C', 'M1'), ('C', 'M2'), ('C', 'N'), ('N', 'Hn2'), ('N', 'Cn')],
    [('lp:N', 'b:C-N'), ('b:C-O', 'O')],
    'Nitrogen forms a π bond to carbon as water leaves, giving an iminium ion.'),
  step('Step 5 of 5: remove the N–H proton.',
    [A('C', 'C', 240, 140), A('N', 'N', 165, 125, 0, '+'), A('Hn2', 'H', 145, 175), A('Cn', 'CH₃', 120, 70), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 280, 85),
     A('Bw', 'H₂O', 60, 200, 2)],
    [('C', 'N', 2), ('N', 'Hn2'), ('N', 'Cn'), ('C', 'M1'), ('C', 'M2')],
    [('lp:Bw', 'Hn2'), ('b:N-Hn2', 'N')],
    'Water takes the proton from nitrogen. A primary amine still has this N–H to lose, so a neutral C=N forms.'),
  step('Product: N-methylpropan-2-imine (and water).',
    [A('C', 'C', 240, 140), A('N', 'N', 165, 125, 1), A('Cn', 'CH₃', 120, 70), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 280, 85)],
    [('C', 'N', 2), ('N', 'Cn'), ('C', 'M1'), ('C', 'M2')])
], 'Add the amine, shift a proton, lose water, deprotonate. Like acetal formation, it is reversible and runs backward in aqueous acid.')

# 29 Enamine
w1, wb1 = h3o('Ha', 'Ow', 330, 60)
mech('enamine', 'Enamine formation: acetone + dimethylamine', 19, 'Carbonyl', [
  step('Step 1 of 5: the secondary amine adds.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 70, 2), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 185, 190),
     A('N', 'N', 115, 125, 1), A('Hn', 'H', 120, 75), A('Na', 'CH₃', 50, 110), A('Nb', 'CH₃', 85, 175)],
    [('C', 'O', 2), ('C', 'M1'), ('C', 'M2'), ('N', 'Hn'), ('N', 'Na'), ('N', 'Nb')],
    [('lp:N', 'C'), ('b:C-O', 'O')],
    'Exactly as with a primary amine: the nitrogen adds to the carbonyl carbon.'),
  step('Step 2 of 5: move the proton from nitrogen to oxygen.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 70, 3, '-'), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 225, 210),
     A('N', 'N', 165, 125, 0, '+'), A('Hn', 'H', 175, 75), A('Na', 'CH₃', 100, 105), A('Nb', 'CH₃', 125, 180)],
    [('C', 'O'), ('C', 'M1'), ('C', 'M2'), ('C', 'N'), ('N', 'Hn'), ('N', 'Na'), ('N', 'Nb')],
    [('lp:O', 'Hn'), ('b:N-Hn', 'N')],
    'Now nitrogen has used its only N–H. That decides how this mechanism ends.'),
  step('Step 3 of 5: protonate the OH.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 70, 2), A('Hn', 'H', 200, 40), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 225, 210),
     A('N', 'N', 165, 125, 1), A('Na', 'CH₃', 100, 105), A('Nb', 'CH₃', 125, 180), *w1],
    [('C', 'O'), ('O', 'Hn'), ('C', 'M1'), ('C', 'M2'), ('C', 'N'), ('N', 'Na'), ('N', 'Nb'), *wb1],
    [('lp:O', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'The OH becomes a water leaving group.'),
  step('Step 4 of 5: water leaves, giving an iminium ion.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 70, 1, '+'), A('Hn', 'H', 200, 40), A('Ha', 'H', 285, 40), A('M1', 'CH₃', 300, 180), A('M2', 'CH₃', 225, 210),
     A('N', 'N', 165, 125, 1), A('Na', 'CH₃', 100, 105), A('Nb', 'CH₃', 125, 180)],
    [('C', 'O'), ('O', 'Hn'), ('O', 'Ha'), ('C', 'M1'), ('C', 'M2'), ('C', 'N'), ('N', 'Na'), ('N', 'Nb')],
    [('lp:N', 'b:C-N'), ('b:C-O', 'O')],
    'The nitrogen lone pair forms the C=N⁺ π bond as water departs.'),
  step('Step 5 of 5: with no N–H left, lose a proton from the α-carbon.',
    [A('C', 'C', 240, 140), A('N', 'N', 165, 125, 0, '+'), A('Na', 'CH₃', 100, 95), A('Nb', 'CH₃', 125, 185), A('M1', 'CH₂', 300, 180), A('Hx', 'H', 355, 210),
     A('M2', 'CH₃', 280, 80), A('Bw', 'H₂O', 430, 200, 2)],
    [('C', 'N', 2), ('N', 'Na'), ('N', 'Nb'), ('C', 'M1'), ('M1', 'Hx'), ('C', 'M2')],
    [('lp:Bw', 'Hx'), ('b:M1-Hx', 'b:C-M1'), ('b:C-N', 'N')],
    'Water removes a hydrogen from the carbon next to the iminium carbon. Those electrons form a C=C, and the C=N π electrons return to nitrogen.'),
  step('Product: N,N-dimethylprop-1-en-2-amine, an enamine (and water).',
    [A('C', 'C', 240, 140), A('N', 'N', 165, 125, 1), A('Na', 'CH₃', 100, 95), A('Nb', 'CH₃', 125, 185), A('M1', 'CH₂', 300, 180), A('M2', 'CH₃', 280, 80)],
    [('C', 'N'), ('N', 'Na'), ('N', 'Nb'), ('C', 'M1', 2), ('C', 'M2')])
], 'The same path as imine formation until the last step. A secondary amine has no N–H left to lose, so a C–H next door gives up its proton instead: C=C–N, an enamine.')

# 30 LiAlH4 reduces an ester
w1, wb1 = h3o('Ha', 'Ow', 320, 55)
mech('lahester', 'LiAlH₄ reduces methyl acetate', 20, 'Carbonyl', [
  step('Step 1 of 4: the first hydride adds.',
    [A('Al', 'H₃Al', 70, 140, 0, '-'), A('Hh', 'H', 150, 140), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 300, 180),
     A('Om', 'O', 225, 210, 2), A('Cm', 'CH₃', 290, 235)],
    [('Al', 'Hh'), ('C', 'O', 2), ('C', 'Me'), ('C', 'Om'), ('Om', 'Cm')],
    [('b:Al-Hh', 'C'), ('b:C-O', 'O')],
    'The Al–H electrons carry a hydride to the ester carbonyl carbon; the π electrons go to oxygen. (Li⁺ helps by holding the oxygen.)'),
  step('Step 2 of 4: the tetrahedral intermediate collapses, and methoxide leaves.',
    [A('Hh', 'H', 180, 140), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 3, '-'), A('Me', 'CH₃', 300, 180), A('Om', 'O', 225, 210, 2), A('Cm', 'CH₃', 290, 235)],
    [('C', 'Hh'), ('C', 'O'), ('C', 'Me'), ('C', 'Om'), ('Om', 'Cm')],
    [('lp:O', 'b:C-O'), ('b:C-Om', 'Om')],
    'Unlike a ketone, an ester carbon carries a leaving group. The C=O re-forms and pushes out methoxide, leaving an aldehyde.'),
  step('Step 3 of 4: a second hydride adds to the aldehyde.',
    [A('Al', 'H₃Al', 70, 200, 0, '-'), A('Hh2', 'H', 150, 190), A('Hh', 'H', 180, 120), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 300, 180)],
    [('Al', 'Hh2'), ('C', 'Hh'), ('C', 'O', 2), ('C', 'Me')],
    [('b:Al-Hh2', 'C'), ('b:C-O', 'O')],
    'The aldehyde is more reactive than the ester it came from, so it is reduced at once. That is why LiAlH₄ cannot stop at the aldehyde.'),
  step('Step 4 of 4: aqueous acid workup.',
    [A('Hh2', 'H', 190, 185), A('Hh', 'H', 180, 120), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 3, '-'), A('Me', 'CH₃', 300, 180), *w1],
    [('C', 'Hh2'), ('C', 'Hh'), ('C', 'O'), ('C', 'Me'), *wb1],
    [('lp:O', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'Water or dilute acid, added only after the hydride is used up, protonates the alkoxide.'),
  step('Products: ethanol (and methanol from the OCH₃ group).',
    [A('Hh2', 'H', 190, 185), A('Hh', 'H', 180, 120), A('C', 'C', 240, 140), A('O', 'OH', 240, 72, 2), A('Me', 'CH₃', 300, 180)],
    [('C', 'Hh2'), ('C', 'Hh'), ('C', 'O'), ('C', 'Me')])
], 'Hydride, loss of the alkoxy group, a second hydride, then workup: an ester becomes a primary alcohol.')

# 31 Fischer esterification
w1, wb1 = h3o('Ha', 'Ow', 330, 60)
mech('fischer', 'Fischer esterification: acetic acid + methanol', 20, 'Acyl substitution', [
  step('Step 1 of 5: protonate the carbonyl oxygen.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 300, 180), A('Oh', 'O', 175, 180, 2), A('Ho', 'H', 130, 215), *w1],
    [('C', 'O', 2), ('C', 'Me'), ('C', 'Oh'), ('Oh', 'Ho'), *wb1],
    [('lp:O', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'Sulfuric acid (as H₃O⁺ or ROH₂⁺) protonates the C=O, not the OH: that cation is shared with the other oxygen by resonance.'),
  step('Step 2 of 5: methanol adds.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 1, '+'), A('Ha', 'H', 290, 45), A('Me', 'CH₃', 300, 180), A('Oh', 'O', 175, 180, 2), A('Ho', 'H', 130, 215),
     A('Om', 'O', 120, 100, 2), A('Hm', 'H', 105, 55), A('Cm', 'CH₃', 55, 120)],
    [('C', 'O', 2), ('O', 'Ha'), ('C', 'Me'), ('C', 'Oh'), ('Oh', 'Ho'), ('Om', 'Hm'), ('Om', 'Cm')],
    [('lp:Om', 'C'), ('b:C-O', 'O')],
    'The alcohol oxygen bonds to the activated carbonyl carbon, giving a tetrahedral intermediate.'),
  step('Step 3 of 5: shift a proton to the OH that will leave.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Ha', 'H', 290, 45), A('Me', 'CH₃', 300, 180), A('Oh', 'O', 175, 180, 2), A('Ho', 'H', 130, 215),
     A('Om', 'O', 160, 110, 1, '+'), A('Hm', 'H', 130, 150), A('Cm', 'CH₃', 120, 65)],
    [('C', 'O'), ('O', 'Ha'), ('C', 'Me'), ('C', 'Oh'), ('Oh', 'Ho'), ('C', 'Om'), ('Om', 'Hm'), ('Om', 'Cm')],
    [('lp:Oh', 'Hm'), ('b:Om-Hm', 'Om')],
    'The proton moves from the added methanol to one of the OH groups. (Solvent molecules carry it across.) That OH is now water, a good leaving group.'),
  step('Step 4 of 5: water leaves.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Ha', 'H', 290, 45), A('Me', 'CH₃', 300, 180), A('Oh', 'O', 175, 185, 1, '+'), A('Ho', 'H', 130, 215), A('Hm', 'H', 150, 230),
     A('Om', 'O', 160, 110, 2), A('Cm', 'CH₃', 120, 65)],
    [('C', 'O'), ('O', 'Ha'), ('C', 'Me'), ('C', 'Oh'), ('Oh', 'Ho'), ('Oh', 'Hm'), ('C', 'Om'), ('Om', 'Cm')],
    [('lp:O', 'b:C-O'), ('b:C-Oh', 'Oh')],
    'An OH lone pair re-forms the C=O π bond as water departs.'),
  step('Step 5 of 5: lose the proton from the carbonyl oxygen.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 1, '+'), A('Ha', 'H', 290, 45), A('Me', 'CH₃', 300, 180), A('Om', 'O', 160, 110, 2), A('Cm', 'CH₃', 120, 65),
     A('Bw', 'H₂O', 380, 40, 2)],
    [('C', 'O', 2), ('O', 'Ha'), ('C', 'Me'), ('C', 'Om'), ('Om', 'Cm')],
    [('lp:Bw', 'Ha'), ('b:O-Ha', 'O')],
    'Removing the proton gives the neutral ester and regenerates the acid catalyst.'),
  step('Products: methyl acetate and water.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 300, 180), A('Om', 'O', 160, 110, 2), A('Cm', 'CH₃', 120, 65)],
    [('C', 'O', 2), ('C', 'Me'), ('C', 'Om'), ('Om', 'Cm')])
], 'Acid-catalyzed addition–elimination. Every step is reversible; excess alcohol or removing water drives it to the ester.')

# 32 Amide hydrolysis in acid
w1, wb1 = h3o('Ha', 'Ow', 330, 60)
mech('amideacid', 'Amide hydrolysis in acid: acetamide', 20, 'Acyl substitution', [
  step('Step 1 of 5: protonate the carbonyl oxygen.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 300, 180), A('N', 'NH₂', 175, 180, 1), *w1],
    [('C', 'O', 2), ('C', 'Me'), ('C', 'N'), *wb1],
    [('lp:O', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'Amides are protonated on oxygen, not nitrogen: the nitrogen lone pair is tied up by resonance with the C=O.'),
  step('Step 2 of 5: water adds.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 1, '+'), A('Ha', 'H', 290, 45), A('Me', 'CH₃', 300, 180), A('N', 'NH₂', 175, 185, 1),
     A('Wo', 'O', 120, 105, 2), A('Wa', 'H', 85, 140), A('Wb', 'H', 100, 60)],
    [('C', 'O', 2), ('O', 'Ha'), ('C', 'Me'), ('C', 'N'), ('Wo', 'Wa'), ('Wo', 'Wb')],
    [('lp:Wo', 'C'), ('b:C-O', 'O')],
    'Water adds to the activated carbonyl carbon.'),
  step('Step 3 of 5: move a proton onto nitrogen.',
    [A('C', 'C', 240, 140), A('O', 'OH', 240, 72, 2), A('Me', 'CH₃', 300, 180), A('N', 'NH₂', 175, 195, 1),
     A('Wo', 'O', 160, 110, 1, '+'), A('Wa', 'H', 140, 155), A('Wb', 'H', 125, 70)],
    [('C', 'O'), ('C', 'Me'), ('C', 'N'), ('C', 'Wo'), ('Wo', 'Wa'), ('Wo', 'Wb')],
    [('lp:N', 'Wa'), ('b:Wo-Wa', 'Wo')],
    'In the tetrahedral intermediate the nitrogen is an ordinary amine, so it is now the most basic site. Protonating it turns NH₂ into NH₃, a leaving group.'),
  step('Step 4 of 5: ammonia leaves.',
    [A('C', 'C', 240, 140), A('O', 'OH', 240, 72, 2), A('Me', 'CH₃', 300, 180), A('N', 'NH₃', 175, 195, 0, '+'), A('Wo', 'OH', 160, 110, 2)],
    [('C', 'O'), ('C', 'Me'), ('C', 'N'), ('C', 'Wo')],
    [('lp:O', 'b:C-O'), ('b:C-N', 'N')],
    'An OH lone pair re-forms the C=O, and neutral ammonia departs.'),
  step('Step 5 of 5: ammonia takes the proton, and the reaction is over.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 1, '+'), A('Hq', 'H', 290, 45), A('Me', 'CH₃', 300, 180), A('Wo', 'OH', 160, 110, 2), A('N', 'NH₃', 370, 60, 1)],
    [('C', 'O', 2), ('O', 'Hq'), ('C', 'Me'), ('C', 'Wo')],
    [('lp:N', 'Hq'), ('b:O-Hq', 'O')],
    'Ammonia is far more basic than the carboxylic acid, so it ends up as NH₄⁺. Ammonium cannot add back to the acid, so the hydrolysis cannot reverse.'),
  step('Products: acetic acid and ammonium ion.',
    [A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 300, 180), A('Wo', 'OH', 160, 110, 2), A('X', 'NH₄⁺', 380, 60)],
    [('C', 'O', 2), ('C', 'Me'), ('C', 'Wo')])
], 'Amides are the least reactive acyl derivatives, so this needs strong acid and long heating. Protonating the leaving nitrogen, then trapping it as NH₄⁺, drives it to completion.')

# 33 Amide hydrolysis in base
mech('amidebase', 'Amide hydrolysis in base: acetamide', 20, 'Acyl substitution', [
  step('Step 1 of 3: hydroxide adds.',
    [A('Oh', 'O', 110, 95, 3, '-'), A('Hh', 'H', 75, 60), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 300, 180), A('N', 'NH₂', 175, 185, 1)],
    [('Oh', 'Hh'), ('C', 'O', 2), ('C', 'Me'), ('C', 'N')],
    [('lp:Oh', 'C'), ('b:C-O', 'O')],
    'Hydroxide adds to the amide carbonyl. This is slow: the nitrogen lone pair makes an amide carbonyl the least electrophilic of the acyl derivatives.'),
  step('Step 2 of 3: the C=O re-forms and the nitrogen leaves.',
    [A('Oh', 'O', 165, 105, 2), A('Hh', 'H', 130, 70), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 3, '-'), A('Me', 'CH₃', 300, 180), A('N', 'NH₂', 190, 200, 1)],
    [('Oh', 'Hh'), ('C', 'Oh'), ('C', 'O'), ('C', 'Me'), ('C', 'N')],
    [('lp:O', 'b:C-O'), ('b:C-N', 'N')],
    'Amide ion, NH₂⁻, is a terrible leaving group, so this step is hard and usually goes back. It needs heat, and in practice the nitrogen picks up a proton from water as it leaves.'),
  step('Step 3 of 3: the irreversible acid–base step.',
    [A('Oh', 'O', 165, 105, 2), A('Hh', 'H', 115, 75), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 300, 180), A('N', 'NH₂', 45, 60, 2, '-')],
    [('Oh', 'Hh'), ('C', 'Oh'), ('C', 'O', 2), ('C', 'Me')],
    [('lp:N', 'Hh'), ('b:Oh-Hh', 'Oh')],
    'The strong base takes the acid proton at once. The carboxylate that forms is not electrophilic, which pulls the whole sequence forward.'),
  step('Products: acetate and ammonia (acid workup gives acetic acid).',
    [A('Oh', 'O', 165, 105, 3, '-'), A('C', 'C', 240, 140), A('O', 'O', 240, 72, 2), A('Me', 'CH₃', 300, 180), A('N', 'NH₃', 60, 60, 1)],
    [('C', 'Oh'), ('C', 'O', 2), ('C', 'Me')])
], 'Addition–elimination in base. The final deprotonation to a carboxylate makes it irreversible, as in saponification.')

# 34 Nitrile hydrolysis (acid), to the amide
w1, wb1 = h3o('Ha', 'Ow', 300, 60)
w2, wb2 = h3o('Hb', 'Ox', 330, 175)
mech('nitrile', 'Nitrile hydrolysis in acid: acetonitrile', 20, 'Carbonyl', [
  step('Step 1 of 5: protonate the nitrile nitrogen.',
    [A('Me', 'H₃C', 120, 140), A('C', 'C', 200, 140), A('N', 'N', 270, 140, 1), A('Ha', 'H', 330, 140), A('Ow', 'O', 395, 140, 1, '+'), A('Ow1', 'H', 430, 110), A('Ow2', 'H', 430, 170)],
    [('Me', 'C'), ('C', 'N', 3), ('Ha', 'Ow'), ('Ow', 'Ow1'), ('Ow', 'Ow2')],
    [('lp:N', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'A nitrile is a very weak base, but strong acid protonates it, making the carbon electrophilic enough for water to attack.'),
  step('Step 2 of 5: water adds to the nitrile carbon.',
    [A('Me', 'H₃C', 120, 140), A('C', 'C', 200, 140), A('N', 'N', 270, 140, 0, '+'), A('Ha', 'H', 330, 140),
     A('Wo', 'O', 200, 60, 2), A('Wa', 'H', 160, 30), A('Wb', 'H', 245, 30)],
    [('Me', 'C'), ('C', 'N', 3), ('N', 'Ha'), ('Wo', 'Wa'), ('Wo', 'Wb')],
    [('lp:Wo', 'C'), ('b:C-N', 'N')],
    'Water bonds to carbon, and one C≡N π bond moves onto nitrogen.'),
  step('Step 3 of 5: water takes a proton from the added oxygen.',
    [A('Me', 'H₃C', 120, 150), A('C', 'C', 200, 140), A('N', 'N', 270, 165, 1), A('Ha', 'H', 325, 190),
     A('Wo', 'O', 200, 70, 1, '+'), A('Wa', 'H', 150, 45), A('Wb', 'H', 245, 40), A('Bw', 'H₂O', 80, 40, 2)],
    [('Me', 'C'), ('C', 'N', 2), ('N', 'Ha'), ('C', 'Wo'), ('Wo', 'Wa'), ('Wo', 'Wb')],
    [('lp:Bw', 'Wa'), ('b:Wo-Wa', 'Wo')],
    'The neutral product has an OH on a C=N carbon: an imidic acid, the enol-like tautomer of an amide.'),
  step('Step 4 of 5: tautomerize, part 1. Protonate nitrogen.',
    [A('Me', 'H₃C', 120, 150), A('C', 'C', 200, 140), A('N', 'N', 270, 165, 1), A('Ha', 'H', 300, 215),
     A('Wo', 'O', 200, 70, 2), A('Wb', 'H', 245, 40), *w2],
    [('Me', 'C'), ('C', 'N', 2), ('N', 'Ha'), ('C', 'Wo'), ('Wo', 'Wb'), *wb2],
    [('lp:N', 'Hb'), ('b:Hb-Ox', 'Ox')],
    'The imidic acid nitrogen takes a proton from hydronium. The cation is shared with oxygen by resonance.'),
  step('Step 5 of 5: tautomerize, part 2. Remove the O–H proton.',
    [A('Me', 'H₃C', 120, 150), A('C', 'C', 200, 140), A('N', 'N', 270, 165, 0, '+'), A('Ha', 'H', 300, 215), A('Hb', 'H', 320, 135),
     A('Wo', 'O', 200, 70, 2), A('Wb', 'H', 245, 40), A('Bw', 'H₂O', 330, 40, 2)],
    [('Me', 'C'), ('C', 'N', 2), ('N', 'Ha'), ('N', 'Hb'), ('C', 'Wo'), ('Wo', 'Wb')],
    [('lp:Bw', 'Wb'), ('b:Wo-Wb', 'b:C-Wo'), ('b:C-N', 'N')],
    'Water removes the O–H proton. Those electrons form the C=O π bond, and the C=N π electrons return to nitrogen: the much more stable amide.'),
  step('Product: acetamide. Hot aqueous acid carries on to acetic acid and NH₄⁺.',
    [A('Me', 'H₃C', 120, 150), A('C', 'C', 200, 140), A('N', 'N', 270, 165, 1), A('Ha', 'H', 300, 215), A('Hb', 'H', 320, 135), A('Wo', 'O', 200, 70, 2)],
    [('Me', 'C'), ('C', 'N'), ('N', 'Ha'), ('N', 'Hb'), ('C', 'Wo', 2)])
], 'Protonate, add water, tautomerize: a nitrile becomes an amide, which then hydrolyzes like any amide.')

# 35 Grignard + nitrile, then hydrolysis of the imine
w1, wb1 = h3o('Ha', 'Ow', 330, 60)
w2, wb2 = h3o('Hb', 'Ox', 330, 175)
mech('grignitrile', 'Grignard + nitrile: making a ketone', 20, 'Carbonyl', [
  step('Step 1 of 6: the Grignard carbon adds to the nitrile carbon.',
    [A('Mg', 'BrMg', 60, 95), A('Cg', 'H₃C', 140, 140), A('C', 'C', 260, 140), A('N', 'N', 260, 65, 1), A('Et', 'CH₂CH₃', 300, 205)],
    [('Mg', 'Cg'), ('C', 'N', 3), ('C', 'Et')],
    [('b:Cg-Mg', 'C'), ('b:C-N', 'N')],
    'The carbanion-like carbon attacks the electrophilic nitrile carbon, and one π bond moves to nitrogen. The negatively charged imine salt does not react with a second Grignard, so only one adds.'),
  step('Step 2 of 6: aqueous acid workup protonates nitrogen.',
    [A('Cg', 'H₃C', 190, 140), A('C', 'C', 260, 140), A('N', 'N', 260, 72, 2, '-'), A('Et', 'CH₂CH₃', 300, 205), *w1],
    [('Cg', 'C'), ('C', 'N', 2), ('C', 'Et'), *wb1],
    [('lp:N', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'This gives a neutral imine. In aqueous acid, an imine is hydrolyzed: the rest is imine formation run backward.'),
  step('Step 3 of 6: protonate the imine to an iminium ion.',
    [A('Cg', 'H₃C', 190, 140), A('C', 'C', 260, 140), A('N', 'N', 260, 72, 1), A('Ha', 'H', 220, 35), A('Et', 'CH₂CH₃', 300, 205), *w2],
    [('Cg', 'C'), ('C', 'N', 2), ('N', 'Ha'), ('C', 'Et'), *wb2],
    [('lp:N', 'Hb'), ('b:Hb-Ox', 'Ox')],
    'Protonated, the C=N carbon is electrophilic enough for water.'),
  step('Step 4 of 6: water adds to the iminium carbon.',
    [A('Cg', 'H₃C', 190, 140), A('C', 'C', 260, 140), A('N', 'N', 260, 72, 0, '+'), A('Ha', 'H', 220, 35), A('Hb', 'H', 300, 35), A('Et', 'CH₂CH₃', 300, 205),
     A('Wo', 'O', 360, 130, 2), A('Wa', 'H', 395, 95), A('Wb', 'H', 400, 165)],
    [('Cg', 'C'), ('C', 'N', 2), ('N', 'Ha'), ('N', 'Hb'), ('C', 'Et'), ('Wo', 'Wa'), ('Wo', 'Wb')],
    [('lp:Wo', 'C'), ('b:C-N', 'N')],
    'Water bonds to carbon and the C=N π electrons return to nitrogen.'),
  step('Step 5 of 6: shift a proton from oxygen to nitrogen.',
    [A('Cg', 'H₃C', 190, 140), A('C', 'C', 260, 140), A('N', 'N', 260, 72, 1), A('Ha', 'H', 220, 35), A('Hb', 'H', 300, 35), A('Et', 'CH₂CH₃', 300, 205),
     A('Wo', 'O', 335, 140, 1, '+'), A('Wa', 'H', 360, 95), A('Wb', 'H', 385, 170)],
    [('Cg', 'C'), ('C', 'N'), ('N', 'Ha'), ('N', 'Hb'), ('C', 'Et'), ('C', 'Wo'), ('Wo', 'Wa'), ('Wo', 'Wb')],
    [('lp:N', 'Wa'), ('b:Wo-Wa', 'Wo')],
    'Moving the proton (through the solvent) makes nitrogen an NH₃⁺ group, a good leaving group, and the oxygen lone pair can then push it out.'),
  step('Step 6 of 6: ammonia leaves, and the C=O forms.',
    [A('Cg', 'H₃C', 190, 140), A('C', 'C', 260, 140), A('N', 'NH₃', 260, 65, 0, '+'), A('Et', 'CH₂CH₃', 300, 205), A('Wo', 'O', 335, 140, 2), A('Wb', 'H', 385, 170)],
    [('Cg', 'C'), ('C', 'N'), ('C', 'Et'), ('C', 'Wo'), ('Wo', 'Wb')],
    [('lp:Wo', 'b:C-Wo'), ('b:C-N', 'N')],
    'The oxygen lone pair forms the C=O π bond as ammonia departs. A last proton transfer from the oxygen (to ammonia or water) gives the neutral ketone.'),
  step('Products: butan-2-one and ammonium ion.',
    [A('Cg', 'H₃C', 190, 140), A('C', 'C', 260, 140), A('Et', 'CH₂CH₃', 300, 205), A('Wo', 'O', 335, 140, 2), A('X', 'NH₄⁺', 260, 50)],
    [('Cg', 'C'), ('C', 'Wo', 2), ('C', 'Et')])
], 'One Grignard adds to the nitrile; aqueous acid hydrolyzes the imine. Net: R–C≡N + R′MgBr gives the ketone R–CO–R′.')

# ---------- Sprint 5: enolate condensations, amines and biomolecules ----------

# 36 Claisen condensation
mech('claisen', 'Claisen condensation of ethyl acetate', 21, 'Enolate', [
  step('Step 1 of 4: ethoxide makes the ester enolate.',
    [A('Oe', 'EtO', 60, 75, 3, '-'), A('Ha', 'H', 150, 85), A('Ca', 'CH₂', 190, 140), A('C1', 'C', 280, 140), A('O1', 'O', 310, 78, 2), A('Or', 'OEt', 320, 195, 2)],
    [('Ha', 'Ca'), ('Ca', 'C1'), ('C1', 'O1', 2), ('C1', 'Or')],
    [('lp:Oe', 'Ha'), ('b:Ca-Ha', 'b:Ca-C1'), ('b:C1-O1', 'O1')],
    'Ethoxide pulls off an α-hydrogen (pKa about 25). Only a little enolate is present at any moment, which is fine: the last step pulls everything forward.',
    alts=[[('lp:Oe', 'Ha'), ('b:Ca-Ha', 'Ca')]]),
  step('Step 2 of 4: the enolate attacks a second ester.',
    [A('O1', 'O', 60, 95, 3, '-'), A('C1', 'C', 115, 145), A('Or', 'OEt', 60, 200, 2), A('Ca', 'CH₂', 200, 145), A('Cx', 'C', 300, 145), A('Ox', 'O', 300, 75, 2), A('Mx', 'CH₃', 365, 180), A('Oy', 'OEt', 300, 215, 2)],
    [('O1', 'C1'), ('C1', 'Ca', 2), ('C1', 'Or'), ('Cx', 'Ox', 2), ('Cx', 'Mx'), ('Cx', 'Oy')],
    [('lp:O1', 'b:O1-C1'), ('b:C1-Ca', 'Cx'), ('b:Cx-Ox', 'Ox')],
    "The enolate's α-carbon adds to the other ester's carbonyl carbon, giving a tetrahedral intermediate."),
  step('Step 3 of 4: the intermediate collapses and ethoxide leaves.',
    [A('O1', 'O', 60, 95, 2), A('C1', 'C', 115, 145), A('Or', 'OEt', 60, 200, 2), A('Ca', 'CH₂', 200, 145), A('Cx', 'C', 290, 145), A('Ox', 'O', 290, 75, 3, '-'), A('Mx', 'CH₃', 355, 180), A('Oy', 'OEt', 290, 215, 2)],
    [('O1', 'C1', 2), ('C1', 'Ca'), ('C1', 'Or'), ('Ca', 'Cx'), ('Cx', 'Ox'), ('Cx', 'Mx'), ('Cx', 'Oy')],
    [('lp:Ox', 'b:Cx-Ox'), ('b:Cx-Oy', 'Oy')],
    'This is acyl substitution, not aldol addition: an ester carbon carries a leaving group, so the C=O re-forms and ethoxide is expelled.'),
  step('Step 4 of 4: ethoxide takes the doubly activated proton.',
    [A('O1', 'O', 60, 95, 2), A('C1', 'C', 115, 145), A('Or', 'OEt', 60, 200, 2), A('Ca', 'CH', 200, 145), A('Hc', 'H', 200, 205), A('Cx', 'C', 290, 145), A('Ox', 'O', 290, 75, 2), A('Mx', 'CH₃', 355, 180), A('Oy', 'EtO', 300, 215, 3, '-')],
    [('O1', 'C1', 2), ('C1', 'Ca'), ('C1', 'Or'), ('Ca', 'Cx'), ('Cx', 'Ox', 2), ('Cx', 'Mx'), ('Ca', 'Hc')],
    [('lp:Oy', 'Hc'), ('b:Ca-Hc', 'b:Ca-Cx'), ('b:Cx-Ox', 'Ox')],
    'The CH₂ between two carbonyls is far more acidic (pKa about 11) than ethanol (about 16), so this step runs downhill and drives the whole condensation. That is why a full equivalent of base is needed.',
    alts=[[('lp:Oy', 'Hc'), ('b:Ca-Hc', 'Ca')]]),
  step('Product: the enolate of ethyl acetoacetate. Acid workup gives ethyl acetoacetate.',
    [A('O1', 'O', 60, 95, 2), A('C1', 'C', 115, 145), A('Or', 'OEt', 60, 200, 2), A('Ca', 'CH', 200, 145), A('Cx', 'C', 290, 145), A('Ox', 'O', 290, 75, 3, '-'), A('Mx', 'CH₃', 355, 180), A('X', 'EtOH', 420, 90)],
    [('O1', 'C1', 2), ('C1', 'Ca'), ('C1', 'Or'), ('Ca', 'Cx', 2), ('Cx', 'Ox'), ('Cx', 'Mx')])
], 'Ester enolate attacks an ester, alkoxide leaves, and deprotonating the β-keto ester drives it: a β-keto ester.')

# 37 Dieckmann condensation (intramolecular Claisen)
def dk(o1=(3, '-'), ca='CH', ox=(2, None)):
    return [A('O1', 'O', 80, 100, *o1), A('C1', 'C', 140, 80), A('Or', 'OEt', 125, 25, 2), A('Ca', ca, 210, 100), A('Cb', 'CH₂', 190, 170),
            A('Cc', 'CH₂', 255, 210), A('Cd', 'CH₂', 320, 170), A('Cx', 'C', 300, 100), A('Ox', 'O', 340, 45, *ox)]
RING5 = [('Ca', 'Cb'), ('Cb', 'Cc'), ('Cc', 'Cd'), ('Cd', 'Cx')]
mech('dieckmann', 'Dieckmann condensation of diethyl adipate', 21, 'Enolate', [
  step('Step 1 of 3: ethoxide has already made the enolate next to one ester. It attacks the other ester of the same molecule.',
    [*dk(ca='CH'), A('Oy', 'OEt', 395, 120, 2)],
    [('O1', 'C1'), ('C1', 'Ca', 2), ('C1', 'Or'), *RING5, ('Cx', 'Ox', 2), ('Cx', 'Oy')],
    [('lp:O1', 'b:O1-C1'), ('b:C1-Ca', 'Cx'), ('b:Cx-Ox', 'Ox')],
    'The new C–C bond closes a five-membered ring. Five- and six-membered rings form easily, so this works for 1,6- and 1,7-diesters.'),
  step('Step 2 of 3: the tetrahedral intermediate expels ethoxide.',
    [*dk(o1=(2, None), ox=(3, '-')), A('Oy', 'OEt', 395, 120, 2)],
    [('O1', 'C1', 2), ('C1', 'Ca'), ('C1', 'Or'), *RING5, ('Ca', 'Cx'), ('Cx', 'Ox'), ('Cx', 'Oy')],
    [('lp:Ox', 'b:Cx-Ox'), ('b:Cx-Oy', 'Oy')],
    'The ring ketone re-forms as ethoxide leaves, as in any Claisen condensation.'),
  step('Step 3 of 3: ethoxide removes the proton between the two carbonyls.',
    [*dk(o1=(2, None), ca='C'), A('Ha', 'H', 245, 60), A('Oy', 'EtO', 410, 110, 3, '-')],
    [('O1', 'C1', 2), ('C1', 'Ca'), ('C1', 'Or'), *RING5, ('Ca', 'Cx'), ('Cx', 'Ox', 2), ('Ca', 'Ha')],
    [('lp:Oy', 'Ha'), ('b:Ca-Ha', 'b:Ca-Cx'), ('b:Cx-Ox', 'Ox')],
    'The β-keto ester is much more acidic than ethanol, so this deprotonation is downhill and pulls the reaction to completion.',
    alts=[[('lp:Oy', 'Ha'), ('b:Ca-Ha', 'Ca')]],
    say=['Ethoxide takes the proton on the ring carbon between the two carbonyls.', 'The C–H electrons become a C=C inside the ring.', 'The ketone π electrons move onto oxygen: a stabilized enolate.']),
  step('Product: the stabilized enolate. Acid workup gives ethyl 2-oxocyclopentanecarboxylate.',
    [*dk(o1=(2, None), ca='C', ox=(3, '-')), A('X', 'EtOH', 420, 200)],
    [('O1', 'C1', 2), ('C1', 'Ca'), ('C1', 'Or'), *RING5, ('Ca', 'Cx', 2), ('Cx', 'Ox')])
], 'An intramolecular Claisen condensation: a diester closes into a cyclic β-keto ester.')

# 38 Michael addition
mech('michael', 'Michael addition: malonate + methyl vinyl ketone', 21, 'Enolate', [
  step('Step 1 of 2: the malonate anion adds to the β-carbon.',
    [A('Cm', 'CH', 90, 120, 1, '-'), A('E1', 'CO₂Et', 50, 60), A('E2', 'CO₂Et', 50, 185), A('Cb', 'H₂C', 210, 120), A('Ca', 'CH', 280, 160), A('Ck', 'C', 360, 120), A('O', 'O', 360, 52, 2), A('Me', 'CH₃', 430, 160)],
    [('Cm', 'E1'), ('Cm', 'E2'), ('Cb', 'Ca', 2), ('Ca', 'Ck'), ('Ck', 'O', 2), ('Ck', 'Me')],
    [('lp:Cm', 'Cb'), ('b:Cb-Ca', 'b:Ca-Ck'), ('b:Ck-O', 'O')],
    'The C=C is conjugated with the C=O, so its far end (the β-carbon) is electron-poor. A soft, stabilized nucleophile adds there, and the electrons flow through to oxygen.',
    say=['The malonate carbon lone pair attacks the β-carbon (the CH₂ end).', 'The C=C π electrons shift toward the carbonyl carbon.', 'The C=O π electrons move onto oxygen: an enolate.']),
  step('Step 2 of 2: the enolate takes a proton on carbon.',
    [A('Cm', 'CH', 90, 120), A('E1', 'CO₂Et', 50, 60), A('E2', 'CO₂Et', 50, 185), A('Cb', 'CH₂', 190, 120), A('Ca', 'CH', 270, 160), A('Ck', 'C', 350, 120), A('O', 'O', 350, 52, 3, '-'), A('Me', 'CH₃', 420, 160), A('H', 'H', 280, 220), A('Oe', 'OEt', 350, 220, 2)],
    [('Cm', 'E1'), ('Cm', 'E2'), ('Cm', 'Cb'), ('Cb', 'Ca'), ('Ca', 'Ck', 2), ('Ck', 'O'), ('Ck', 'Me'), ('H', 'Oe')],
    [('lp:O', 'b:O-Ck'), ('b:Ca-Ck', 'H'), ('b:H-Oe', 'Oe')],
    'Ethanol protonates the α-carbon, giving back the C=O and regenerating ethoxide, so only a catalytic amount of base is needed.'),
  step('Product: diethyl 2-(3-oxobutyl)malonate, a 1,5-dicarbonyl compound.',
    [A('Cm', 'CH', 90, 120), A('E1', 'CO₂Et', 50, 60), A('E2', 'CO₂Et', 50, 185), A('Cb', 'CH₂', 190, 120), A('Ca', 'CH₂', 270, 160), A('Ck', 'C', 350, 120), A('O', 'O', 350, 52, 2), A('Me', 'CH₃', 420, 160)],
    [('Cm', 'E1'), ('Cm', 'E2'), ('Cm', 'Cb'), ('Cb', 'Ca'), ('Ca', 'Ck'), ('Ck', 'O', 2), ('Ck', 'Me')])
], 'Conjugate (1,4) addition: a stabilized carbanion adds to the β-carbon of an α,β-unsaturated carbonyl.')

# 39 Robinson annulation (after the Michael addition): intramolecular aldol, then E1cB
# Two hexagons that share the C1–C2 edge. Left: the old cyclohexanone ring. Right: the new ring.
LR = [A('L6', '', 170, 86), A('L5', '', 132, 108), A('L4', '', 132, 152), A('L3', '', 170, 174)]
LB = [('C1', 'L6'), ('L6', 'L5'), ('L5', 'L4'), ('L4', 'L3'), ('L3', 'C2'), ('C2', 'C1')]
SIDE = [('C2', 'S2'), ('S2', 'S1'), ('S1', 'Ck')]
def rb(ok=(2, None), o1=None, cm='', extra=()):
    at = [*LR, A('C1', '', 208, 108), A('C2', '', 208, 152), A('S2', '', 246, 174), A('S1', '', 284, 152), A('Ck', '', 284, 108), A('Ok', 'O', 325, 85, *ok), A('Cm', cm, 246, 86)]
    if o1: at.append(o1)
    return at + list(extra)
mech('robinson', 'Robinson annulation: closing the ring', 21, 'Enolate', [
  step('Step 1 of 4: the Michael addition (see Michael addition) has already joined methyl vinyl ketone to cyclohexanone. Now the side-chain enolate attacks the ring ketone.',
    [*LR, A('C1', '', 208, 108), A('C2', '', 208, 152), A('O1', 'O', 205, 45, 2), A('S2', '', 246, 174), A('S1', '', 284, 152), A('Ck', '', 284, 108), A('Ok', 'O', 335, 90, 3, '-'), A('Cm', 'CH₂', 275, 55)],
    [*LB, ('C1', 'O1', 2), *SIDE, ('Ck', 'Ok'), ('Ck', 'Cm', 2)],
    [('lp:Ok', 'b:Ok-Ck'), ('b:Ck-Cm', 'C1'), ('b:C1-O1', 'O1')],
    'An intramolecular aldol addition. Of the possible enolates, this one closes a six-membered ring, so it wins.'),
  step('Step 2 of 4: water protonates the alkoxide.',
    rb(o1=A('O1', 'O', 180, 45, 3, '-'), cm='CH₂', extra=[A('Hw', 'H', 120, 40), A('Ow', 'OH', 60, 40, 2)]),
    [*LB, ('C1', 'O1'), *SIDE, ('Ck', 'Ok', 2), ('Ck', 'Cm'), ('Cm', 'C1'), ('Hw', 'Ow')],
    [('lp:O1', 'Hw'), ('b:Hw-Ow', 'Ow')],
    'The β-hydroxy ketone (the aldol) forms, and hydroxide is regenerated.'),
  step('Step 3 of 4: hydroxide removes an α-hydrogen (E1cB, part 1).',
    rb(o1=A('O1', 'OH', 180, 45, 2), cm='CH', extra=[A('Hm', 'H', 262, 35), A('Ob', 'HO', 330, 20, 3, '-')]),
    [*LB, ('C1', 'O1'), *SIDE, ('Ck', 'Ok', 2), ('Ck', 'Cm'), ('Cm', 'C1'), ('Cm', 'Hm')],
    [('lp:Ob', 'Hm'), ('b:Cm-Hm', 'b:Cm-Ck'), ('b:Ck-Ok', 'Ok')],
    'With heat, the α-hydrogen between the ketone and the C–OH carbon is removed to make an enolate.',
    alts=[[('lp:Ob', 'Hm'), ('b:Cm-Hm', 'Cm')]]),
  step('Step 4 of 4: the enolate pushes out hydroxide (E1cB, part 2).',
    rb(ok=(3, '-'), o1=A('O1', 'OH', 180, 45, 2), cm='CH'),
    [*LB, ('C1', 'O1'), *SIDE, ('Ck', 'Ok'), ('Ck', 'Cm', 2), ('Cm', 'C1')],
    [('lp:Ok', 'b:Ok-Ck'), ('b:Ck-Cm', 'b:Cm-C1'), ('b:C1-O1', 'O1')],
    'Hydroxide is normally a poor leaving group, but it can leave from an enolate because the product C=C is conjugated with the C=O.'),
  step('Product: an octalone, Δ¹⁽⁹⁾-octalin-2-one (a new six-membered ring with a conjugated enone).',
    rb(cm='CH', extra=[A('X', 'HO⁻', 90, 40)]),
    [*LB, *SIDE, ('Ck', 'Ok', 2), ('Ck', 'Cm'), ('Cm', 'C1', 2)])
], 'Michael addition, then intramolecular aldol condensation: a ketone and methyl vinyl ketone build a new six-membered ring.')

# 40 E1cB dehydration of an aldol
mech('e1cb', 'E1cB: dehydrating 3-hydroxybutanal', 21, 'Elimination', [
  step('Step 1 of 2: hydroxide removes an α-hydrogen.',
    [A('Ob', 'HO', 60, 60, 3, '-'), A('Ha', 'H', 150, 75), A('Ca', 'CH', 190, 135), A('C1', 'CH', 115, 175), A('O', 'O', 50, 160, 2), A('Cb', 'CH', 285, 135), A('Oh', 'OH', 285, 65, 2), A('Me', 'CH₃', 360, 170)],
    [('Ha', 'Ca'), ('Ca', 'C1'), ('C1', 'O', 2), ('Ca', 'Cb'), ('Cb', 'Oh'), ('Cb', 'Me')],
    [('lp:Ob', 'Ha'), ('b:Ca-Ha', 'b:Ca-C1'), ('b:C1-O', 'O')],
    'The α-hydrogen is acidic because the enolate it gives is stabilized by the C=O. This is the "conjugate base" (cB) step.',
    alts=[[('lp:Ob', 'Ha'), ('b:Ca-Ha', 'Ca')]]),
  step('Step 2 of 2: the enolate expels hydroxide from the β-carbon.',
    [A('O', 'O', 50, 160, 3, '-'), A('C1', 'CH', 115, 175), A('Ca', 'CH', 190, 135), A('Cb', 'CH', 285, 135), A('Oh', 'OH', 285, 65, 2), A('Me', 'CH₃', 360, 170)],
    [('O', 'C1'), ('C1', 'Ca', 2), ('Ca', 'Cb'), ('Cb', 'Oh'), ('Cb', 'Me')],
    [('lp:O', 'b:O-C1'), ('b:C1-Ca', 'b:Ca-Cb'), ('b:Cb-Oh', 'Oh')],
    'The leaving group leaves in a separate, later step from the anion (the 1 in E1cB means unimolecular). It works with a leaving group as poor as hydroxide because the new C=C is conjugated.'),
  step('Products: but-2-enal (crotonaldehyde) and hydroxide.',
    [A('O', 'O', 50, 160, 2), A('C1', 'CH', 115, 175), A('Ca', 'CH', 190, 135), A('Cb', 'CH', 285, 135), A('Me', 'CH₃', 360, 170), A('Oh', 'HO', 300, 50, 3, '-')],
    [('O', 'C1', 2), ('C1', 'Ca'), ('Ca', 'Cb', 2), ('Cb', 'Me')])
], 'Elimination through the enolate: deprotonate first, then lose the leaving group. It turns aldol products into conjugated enones.')

# 41 Haloform
mech('haloform', 'Haloform reaction of acetophenone', 21, 'Enolate', [
  step('Step 1 of 5: hydroxide makes the enolate.',
    [A('Ob', 'HO', 60, 60, 3, '-'), A('Ha', 'H', 150, 75), A('Ca', 'CH₂', 190, 135), A('C1', 'C', 280, 135), A('O', 'O', 310, 70, 2), A('Ph', 'Ph', 345, 175)],
    [('Ha', 'Ca'), ('Ca', 'C1'), ('C1', 'O', 2), ('C1', 'Ph')],
    [('lp:Ob', 'Ha'), ('b:Ca-Ha', 'b:Ca-C1'), ('b:C1-O', 'O')],
    'Base removes an α-hydrogen of the methyl group.',
    alts=[[('lp:Ob', 'Ha'), ('b:Ca-Ha', 'Ca')]]),
  step('Step 2 of 5: the enolate attacks Br₂.',
    [A('O', 'O', 300, 70, 3, '-'), A('C1', 'C', 270, 135), A('Ph', 'Ph', 335, 175), A('Ca', 'CH₂', 180, 135), A('B1', 'Br', 120, 75, 3), A('B2', 'Br', 60, 30, 3)],
    [('O', 'C1'), ('C1', 'Ca', 2), ('C1', 'Ph'), ('B1', 'B2')],
    [('lp:O', 'b:O-C1'), ('b:C1-Ca', 'B1'), ('b:B1-B2', 'B2')],
    'The α-carbon bonds to bromine. Each bromine added makes the remaining α-hydrogens more acidic, so the second and third brominations are faster still: the CH₃ becomes CBr₃.'),
  step('Step 3 of 5: after two more rounds, hydroxide adds to the C=O.',
    [A('Oh', 'HO', 300, 210, 3, '-'), A('C1', 'C', 270, 135), A('O', 'O', 300, 70, 2), A('Ph', 'Ph', 350, 160), A('Ca', 'C', 180, 135), A('B1', 'Br', 130, 80, 3), A('X2', 'Br', 115, 165, 3), A('X3', 'Br', 180, 205, 3)],
    [('C1', 'O', 2), ('C1', 'Ph'), ('C1', 'Ca'), ('Ca', 'B1'), ('Ca', 'X2'), ('Ca', 'X3')],
    [('lp:Oh', 'C1'), ('b:C1-O', 'O')],
    'The three bromines pull electron density from the carbonyl carbon, and hydroxide adds to it.'),
  step('Step 4 of 5: the C=O re-forms and CBr₃⁻ leaves.',
    [A('Oh', 'OH', 280, 210, 2), A('C1', 'C', 270, 135), A('O', 'O', 300, 70, 3, '-'), A('Ph', 'Ph', 350, 160), A('Ca', 'C', 180, 135), A('B1', 'Br', 130, 80, 3), A('X2', 'Br', 115, 165, 3), A('X3', 'Br', 180, 205, 3)],
    [('C1', 'O'), ('C1', 'Ph'), ('C1', 'Ca'), ('C1', 'Oh'), ('Ca', 'B1'), ('Ca', 'X2'), ('Ca', 'X3')],
    [('lp:O', 'b:O-C1'), ('b:C1-Ca', 'Ca')],
    'A carbanion is usually a terrible leaving group, but three bromines stabilize this one enough (the pKa of CHBr₃ is about 14).'),
  step('Step 5 of 5: proton transfer.',
    [A('Oh', 'O', 300, 205, 2), A('Hx', 'H', 240, 215), A('C1', 'C', 300, 135), A('O', 'O', 330, 70, 2), A('Ph', 'Ph', 380, 160), A('Ca', 'C', 150, 135, 1, '-'), A('B1', 'Br', 100, 80, 3), A('X2', 'Br', 85, 165, 3), A('X3', 'Br', 150, 205, 3)],
    [('C1', 'O', 2), ('C1', 'Ph'), ('C1', 'Oh'), ('Oh', 'Hx'), ('Ca', 'B1'), ('Ca', 'X2'), ('Ca', 'X3')],
    [('lp:Ca', 'Hx'), ('b:Oh-Hx', 'Oh')],
    'The carbanion takes the acid proton, giving bromoform and a carboxylate. Acid workup later gives benzoic acid.'),
  step('Products: benzoate and bromoform (CHBr₃).',
    [A('Oh', 'O', 300, 205, 3, '-'), A('C1', 'C', 300, 135), A('O', 'O', 330, 70, 2), A('Ph', 'Ph', 380, 160), A('Ca', 'CH', 150, 135), A('B1', 'Br', 100, 80, 3), A('X2', 'Br', 85, 165, 3), A('X3', 'Br', 150, 205, 3)],
    [('C1', 'O', 2), ('C1', 'Ph'), ('C1', 'Oh'), ('Ca', 'B1'), ('Ca', 'X2'), ('Ca', 'X3')])
], 'Triple α-halogenation in base, then the CX₃ group is cut off: a methyl ketone becomes a carboxylic acid with one carbon fewer.')

# 42 Hofmann elimination
mech('hofelim', 'Hofmann elimination', 22, 'Elimination', [
  step('One E2 step. Hydroxide removes a β-hydrogen from the methyl group, and trimethylamine leaves.',
    [A('Ob', 'HO', 70, 55, 3, '-'), A('H1', 'H', 175, 62), A('C1', 'CH₂', 195, 120), A('Ca', 'CH', 285, 120), A('Et', 'CH₂CH₃', 370, 95), A('N', 'N(CH₃)₃', 300, 190, 0, '+')],
    [('C1', 'H1'), ('C1', 'Ca'), ('Ca', 'Et'), ('Ca', 'N')],
    [('lp:Ob', 'H1'), ('b:C1-H1', 'b:C1-Ca'), ('b:Ca-N', 'N')],
    'The leaving group is a bulky, positively charged trimethylammonium group. The base removes the most accessible β-hydrogen, so the less substituted alkene forms.'),
  step('Products: but-1-ene (the Hofmann product), trimethylamine and water.',
    [A('C1', 'H₂C', 195, 120), A('Ca', 'CH', 285, 120), A('Et', 'CH₂CH₃', 370, 95), A('N', 'N(CH₃)₃', 320, 195, 1), A('W', 'H₂O', 90, 55, 2)],
    [('C1', 'Ca', 2), ('Ca', 'Et')])
], 'Exhaustive methylation makes a good leaving group; E2 then gives the less substituted (Hofmann) alkene.')

# 43 Reductive amination
mech('redamin', 'Reductive amination: acetone + methylamine', 22, 'Carbonyl', [
  step('Step 1 of 5: the amine adds to the C=O.',
    [A('N', 'NH', 90, 110, 1), A('Hn', 'H', 90, 170), A('Mn', 'CH₃', 40, 70), A('C', 'C', 230, 130), A('O', 'O', 230, 60, 2), A('M1', 'CH₃', 290, 170), A('M2', 'CH₃', 210, 195)],
    [('N', 'Hn'), ('N', 'Mn'), ('C', 'O', 2), ('C', 'M1'), ('C', 'M2')],
    [('lp:N', 'C'), ('b:C-O', 'O')],
    'Nitrogen\'s lone pair adds to the carbonyl carbon. Mild acid (pH about 5) speeds the steps that follow.'),
  step('Step 2 of 5: a proton moves from nitrogen to oxygen.',
    [A('N', 'NH', 150, 130, 0, '+'), A('Hn', 'H', 150, 190), A('Mn', 'CH₃', 100, 90), A('C', 'C', 230, 130), A('O', 'O', 230, 60, 3, '-'), A('M1', 'CH₃', 290, 170), A('M2', 'CH₃', 220, 200)],
    [('N', 'Hn'), ('N', 'Mn'), ('N', 'C'), ('C', 'O'), ('C', 'M1'), ('C', 'M2')],
    [('lp:O', 'Hn'), ('b:N-Hn', 'N')],
    'The result is a neutral carbinolamine. (In solution the proton moves through the solvent.)'),
  step('Step 3 of 5: acid protonates the OH.',
    [A('N', 'NH', 150, 130, 1), A('Mn', 'CH₃', 100, 90), A('C', 'C', 230, 130), A('O', 'O', 230, 60, 2), A('Hn', 'H', 180, 35), A('M1', 'CH₃', 290, 170), A('M2', 'CH₃', 220, 200), A('Ha', 'H', 300, 40), A('Ow', 'OH₂', 370, 40, 1, '+')],
    [('N', 'Mn'), ('N', 'C'), ('C', 'O'), ('O', 'Hn'), ('C', 'M1'), ('C', 'M2'), ('Ha', 'Ow')],
    [('lp:O', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'Turning OH into OH₂⁺ gives it a good leaving group: water.'),
  step('Step 4 of 5: nitrogen pushes out water, making an iminium ion.',
    [A('N', 'NH', 150, 130, 1), A('Mn', 'CH₃', 100, 90), A('C', 'C', 230, 130), A('O', 'O', 230, 60, 1, '+'), A('Hn', 'H', 180, 35), A('Ha', 'H', 280, 35), A('M1', 'CH₃', 290, 170), A('M2', 'CH₃', 220, 200)],
    [('N', 'Mn'), ('N', 'C'), ('C', 'O'), ('O', 'Hn'), ('O', 'Ha'), ('C', 'M1'), ('C', 'M2')],
    [('lp:N', 'b:N-C'), ('b:C-O', 'O')],
    'The nitrogen lone pair forms a C=N bond as water leaves. The iminium ion is more electrophilic than the ketone was.'),
  step('Step 5 of 5: cyanoborohydride delivers a hydride to the iminium carbon.',
    [A('N', 'NH', 150, 130, 0, '+'), A('Mn', 'CH₃', 100, 90), A('C', 'C', 230, 130), A('M1', 'CH₃', 290, 170), A('M2', 'CH₃', 220, 200), A('B', 'BH₂CN', 330, 50, 0, '-'), A('Hh', 'H', 260, 55)],
    [('N', 'Mn'), ('N', 'C', 2), ('C', 'M1'), ('C', 'M2'), ('B', 'Hh')],
    [('b:B-Hh', 'C'), ('b:C-N', 'N')],
    'NaBH₃CN is a weak hydride donor: it reduces the iminium ion fast but the ketone only slowly, so all of this can happen in one pot.'),
  step('Product: N-methylpropan-2-amine.',
    [A('N', 'NH', 150, 130, 1), A('Mn', 'CH₃', 100, 90), A('C', 'C', 230, 130), A('Hh', 'H', 245, 70), A('M1', 'CH₃', 290, 170), A('M2', 'CH₃', 220, 200)],
    [('N', 'Mn'), ('N', 'C'), ('C', 'Hh'), ('C', 'M1'), ('C', 'M2')])
], 'Imine (iminium) formation, then reduction: a C=O becomes a C–N bond, with no over-alkylation.')

# 44 Glycoside formation through an oxocarbenium ion
SUG = [('Or', 'C1'), ('C1', 'C2'), ('C2', 'C3'), ('C3', 'C4'), ('C4', 'C5'), ('C5', 'Or')]
def pyr(orc=(2, None), extra=()):
    return [A('Or', 'O', 243, 105, *orc), A('C1', '', 243, 155), A('C2', '', 200, 180), A('C3', '', 157, 155), A('C4', '', 157, 105), A('C5', '', 200, 80), *extra]
mech('glycoside', 'Glycoside formation: glucose + methanol', 24, 'Carbohydrate', [
  step('Step 1 of 4: acid protonates the anomeric OH. (The ring\'s other OH groups are not shown.)',
    pyr(extra=[A('O1', 'OH', 300, 185, 2), A('Ha', 'H', 360, 160), A('Ow', 'OH₂', 420, 135, 1, '+')]),
    [*SUG, ('C1', 'O1'), ('Ha', 'Ow')],
    [('lp:O1', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'Only the anomeric OH reacts: it is the hemiacetal OH, on the carbon that also carries the ring oxygen.'),
  step('Step 2 of 4: the ring oxygen pushes out water.',
    pyr(extra=[A('O1', 'OH₂', 310, 190, 1, '+')]),
    [*SUG, ('C1', 'O1')],
    [('lp:Or', 'b:Or-C1'), ('b:C1-O1', 'O1')],
    'The ring oxygen\'s lone pair forms a C=O⁺ bond as water leaves: an oxocarbenium ion. This is the slow step.'),
  step('Step 3 of 4: methanol adds to the oxocarbenium ion.',
    pyr(orc=(1, '+'), extra=[A('Om', 'O', 310, 190, 2), A('Me', 'CH₃', 375, 190), A('Hm', 'H', 310, 240)]),
    [('Or', 'C1', 2), ('C1', 'C2'), ('C2', 'C3'), ('C3', 'C4'), ('C4', 'C5'), ('C5', 'Or'), ('Om', 'Me'), ('Om', 'Hm')],
    [('lp:Om', 'C1'), ('b:C1-Or', 'Or')],
    'The flat cation can be attacked from either face, so both anomers form. Under these equilibrating conditions the α anomer is the major one (the anomeric effect).'),
  step('Step 4 of 4: methanol takes the extra proton.',
    pyr(extra=[A('Om', 'O', 300, 185, 1, '+'), A('Me', 'CH₃', 365, 185), A('Hm', 'H', 330, 225), A('Ob', 'CH₃OH', 420, 235, 2)]),
    [*SUG, ('C1', 'Om'), ('Om', 'Me'), ('Om', 'Hm')],
    [('lp:Ob', 'Hm'), ('b:Om-Hm', 'Om')],
    'Losing the proton gives the neutral glycoside and regenerates the acid catalyst.'),
  step('Product: methyl glucopyranoside, an acetal. It is no longer a reducing sugar and does not mutarotate.',
    pyr(extra=[A('Om', 'O', 300, 185, 2), A('Me', 'CH₃', 365, 185)]),
    [*SUG, ('C1', 'Om'), ('Om', 'Me')])
], 'The hemiacetal OH leaves as water, giving an oxocarbenium ion; an alcohol adds to make an acetal, the glycoside.')

# 45 Mutarotation (acid-catalyzed)
SUGO = [('C1', 'C2'), ('C2', 'C3'), ('C3', 'C4'), ('C4', 'C5'), ('C5', 'Or')]
mech('mutarot', 'Mutarotation of glucose', 24, 'Carbohydrate', [
  step('Step 1 of 5: acid protonates the ring oxygen. (The other OH groups are not shown.)',
    pyr(extra=[A('O1', 'OH', 300, 185, 2), A('Ha', 'H', 285, 60), A('Ow', 'OH₂', 350, 35, 1, '+')]),
    [*SUG, ('C1', 'O1'), ('Ha', 'Ow')],
    [('lp:Or', 'Ha'), ('b:Ha-Ow', 'Ow')],
    'Starting from one anomer (say β). Protonating the ring oxygen makes it a leaving group.'),
  step('Step 2 of 5: the ring opens.',
    pyr(orc=(1, '+'), extra=[A('O1', 'OH', 300, 185, 2), A('Ha', 'H', 285, 60)]),
    [*SUG, ('C1', 'O1'), ('Or', 'Ha')],
    [('lp:O1', 'b:O1-C1'), ('b:C1-Or', 'Or')],
    'The anomeric OH forms a C=O⁺ as the C1–O bond to the ring oxygen breaks: the open-chain form, still protonated.'),
  step('Step 3 of 5: water removes the proton: the open-chain aldehyde.',
    pyr(extra=[A('O1', 'O', 300, 185, 1, '+'), A('H1', 'H', 350, 215), A('W', 'OH₂', 420, 215, 2), A('Ha', 'H', 285, 60)]),
    [*SUGO, ('C1', 'O1', 2), ('O1', 'H1'), ('Or', 'Ha')],
    [('lp:W', 'H1'), ('b:O1-H1', 'O1')],
    'In water, a small fraction of glucose (well under 1%) is in this open-chain form at any moment.'),
  step('Step 4 of 5: the C5 oxygen adds back, this time to the other face of the C=O.',
    pyr(extra=[A('O1', 'O', 300, 185, 2), A('Ha', 'H', 285, 60)]),
    [*SUGO, ('C1', 'O1', 2), ('Or', 'Ha')],
    [('lp:Or', 'C1'), ('b:C1-O1', 'O1')],
    'The aldehyde carbon is flat, so the ring can close from either face. Closing from the other face gives the other anomer.'),
  step('Step 5 of 5: proton transfer (through the solvent) back to the new OH.',
    pyr(orc=(1, '+'), extra=[A('O1', 'O', 300, 185, 3, '-'), A('Ha', 'H', 285, 60)]),
    [*SUG, ('C1', 'O1'), ('Or', 'Ha')],
    [('lp:O1', 'Ha'), ('b:Or-Ha', 'Or')],
    'Repeating these steps in both directions brings the anomers to equilibrium: about 36% α and 64% β for glucose in water. The optical rotation changes until it gets there.'),
  step('Product: the other anomer (here α).',
    pyr(extra=[A('O1', 'O', 300, 185, 2), A('Ha', 'H', 345, 205)]),
    [*SUG, ('C1', 'O1'), ('O1', 'Ha')])
], 'Ring opening to the aldehyde and reclosing from either face interconverts the α and β anomers.')

# 46 DCC peptide coupling
mech('dcc', 'DCC coupling: making a peptide bond', 25, 'Acyl substitution', [
  step('Step 1 of 5: the carboxylic acid protonates DCC.',
    [A('R', 'R', 40, 150), A('Cc', 'C', 100, 120), A('Oc', 'O', 100, 55, 2), A('Oa', 'O', 165, 155, 2), A('Hd', 'H', 215, 130), A('N1', 'N', 270, 110, 1), A('Cy1', 'Cy', 270, 45), A('Cd', 'C', 340, 140), A('N2', 'N', 410, 170, 1), A('Cy2', 'Cy', 465, 140)],
    [('R', 'Cc'), ('Cc', 'Oc', 2), ('Cc', 'Oa'), ('Oa', 'Hd'), ('N1', 'Cy1'), ('N1', 'Cd', 2), ('Cd', 'N2', 2), ('N2', 'Cy2')],
    [('lp:N1', 'Hd'), ('b:Oa-Hd', 'Oa')],
    'DCC (dicyclohexylcarbodiimide, Cy = cyclohexyl) is basic at nitrogen. R is the protected amino acid, for example Boc-alanine.'),
  step('Step 2 of 5: the carboxylate adds to the carbodiimide carbon.',
    [A('R', 'R', 40, 150), A('Cc', 'C', 100, 120), A('Oc', 'O', 100, 55, 2), A('Oa', 'O', 165, 155, 3, '-'), A('Hd', 'H', 300, 60), A('N1', 'N', 290, 110, 0, '+'), A('Cy1', 'Cy', 345, 70), A('Cd', 'C', 260, 175), A('N2', 'N', 320, 215, 1), A('Cy2', 'Cy', 390, 215)],
    [('R', 'Cc'), ('Cc', 'Oc', 2), ('Cc', 'Oa'), ('N1', 'Hd'), ('N1', 'Cy1'), ('N1', 'Cd', 2), ('Cd', 'N2', 2), ('N2', 'Cy2')],
    [('lp:Oa', 'Cd'), ('b:Cd-N1', 'N1')],
    'The product, an O-acylisourea, is an activated ester: the acid\'s OH has been turned into a good leaving group.'),
  step('Step 3 of 5: the amine adds to the activated carbonyl.',
    [A('R', 'R', 40, 150), A('Cc', 'C', 100, 120), A('Oc', 'O', 100, 55, 2), A('Oa', 'O', 165, 155, 2), A('Hd', 'H', 300, 60), A('N1', 'N', 290, 110, 1), A('Cy1', 'Cy', 345, 70), A('Cd', 'C', 260, 175), A('N2', 'N', 320, 215, 1), A('Cy2', 'Cy', 390, 215), A('Na', 'NH₂', 160, 225, 1), A('Ra', 'R′', 100, 225)],
    [('R', 'Cc'), ('Cc', 'Oc', 2), ('Cc', 'Oa'), ('Oa', 'Cd'), ('N1', 'Hd'), ('N1', 'Cy1'), ('N1', 'Cd'), ('Cd', 'N2', 2), ('N2', 'Cy2'), ('Na', 'Ra')],
    [('lp:Na', 'Cc'), ('b:Cc-Oc', 'Oc')],
    'The amino group of the second amino acid (R′, its carboxyl protected as an ester) attacks the acyl carbon.'),
  step('Step 4 of 5: the intermediate collapses, expelling the urea part.',
    [A('R', 'R', 40, 150), A('Cc', 'C', 100, 120), A('Oc', 'O', 100, 55, 3, '-'), A('Oa', 'O', 165, 155, 2), A('Hd', 'H', 300, 60), A('N1', 'N', 290, 110, 1), A('Cy1', 'Cy', 345, 70), A('Cd', 'C', 260, 175), A('N2', 'N', 320, 215, 1), A('Cy2', 'Cy', 390, 215), A('Na', 'NH₂', 125, 190, 0, '+'), A('Ra', 'R′', 75, 225)],
    [('R', 'Cc'), ('Cc', 'Oc'), ('Cc', 'Oa'), ('Oa', 'Cd'), ('N1', 'Hd'), ('N1', 'Cy1'), ('N1', 'Cd'), ('Cd', 'N2', 2), ('N2', 'Cy2'), ('Na', 'Ra'), ('Na', 'Cc')],
    [('lp:Oc', 'b:Oc-Cc'), ('b:Cc-Oa', 'Oa')],
    'The C=O re-forms and the C–O bond to the isourea breaks. The leaving group is stabilized by resonance, which is why it leaves so readily.'),
  step('Step 5 of 5: proton transfer gives dicyclohexylurea (DCU).',
    [A('R', 'R', 40, 150), A('Cc', 'C', 100, 120), A('Oc', 'O', 100, 55, 2), A('Na', 'NH', 125, 190, 0, '+'), A('Hn', 'H', 205, 215), A('Ra', 'R′', 75, 225), A('Oa', 'O', 230, 140, 3, '-'), A('Hd', 'H', 345, 60), A('N1', 'N', 335, 110, 1), A('Cy1', 'Cy', 395, 70), A('Cd', 'C', 300, 160), A('N2', 'N', 330, 215, 1), A('Cy2', 'Cy', 400, 215)],
    [('R', 'Cc'), ('Cc', 'Oc', 2), ('Na', 'Cc'), ('Na', 'Hn'), ('Na', 'Ra'), ('Oa', 'Cd'), ('N1', 'Hd'), ('N1', 'Cy1'), ('N1', 'Cd'), ('Cd', 'N2', 2), ('N2', 'Cy2')],
    [('lp:Oa', 'b:Oa-Cd'), ('b:Cd-N2', 'Hn'), ('b:Na-Hn', 'Na')],
    'The urea oxygen\'s charge flows into a C=O, and the C=N electrons take the proton from the new amide nitrogen.',
    say=['The oxygen lone pair forms the urea C=O.', 'The C=N π electrons pick up the N–H proton of the new amide.', 'The N–H electrons stay on the amide nitrogen, now neutral.']),
  step('Products: the dipeptide (an amide) and DCU, an insoluble urea that is filtered off.',
    [A('R', 'R', 40, 150), A('Cc', 'C', 100, 120), A('Oc', 'O', 100, 55, 2), A('Na', 'NH', 125, 190, 1), A('Ra', 'R′', 75, 225), A('Oa', 'O', 300, 95, 2), A('N1', 'NH', 370, 140, 1), A('Cy1', 'Cy', 430, 110), A('Cd', 'C', 300, 160), A('N2', 'NH', 330, 215, 1), A('Cy2', 'Cy', 400, 215)],
    [('R', 'Cc'), ('Cc', 'Oc', 2), ('Na', 'Cc'), ('Na', 'Ra'), ('Oa', 'Cd', 2), ('N1', 'Cy1'), ('N1', 'Cd'), ('Cd', 'N2'), ('N2', 'Cy2')])
], 'DCC turns a carboxylic acid into an activated ester; the amine then does acyl substitution, and DCC leaves as a urea.')

# 47 Aldose to ketose through the enediol (base)
mech('enediol', 'Aldose to ketose: glyceraldehyde in base', 24, 'Carbohydrate', [
  step('Step 1 of 4: hydroxide removes the α-hydrogen.',
    [A('Ob', 'HO', 60, 60, 3, '-'), A('Ha', 'H', 150, 75), A('C2', 'C', 190, 135), A('C1', 'CH', 115, 175), A('O1', 'O', 50, 160, 2), A('O2', 'OH', 190, 205, 2), A('C3', 'CH₂', 265, 135), A('O3', 'OH', 335, 135, 2)],
    [('Ha', 'C2'), ('C2', 'C1'), ('C1', 'O1', 2), ('C2', 'O2'), ('C2', 'C3'), ('C3', 'O3')],
    [('lp:Ob', 'Ha'), ('b:C2-Ha', 'b:C2-C1'), ('b:C1-O1', 'O1')],
    'The hydrogen on C2 is next to the C=O, so losing it gives an enolate. C2 is now flat, and its configuration is lost.',
    alts=[[('lp:Ob', 'Ha'), ('b:C2-Ha', 'C2')]]),
  step('Step 2 of 4: the enolate oxygen takes a proton from water.',
    [A('O1', 'O', 60, 160, 3, '-'), A('C1', 'CH', 130, 185), A('C2', 'C', 205, 145), A('O2', 'OH', 205, 215, 2), A('C3', 'CH₂', 280, 145), A('O3', 'OH', 350, 145, 2), A('Hw', 'H', 60, 95), A('Ow', 'OH', 60, 40, 2)],
    [('O1', 'C1'), ('C1', 'C2', 2), ('C2', 'O2'), ('C2', 'C3'), ('C3', 'O3'), ('Hw', 'Ow')],
    [('lp:O1', 'Hw'), ('b:Hw-Ow', 'Ow')],
    'The product is an enediol: a C=C with an OH on each carbon.'),
  step('Step 3 of 4: hydroxide removes the proton from the other OH, the one on C2.',
    [A('O1', 'HO', 60, 120, 2), A('C1', 'CH', 130, 145), A('C2', 'C', 205, 105), A('O2', 'O', 205, 175, 2), A('H2', 'H', 265, 185), A('C3', 'CH₂', 280, 105), A('O3', 'OH', 350, 105, 2), A('Ob', 'OH', 365, 185, 3, '-')],
    [('O1', 'C1'), ('C1', 'C2', 2), ('C2', 'O2'), ('O2', 'H2'), ('C2', 'C3'), ('C3', 'O3')],
    [('lp:Ob', 'H2'), ('b:O2-H2', 'O2')],
    'Either OH of the enediol can lose its proton. Losing the first one again leads back to the aldose. Losing this one leads to the ketose.'),
  step('Step 4 of 4: the C2 oxygen forms C=O, and C1 takes a proton from water.',
    [A('O1', 'HO', 60, 190, 2), A('C1', 'CH', 130, 165), A('C2', 'C', 205, 145), A('O2', 'O', 205, 215, 3, '-'), A('C3', 'CH₂', 280, 145), A('O3', 'OH', 350, 145, 2), A('Hw', 'H', 130, 95), A('Ow', 'OH', 130, 40, 2)],
    [('O1', 'C1'), ('C1', 'C2', 2), ('C2', 'O2'), ('C2', 'C3'), ('C3', 'O3'), ('Hw', 'Ow')],
    [('lp:O2', 'b:O2-C2'), ('b:C1-C2', 'Hw'), ('b:Hw-Ow', 'Ow')],
    'The C=O is now at C2. Hydroxide comes back, so the base is a catalyst. Every step is reversible.'),
  step('Product: dihydroxyacetone, a ketose.',
    [A('O1', 'HO', 60, 120, 2), A('C1', 'CH₂', 130, 105), A('C2', 'C', 205, 105), A('O2', 'O', 205, 175, 2), A('C3', 'CH₂', 280, 105), A('O3', 'OH', 350, 105, 2)],
    [('O1', 'C1'), ('C1', 'C2'), ('C2', 'O2', 2), ('C2', 'C3'), ('C3', 'O3')])
], 'The C=O moves from C1 to C2 through an enediol. This is why ketoses such as fructose give a positive Tollens test.')

# Sanity checks: every arrow names atoms and bonds that exist in its step.
for mm in M:
    for s in mm['steps']:
        ids = {a['id'] for a in s['atoms']}
        bk = {tuple(sorted(b[:2])) for b in s['bonds']}
        for ar in s['arrows'] + [x for alt in s.get('alts', []) for x in alt]:
            for e in ar:
                if e.startswith('lp:'):
                    a = next(a for a in s['atoms'] if a['id'] == e[3:])
                    assert a.get('lp'), (mm['id'], e)
                elif e.startswith('b:'):
                    assert tuple(sorted(e[2:].split('-'))) in bk, (mm['id'], e)
                else:
                    assert e in ids, (mm['id'], e)

json.dump(M, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(M), 'mechanisms,', sum(len(m['steps']) for m in M), 'steps')
