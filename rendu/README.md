# Final Submission Folder (Rendu)

Place the final group Word report (`.docx`) and exported PDF report here before creating the final submission ZIP.

## Required Report Sections (Course Guide Page 30)

1. Project plan (quote P1 planning prompt, strategy used, final scope, responsibilities, and changes made to the AI draft)
2. User stories (main journey and recovery story with Given / When / Then acceptance checks)
3. Workflows (feature workflow diagram + MilestoneEscrow contract state diagram)
4. Implementation (stack, exact versions, deployed contract address, deployment transaction hash)
5. Prompts and security (2 to 3 key prompts P1, P2, P3/P4 with exact text, class strategy, verified output, and effect + AI security review from `docs/security-review.md`)
6. Product verification (expected vs observed table for normal, boundary, recovery, invalid, and unavailable cases + correction and retest record + clean screenshots from `docs/screenshots/live/` and `docs/screenshots/backend/`)

## Final ZIP Packaging Checklist (Course Guide Page 31)

- Archive name: `<GroupName>.zip` containing one root folder `<GroupName>/`
- Inside `<GroupName>/`:
  - `<GroupName>_Report.docx` (or `<GroupName>_Report.pdf`)
  - `code.zip` containing the runnable project (`contracts/`, `src/`, `tests/`, `docs/`, `README.md`, `HOW_TO_USE.md`, `.env.example`, `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`)
- Must be excluded from `code.zip`:
  - `.env`, `.env.local`
  - `data/` and any `*.db` / `*.sqlite` files
  - `node_modules/`, `.next/`, `.git/`
  - `docs/*.pdf` (course slides)
  - Any screenshot containing Anvil private keys
