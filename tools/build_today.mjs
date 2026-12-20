// Build with the same roster used in the release checks.
import {writeFile} from 'node:fs/promises';
import {keyFixture} from '../tests/key-fixture.js';
import {makeSummary} from '../js/today.js';

const summary=makeSummary(await keyFixture());
await writeFile(new URL('../data/today.json',import.meta.url),JSON.stringify(summary)+'\n');
console.log('Today index',summary.revision, Object.values(summary.data.topics).flat().length,'course cards');
