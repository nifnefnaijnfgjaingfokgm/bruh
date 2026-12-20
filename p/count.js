// Expose solutions on paper and restore the reader's choices afterwards.
let openedForPrint = [];
addEventListener('beforeprint', () => {
  for (const e of document.querySelectorAll('details:not([open])')) {
    openedForPrint.push(e);
    e.open = true;
  }
});
addEventListener('afterprint', () => {
  for (const e of openedForPrint) e.open = false;
  openedForPrint = [];
});
// Match the app's local preference. Static pages all use the same category.
import('../js/visits.js').then(m => m.countVisit('#/learn')).catch(() => {});
