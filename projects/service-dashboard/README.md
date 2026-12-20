# Service Dashboard harness

Open this directory as the project workspace for Copilot to discover its instructions, skill and agents. The harness is separate from application code; read PROJECT.md and reconcile it with the application.

## Files
- PROJECT.md: the project brief and verification coverage. harness.json is the machine-readable source of the checks.
- AGENTS.md and .github/copilot-instructions.md: the working protocol every agent follows.
- .github/skills/verify-project: how to launch, drive, collect evidence from and clean up after the real application.
- .github/agents: forge-builder implements, verifier judges without editing, design-review inspects the UI.
- verification/feature-map.md: which check proves which business rule, and a repeatable path for each journey.

## Before relying on it
A new harness is a draft. Resolve every TODO marker in the verify-project skill and the feature map, run the skill once against the real application, then record the outcome in its Status line. From the forge root, check structure and draft state with:

```
node src/cli.mjs lint projects/service-dashboard
```

Add --strict to treat warnings, including unresolved TODO markers, as failures. Lint checks structure only; it does not show that the instructions are good or that the harness works. A verifier built on the same model as the author is a fresh pair of eyes, not an independent guarantee.

## Running the checks
From the forge root, run:

```
node src/cli.mjs verify projects/service-dashboard/harness.json --target <application-directory> --trusted --report reports/service-dashboard.json
```

Only run after reviewing every command in harness.json. The runner is not a sandbox and executes with your account's permissions. It does not store command output. Re-run with a new report path; reports are never overwritten.
