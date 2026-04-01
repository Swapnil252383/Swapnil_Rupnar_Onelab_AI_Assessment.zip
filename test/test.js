const assert = require('assert');

const transactions = require('../data/transactions.json');
const settlements = require('../data/settlements.json');
const { reconcile } = require('../src/reconcile');

const report = reconcile(transactions, settlements);

// 1) Transaction settled following month
assert(report.settledNextMonth.length >= 1, 'Expected at least one transaction to be flagged as settledNextMonth');
assert(
  report.settledNextMonth.some(x => x.transactionMonth !== x.settlementMonth),
  'Expected settledNextMonth entries to have different month keys'
);

// 2) Duplicate entry in one dataset (bank duplicates)
assert(report.duplicates.inBank.length >= 1, 'Expected at least one duplicate entry in bank dataset');
assert(
  report.duplicates.inBank.some(d => d.count >= 2),
  'Expected duplicate bank entries to report count >= 2'
);

// 3) Rounding difference that only shows when summed (sub-cent accumulation)
assert(report.roundingResiduals.length >= 1, 'Expected an aggregate rounding residual to be detected');
assert(
  Math.abs(report.roundingResiduals[0].totalDelta) >= 0.01,
  'Expected total rounding residual to be >= 0.01 in magnitude'
);
assert(
  report.roundingResiduals[0].contributingCount >= 2,
  'Expected rounding residual to be driven by multiple contributing rows'
);

// 4) Refund with no matching original transaction (R1 references missing original)
assert(report.orphanRefunds.some(t => t.id === 'R1'), 'Expected orphan refund R1 to be detected');
assert(report.missingInBank.some(t => t.id === 'R1'), 'Expected R1 to be missing in bank settlements');

console.log('✅ All reconciliation tests passed');