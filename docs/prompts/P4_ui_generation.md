# Prompt P4 - Frontend Visual UI Generation (Role 4 - Aurelien Juvin)

## Prompt and Project Task

- Model / Tool used: Claude Opus 5.5 (Claude app, agent mode with access to the cloned repository).
- Task: Build the Role 4 frontend (Tasks 4.1, 4.2 and 4.3 in `docs/TASKS.md`): the escrow progress card, the status banner, the receipt history table and the full page assembly connected to the API and to `WalletControls.tsx`.
- Context given to the assistant: the course guide PDF (Subject 5, pages 27 to 29), the repository link, and through the repository `AGENTS.md`, `docs/TASKS.md` and `docs/SCENARIOS_AND_UI.md` (wireframe, Tailwind color guide and action visibility matrix).
- Exact prompt (French, translated below):

  > fais la partie de aurelien juvin de ce projet le liens du github est: https://github.com/louislefo/gen-ia-2-prompt_Milestone-Escrow

  Translation: "Do Aurelien Juvin's part of this project. The GitHub link is: https://github.com/louislefo/gen-ia-2-prompt_Milestone-Escrow"

- Revised prompt (v2), after reviewing the first version of the screens:

  > je veux un meilleur front qui respect les codes et avec un design elegant pour ce genre de front demande et creer une branche pour chaque mission egalement

  Translation: "I want a better frontend that respects the conventions, with an elegant design suited to this kind of interface, and create one branch per task as well."

- Third prompt (v3), after reviewing the v2 screens:

  > nan mais je veux vraiment un style pas IA digne d'un studio de production stp enleve tout sur le front qui fait penser a de l'IA

  Translation: "No, I really want a style that does not look AI-made, worthy of a production studio. Please remove everything on the frontend that makes it look like AI."

- What changed between v1 and v2: v1 gave no visual direction, so the first output was a correct but generic card layout (uppercase labels, the same box for every section, a plain stepper). v2 asked for the conventions of this kind of interface and for a deliberate design. The assistant then wrote a short design plan before coding: a cool neutral palette that keeps the state colors of `docs/SCENARIOS_AND_UI.md`, one memorable element (a custody track showing who holds the 0.01 test ETH: client wallet, escrow contract or beneficiary wallet), sentence-case labels, monospace only for addresses and hashes, tabular figures for amounts and blocks. v2 also asked for one independent branch per task instead of stacked branches.

## Type or Strategy from Class

- Technique used: Task decomposition with structured context. The prompt itself is short, but it points the assistant to the repository files that already separate instruction (`AGENTS.md` rules), context (`docs/SCENARIOS_AND_UI.md`), task data (the `EscrowSnapshotResponse` and `TxHistoryEntry` types) and expected output (the wireframe and color table).
- The work was decomposed into the three tasks of `docs/TASKS.md`, each built and checked before the next one used it:
  1. Display components with no network logic (`EscrowStatusCard`, `StatusBanner`).
  2. History table fed only by the `TxHistoryEntry` type (`HistoryTable`).
  3. Page orchestration: initial read, refresh, 503 recovery, and after a receipt: reread at `receipt.blockNumber`, `POST /api/history`, reload history.
- Why it suited the task: each step has an output we can check on its own (a rendered card for a given state, a table for given rows) before chaining it into the page.

## Output and Verification

- Short output excerpt (`src/app/page.tsx`):

  ```ts
  const snapshot = await loadEscrow(receipt.blockNumber);
  await saveReceipt({ action, txHash: receipt.hash,
    blockNumber: receipt.blockNumber.toString(), status: receipt.status, ... });
  await loadHistory();
  ```

- How we checked it:
  - `npm run build` passes (type check against the API and SQLite types and against Baptiste's `WalletControlsProps`).
  - `npm test` passes.
  - The page was rendered against temporary fixture API responses (not committed) for `Created`, `Funded`, `Released` and an HTTP 503 response, then Retry. Screenshots: `docs/screenshots/ui-fixture-*.png`. Each screen was compared with the wireframe and color table in `docs/SCENARIOS_AND_UI.md`.
  - The live Anvil run (Fund then Release) was done after Tasks 2.1 and 2.2 were merged. See "Live verification and retest" below.

## Effect on the Application

- What we kept: the three components, the 3-step progress and badge colors from the specification, and the reread at the receipt block before saving the receipt.
- What the v3 revision changed: v2 still used the patterns most generated interfaces share (the same rounded card for every section, pill badges, glow shadows, icons in circles, an explanatory "Who can do what" panel). v3 removed all of them. The page now reads like a financial statement: a self-hosted grotesk typeface (Schibsted Grotesk, with IBM Plex Mono only for addresses and hashes, both SIL Open Font License), the escrow amount set very large as the single strong element, the three states as a segmented line with who holds the payment, a ruled list of parties, a quiet tinted panel for the wallet, and a receipts table with plain text and small colored dots. State colors keep the amber, blue and emerald families of the specification in darker shades.
- What the v2 revision added (superseded by v3 for the visual style): a headline that states where the money is for each state ("0.01 test ETH is locked in escrow"), the custody track, a "Who can do what" panel that explains the client-only rule enforced on-chain, and a mobile check (the holder labels under the track are hidden on narrow screens because they overflowed at 390 px).
- What we changed after reviewing the output:
  - Added a request counter in `loadEscrow` so that a slow older read can never overwrite a newer snapshot read at a receipt block.
  - On HTTP 503, the page clears the escrow snapshot so `WalletControls` cannot offer Fund or Release on an unverified state (Scenario E).
  - SQLite `CURRENT_TIMESTAMP` values are stored in UTC without a time zone, so the history table parses them as UTC before showing local time.
- What we rejected: adding a second Connect button in the page header. Baptiste's `WalletControls` owns the connection flow; the page only observes the selected account (without a prompt) to show the "You - Client" tag.

## Live verification and retest

- Live verification: after the API (Tasks 2.1 and 2.2) and the page were merged into `main`, the page was run against the deployed contract on local Anvil (Chain ID 31337) with MetaMask (Account 0 as client). The states `Created`, `Funded` and `Released`, the cancellation banners, the HTTP 503 banner and `Retry` were checked on the real page. Screenshots: `docs/screenshots/live/`.
- Failure observed: on a second machine, after Anvil was restarted, a Fund transaction stayed `Pending`. MetaMask reused the nonce it had cached from the previous run.
- Fix applied: clear the MetaMask activity data (or re-import Account 0) before signing again.
- Retest result: Fund was confirmed and the page moved to `Funded`.
