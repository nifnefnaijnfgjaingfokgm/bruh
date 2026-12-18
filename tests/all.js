// Every test file. They don't touch saved progress: the log tests use a key of their own.
await import('./store.test.js');
await import('./log.test.js');
await import('./insights.test.js');
await import('./data.test.js');
await import('./ids.test.js');
await import('./spec.test.js');
await import('./structure.test.js');
await import('./spatial.test.js');
await import('./why.test.js');
await import('./paths.test.js');
await import('./mix.test.js');
await import('./planner.test.js');
await import('./planning.test.js');
await import('./learning.test.js');
await import('./backup.test.js');
await import('./exam.test.js');
await import('./teaching.test.js');
export { run } from './t.js';
