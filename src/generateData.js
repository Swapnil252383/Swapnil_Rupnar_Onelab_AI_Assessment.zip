const fs = require('fs');
const path = require('path');

function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function choice(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function toISODateUTC(y, m, d) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toISOString().slice(0, 10);
}

function round(amount, decimals) {
  const p = Math.pow(10, decimals);
  return Math.round((amount + Number.EPSILON) * p) / p;
}

function writeJson(relPath, obj) {
  const abs = path.join(__dirname, '..', relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(obj, null, 2));
}

/**
 * Generates platform transactions and bank settlements for a single month,
 * and explicitly plants these gap types:
 * - a transaction that settled the following month
 * - a rounding difference that only shows when summed (sub-cent deltas)
 * - a duplicate entry in one dataset (bank duplicate)
 * - a refund with no matching original transaction (orphan refund)
 */
function generate({ seed = 42, month = 3, year = 2026 } = {}) {
  const rng = mulberry32(seed);
  const currency = 'USD';
  const daysInMonth = 31; // for the assessment we hardcode March

  /** @type {Array<any>} */
  const transactions = [];
  /** @type {Array<any>} */
  const settlements = [];

  let nextId = 1;
  function txId() {
    return `T${nextId++}`;
  }

  // Base "normal" payments
  for (let i = 0; i < 12; i++) {
    const id = txId();
    const day = 1 + Math.floor(rng() * (daysInMonth - 2));
    const platformDate = toISODateUTC(year, month, day);
    const amount = round(5 + rng() * 200, 2);

    transactions.push({ id, type: 'payment', amount, currency, platform_event_date: platformDate });

    // Bank settles 1-2 days later
    const settleLag = choice(rng, [1, 2]);
    const bankDay = Math.min(day + settleLag, daysInMonth);
    const bankDate = toISODateUTC(year, month, bankDay);
    settlements.push({ id, amount, currency, bank_post_date: bankDate, batch_id: `B${bankDate}` });
  }

  // Gap 1: settles next month (customer paid on last day, posts next day)
  const lateId = txId();
  transactions.push({
    id: lateId,
    type: 'payment',
    amount: 200.0,
    currency,
    platform_event_date: toISODateUTC(year, month, daysInMonth)
  });
  settlements.push({
    id: lateId,
    amount: 200.0,
    currency,
    bank_post_date: toISODateUTC(year, month + 1, 1),
    batch_id: `B${toISODateUTC(year, month + 1, 1)}`
  });

  // Gap 2: rounding only when summed (three tx differ by 0.005 each)
  const roundingIds = [];
  for (let i = 0; i < 3; i++) {
    const id = txId();
    roundingIds.push(id);
    const platformDate = toISODateUTC(year, month, daysInMonth);
    transactions.push({ id, type: 'payment', amount: 10.005, currency, platform_event_date: platformDate });
    settlements.push({
      id,
      amount: 10.0,
      currency,
      bank_post_date: toISODateUTC(year, month, daysInMonth),
      batch_id: `B${toISODateUTC(year, month, daysInMonth)}`
    });
  }

  // Gap 3: duplicate entry in bank dataset (duplicate one settlement row)
  settlements.push({ ...settlements.find(s => s.id === roundingIds[0]) });

  // Gap 4: orphan refund (references missing original transaction)
  transactions.push({
    id: 'R1',
    type: 'refund',
    amount: -50.0,
    currency,
    platform_event_date: toISODateUTC(year, month, daysInMonth),
    original_transaction_id: 'T_DOES_NOT_EXIST'
  });

  return { transactions, settlements, meta: { seed, year, month } };
}

if (require.main === module) {
  const { transactions, settlements } = generate({ seed: 42, year: 2026, month: 3 });
  writeJson('data/transactions.json', transactions);
  writeJson('data/settlements.json', settlements);
  console.log('✅ Generated data into data/transactions.json and data/settlements.json');
}

module.exports = { generate };

