const fs = require('fs');

function roundToCents(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function daysBetween(a, b) {
  const msPerDay = 1000 * 60 * 60 * 24;
  return (b.getTime() - a.getTime()) / msPerDay;
}

function monthKey(dateObj) {
  return `${dateObj.getUTCFullYear()}-${String(dateObj.getUTCMonth() + 1).padStart(2, '0')}`;
}

function reconcile(transactions, settlements) {
  const report = {
    missingInBank: [],
    missingInPlatform: [],
    amountMismatch: [],
    duplicates: {
      inBank: [],
      inPlatform: []
    },
    timingDifference: [],
    settledNextMonth: [],
    orphanRefunds: [],
    roundingResiduals: []
  };

  // Index transactions; detect platform duplicates by id
  const txById = new Map();
  for (const t of transactions) {
    if (txById.has(t.id)) {
      report.duplicates.inPlatform.push(t);
    } else {
      txById.set(t.id, t);
    }
  }

  // Index settlements; keep all per id (bank duplicates show up as >1)
  const settlementsById = new Map();
  for (const s of settlements) {
    const arr = settlementsById.get(s.id) ?? [];
    arr.push(s);
    settlementsById.set(s.id, arr);
  }
  for (const [id, arr] of settlementsById.entries()) {
    if (arr.length > 1) report.duplicates.inBank.push({ id, count: arr.length, rows: arr });
  }

  // Orphan refund detection (refund references missing original transaction)
  for (const t of transactions) {
    if (t.type === 'refund') {
      const original = txById.get(t.original_transaction_id);
      if (!original) report.orphanRefunds.push(t);
    }
  }

  // Pair-level reconciliation
  const roundingCandidates = [];
  for (const t of transactions) {
    const sArr = settlementsById.get(t.id) ?? [];

    if (sArr.length === 0) {
      report.missingInBank.push(t);
      continue;
    }

    // Pick a canonical settlement to compare (first); duplicates are already tracked
    const s = sArr[0];

    // Amount mismatch: compare at cents precision (what typically hits the ledger)
    const tCents = roundToCents(t.amount);
    const sCents = roundToCents(s.amount);
    if (Math.abs(tCents - sCents) >= 0.01) {
      report.amountMismatch.push({ transaction: t, settlement: s, transaction_cents: tCents, settlement_cents: sCents });
    } else {
      // Track sub-cent deltas that can accumulate to a material total residual
      const rawDelta = t.amount - s.amount;
      if (Math.abs(rawDelta) > 0 && Math.abs(rawDelta) < 0.01) {
        roundingCandidates.push({ id: t.id, delta: rawDelta, transaction: t, settlement: s });
      }
    }

    // Timing / next-month settlement
    const tDate = new Date(t.platform_event_date);
    const sDate = new Date(s.bank_post_date);
    const diffDays = daysBetween(tDate, sDate);
    if (diffDays > 1) {
      report.timingDifference.push({ transaction: t, settlement: s, diffDays });
    }
    if (monthKey(tDate) !== monthKey(sDate)) {
      report.settledNextMonth.push({ transaction: t, settlement: s, transactionMonth: monthKey(tDate), settlementMonth: monthKey(sDate) });
    }
  }

  // Missing in platform (bank has settlement for unknown tx id)
  for (const [id, arr] of settlementsById.entries()) {
    if (!txById.has(id)) {
      for (const s of arr) report.missingInPlatform.push(s);
    }
  }

  // Aggregate rounding residuals (only shows when summed)
  if (roundingCandidates.length > 0) {
    const totalDelta = roundingCandidates.reduce((sum, x) => sum + x.delta, 0);
    if (Math.abs(totalDelta) >= 0.01) {
      report.roundingResiduals.push({
        kind: 'sub-cent rounding accumulation',
        totalDelta,
        totalDelta_cents: roundToCents(totalDelta),
        contributingCount: roundingCandidates.length,
        contributingIds: roundingCandidates.map(x => x.id),
        samples: roundingCandidates.slice(0, 5)
      });
    }
  }

  return report;
}

module.exports = { reconcile };

if (require.main === module) {
  const transactions = require('../data/transactions.json');
  const settlements = require('../data/settlements.json');

  const result = reconcile(transactions, settlements);

  fs.writeFileSync('./output/report.json', JSON.stringify(result, null, 2));

  console.log('✅ Reconciliation Completed!');
  console.log(result);
}