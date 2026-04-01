## Execution thread (including wrong turns)

This repo was built in Cursor.

### Initial state found in workspace

- `src/reconcile.js` existed and produced a basic `output/report.json`.
- Data existed as JSON in `data/transactions.json` and `data/settlements.json`.
- `test/test.js` existed but only had a placeholder `assert(true)`.

### Changes made

- Expanded the data schema to include:
  - `type` (`payment` / `refund`)
  - `platform_event_date` on transactions
  - `bank_post_date` and `batch_id` on settlements
  - `original_transaction_id` on refunds
- Updated `src/reconcile.js` to:
  - Export `reconcile()` for tests
  - Detect duplicates in bank and platform datasets
  - Detect settlements that post in a different month (`settledNextMonth`)
  - Detect orphan refunds (`orphanRefunds`)
  - Detect sub-cent rounding deltas that only become material when summed (`roundingResiduals`)
- Replaced the placeholder test with real assertions that validate all four planted gap types.
- Added a deterministic generator `src/generateData.js` that plants the four gap types and writes `data/*.json`.
- Added `package.json` scripts and a `README.md`.

### Wrong turns / corrections (kept honest)

- The initial code compared raw amounts and would miss a “rounding only when summed” issue because it used a per-transaction \(0.01\) tolerance; this was corrected by accumulating sub-cent deltas across matched rows and flagging if the total exceeds \(0.01\).
- The initial “refund with no matching original” only showed up as “missing in bank”; this was corrected by adding explicit refund linkage (`original_transaction_id`) and reporting orphan refunds separately.

