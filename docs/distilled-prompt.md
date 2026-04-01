## Distilled prompt (single prompt)

Build a small reconciliation program for a payments platform vs bank settlements.

Requirements:
- Generate your own test data (no files provided) for one month.
- The platform records transactions instantly when customer pays; bank batches/settles 1–2 days later; by month end every transaction should have a matching settlement.
- Explicitly plant these gap types: (1) transaction that settled the following month, (2) rounding difference that only shows when summed, (3) duplicate entry in one dataset, (4) refund with no matching original transaction.
- State assumptions.
- Implement reconciliation logic that finds and reports the gaps.
- Add tests that prove each gap type is detected.
- Produce a working output report file.

Use any language/tools; keep it runnable with a couple commands.

