# Run Hygiene in CI

Build once with Node 22+ and pnpm 10.34.10. These Bash steps run from the engine checkout. Supply absolute paths to prepared trusted base and head checkouts in `BASE_DIR` and `HEAD_DIR`. Use the same engine build, language configuration, dependencies and scope in both jobs. Fetch full history for structure scans. The example selects `src`. Change it on both sides for a different project layout.

```bash
set -eu
pnpm install --frozen-lockfile
pnpm build
CI_ENTRY="$PWD/apps/ci/dist/index.js"
POLICY="$PWD/examples/hygiene-ci.json"
OUT="$(mktemp -d)"
node "$CI_ENTRY" audit --cwd "$BASE_DIR" --paths src > "$OUT/base.json"
node "$CI_ENTRY" audit --cwd "$HEAD_DIR" --paths src > "$OUT/head.json"
node "$CI_ENTRY" quality-gate --base "$OUT/base.json" --head "$OUT/head.json" \
  --policy "$POLICY" > "$OUT/gate.json"
```

Store both audit files and gate output even on failure. A gate rejection exits 1. A malformed or incomparable input exits 2. Both must fail the job. For optional model recommendations, run `audit --review --policy "$POLICY"` with the same checkout and scope in an environment provisioned for acpx. Keep model output separate from approval.

## Separately authorized repair job

Use a protected job with a trusted copy of [the policy](hygiene-ci.json), the same head checkout and the saved head report. The supplied commands suit a pnpm project with build, typecheck and test scripts. Adjust them to the target. The worktree starts at HEAD without ignored dependencies. Use `setupCmd` to prepare it. The default example accepts captured edits only. To request model changes, explicitly enable `autoRefactor.allowModel` and provision acpx in the worktree environment.

Supply approved IDs as a comma-separated value and the exact approved project-relative files as arguments. This example assumes one file. Use a fresh output directory per job.

```bash
set -eu
node "$CI_ENTRY" auto-refactor --cwd "$HEAD_DIR" --policy "$POLICY" \
  --report "$OUT/head.json" --ids "${APPROVED_IDS:?}" --scope "${APPROVED_FILE:?}" \
  > "$OUT/result.json"
node -e 'const r = require(process.argv[1])
if (r.status !== "PASS" || !r.diffPatch) process.exit(1)
require("node:fs").writeFileSync(process.argv[2], r.diffPatch, {flag:"wx"})' \
  "$OUT/result.json" "$OUT/change.patch"
git -C "$HEAD_DIR" apply --check "$OUT/change.patch"
```

Archive the patch for review only after success. On rejection or error, keep the logs, discard the repair artifact and investigate. A change in source versions requires fresh evidence and renewed approval. Reports, commands and patches can contain project data. Restrict access to job artifacts.
