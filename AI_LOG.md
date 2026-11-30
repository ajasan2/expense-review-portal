# AI Development Log

## Tools Used, For What, and Why

- **Gemini**: Used to help configure local Google Cloud CLI authentication, outline an ideal Next.js/TypeScript project structure aligned with clean architectural boundaries, evaluate policy architecture tradeoffs (deterministic rules first + AI vs. all-AI evaluation, burst AI review rate limits during seeding, and multi-turn/auditor threshold workflows) and auth tradeoffs (app-level demo/session flow vs. industry-standard identity providers), refine leadership approval routing, and troubleshoot CI workflow failures.
- **AI Coding / Chat Assistance (in-editor & conversation)**: Used to explore tradeoffs between Node's built-in test runner and Vitest, draft the initial SQL schema/migration/seed structure, implement explicit tiered approval state across the reporting ladder, switch database initialization to lazy setup on first query, set up GitHub Actions CI, iterate on policy rule edge cases and UI workflows, and review persistence and layout details.

## Concrete Examples Where AI Output Was Wrong, Incomplete, or Insecure

1. **Cookie / Auth Implementation Assuming Vercel Deployment**:
   - **What it produced**: An initial cookie/session setup tailored around Vercel deployment assumptions.
   - **How I caught it**: I target **Google Cloud** for deployment rather than Vercel, so relying on platform-specific assumptions risked mismatching my deployment environment.
   - **What I changed**: Reminded the model of the Google Cloud deployment target and kept session handling aligned with standard Next.js server/cookie behavior and explicit environment configuration.

2. **Project Structure Drift & Unnecessary Deep Navigations**:
   - **What it produced**: Suggestions that drifted from the established folder layout or introduced extra nested navigation steps.
   - **How I caught it**: Comparing proposed changes against the repository tree showed unnecessary complexity and inconsistent structure.
   - **What I changed**: Realigned implementations around the existing `src/app`, `src/lib`, `db/`, and `tests/` structure and kept user flows direct (`/expenses`, `/expenses/[id]`, and `/manager`).

3. **Workflow & UI Discrepancies Caught During End-to-End Testing**:
   - **What it produced**: Initial UI and form flows where (a) `submitted_date` was exposed as an editable date input in the submission form, (b) approvers could still see the `"Run / Re-run Policy Review"` button on their own expenses, and (c) manager approval comments were saved on decisions but not surfaced clearly on the expense detail view when switching back to the employee view.
   - **How I caught it**: Walking through employee and manager workflows manually in the browser and checking database rows exposed each gap directly.
   - **What I changed**: Removed `submitted_date` from the form UI and automated it server-side, restricted the review trigger on `/expenses/[id]` to authorized approvers on non-owned expenses (`!isOwnExpense`), and surfaced `decision_comment` and `decided_date` in the expense detail view while normalizing empty/whitespace comments on the server.

4. **Leadership Self-Submission Routing, Awaiting Labels & Hardcoded Role Strings**:
   - **What it produced**: Initial approval routing and UI labels that showed `Pending (Manager)` or `Awaiting: Direct Manager` for manager, director, and executive/CEO self-submissions, displayed `"Unassigned"` when no approver had acted yet, and hardcoded specific role ladders (`direct manager, director (VP), and CFO`) in threshold/split-billing messages regardless of the submitter's role.
   - **How I caught it**: Testing manager, director, and executive/CEO expense views in the UI and checking Policy Section 3.3 revealed that leadership claims were not reflecting the next higher approver tier and that threshold messages assumed a uniform reporting chain.
   - **What I changed**: Updated approval routing and status/awaiting labels so managers route to directors, directors route to executives, and executive/CEO expenses route to the CFO without database-specific hacks; left `Last Approver` blank when unassigned; and generalized multi-tier threshold wording to reference multi-tier/corporate-ladder approval instead of hardcoding a fixed role list.

5. **Build-Time Database Env Coupling & Burst AI Reviews During Seeding**:
   - **What it produced**: Database initialization that depended on environment variables during Docker image build, alongside pending expense reviews triggering a burst of AI review requests in a short window during seeding and failing AI review.
   - **How I caught it**: Container builds and database seeding exposed build-time env coupling and rate-limit/burst failures on pending reviews.
   - **What I changed**: Switched database setup to initialize lazily on first query rather than requiring env vars at Docker build time, and noted rate-limit/fallback handling and future improvements (separate manager/director comment tracking, AI-assisted director escalation vs. state machine tradeoffs, and multi-turn threshold extraction + auditor verification before deterministic checks).

## Prompt I Am Most Proud Of

- **Prompt**: *"Give me a recommended folder structure for this Next.js + TypeScript expense review portal so business logic, policy rules, database queries, and auth are cleanly separated, and walk through the tradeoffs of evaluating policy with deterministic rules first + AI vs. letting the AI evaluate everything, as well as app-level session auth vs. an auth provider."*
- **Why it worked**: Instead of asking for generic code generation, framing the architectural boundaries and tradeoffs upfront forced concrete comparisons around determinism, cost/rate-limit resilience, auditability, and maintainability, leading to a cleaner hybrid design (`rules.ts` + `review-expense.ts` with explicit fallback/error states).

## What I Deliberately Wrote, Reviewed, or Designed Myself

- **Drawing Clear Boundaries on Where to Use vs. Not Use AI**: I intentionally kept critical business logic—exact financial caps, submission deadlines, split-billing checks, role-based access control, and approval state transitions (`rules.ts`, `approvals.ts`, `permissions.ts`)—deterministic and server-enforced rather than delegating compliance thresholds or workflow state to an LLM. I used AI selectively where it adds practical value (scaffolding, tradeoff exploration, and contextual review summaries on top of deterministic guardrails) while preserving an explicit deterministic fallback when the model fails or is rate-limited.
- **Understanding the Database Schema Line by Line & Testing Idempotency**: After generating the initial SQL schema and seeding setup, I went through each line to understand how tables, constraints, and seed scripts worked, then tested seeding idempotency and database load consistency directly.
- **Implementing Tiered Approval State Across the Reporting Ladder**: Manually implemented explicit state handling for expenses across approval tiers in the reporting hierarchy rather than leaving stage transitions implicit.
- **Evaluating LLM Alternatives & Model Suitability**: When the Gemini API was no longer free for my workflow, I researched alternatives and evaluated model tradeoffs and suitability for structured JSON expense policy review rather than accepting a default blindly.
- **Manual End-to-End & Persistence Verification**: I manually exercised employee submission, data isolation, manager queue review/decisions, cross-role visibility, leadership routing/labels, and database persistence across requests alongside automated Vitest unit tests and CI checks.