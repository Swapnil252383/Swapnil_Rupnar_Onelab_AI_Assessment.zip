## Onelab Ventures — AI Native Engineer Role Test Submission

### Candidate details

- **Full Name**: <YOUR NAME>
- **Email Address**: <YOUR EMAIL>
- **College Name**: <YOUR COLLEGE>
- **Resume**: Attached as `resume.pdf` (or `resume.docx`)

### Project links (no Google Drive)

- **Code repository link**: <GITHUB/GITLAB/ZIP LINK>
- **Demo video link**: <YOUTUBE/LOOM/STREAMABLE/etc.>
- **Deployed link (if any)**: <VERCEL/NETLIFY/RENDER/etc.>

### Problem summary

A payments platform’s recorded transactions for a month should reconcile to the bank’s settlements (posted 1–2 days later). This project generates synthetic data with known planted gaps and produces a reconciliation report highlighting where and why totals diverge.

### How to run

```bash
npm run generate
npm run reconcile
npm test
```

- **Input**: `data/transactions.json`, `data/settlements.json`
- **Output**: `output/report.json`

### What the reconciler detects (report sections)

- **`settledNextMonth`**: platform event month differs from bank posting month
- **`roundingResiduals`**: sub-cent deltas that accumulate to \(\ge\) 1 cent when summed
- **`duplicates.inBank` / `duplicates.inPlatform`**: duplicate IDs within a dataset
- **`orphanRefunds`**: refunds whose `original_transaction_id` is missing in platform data
- **`missingInBank` / `missingInPlatform`**: unmatched records by `id`
- **`amountMismatch`**: per-transaction mismatch at cent precision
- **`timingDifference`**: bank posts more than 1 day after platform event

### Test cases (what was written to verify it works)

The tests in `test/test.js` assert that the generated dataset produces:

- at least one **next-month settlement**
- at least one **bank duplicate**
- at least one **aggregate rounding residual**
- an **orphan refund** (`R1`) that is also **missing in bank**

### Working output

After running `npm run reconcile`, the reconciliation output is written to `output/report.json`.

### What it would get wrong in production (3 sentences)

It assumes `id` is a stable cross-system join key; real payment flows often require mapping between platform IDs, processor IDs, and bank reference fields. It treats bank settlements as one row per transaction, but real settlement files are frequently netted (fees, chargebacks, reversals) and require many-to-many matching. It also assumes one currency and ignores FX/valuation rules, which can make “amount mismatches” legitimate unless reconciled at the correct ledger currency and valuation date.

