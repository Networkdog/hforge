---
name: verify-project
description: Verify project changes with core and business checks, including UI journeys and visual evidence. Use before claiming project work is complete.
---

Status: draft — never run against the real application.

This skill is a draft until it has been run once, from Launch to Cleanup, against the real application. Replace each TODO marker with facts you confirmed, run it, then replace the Status line with `Status: verified <date> against <revision> — <what was run>`. List any step you could not run as unverified; do not leave it out.

## Launch
TODO(forge): the exact command that starts the application, where it listens, and how to tell it is ready. If it is already running, say how to confirm that.

## Doctor
TODO(forge): the preconditions to confirm before driving the application (tool versions, environment, test data, free ports). Stop at the first unmet precondition and report it instead of guessing around it.

## Drive
Read PROJECT.md and verification/feature-map.md. Exercise each business rule and journey in scope on the real application, on the surface where users meet it, then run the trusted commands in harness.json. Run only trusted commands.

Drive the real UI at desktop and mobile sizes with mouse and keyboard, and capture a screenshot of each journey state. Compare against baselines without modifying them.

## Evidence
Keep proof that can be inspected later: the command, its exit code and the artifacts it wrote. Declare each artifact under checks[].evidence in harness.json; the runner fails a check whose artifact is missing, empty, unchanged by the run or outside the target directory. Let the check create or overwrite its artifact, and never delete evidence during verification.

## Cleanup
TODO(forge): how to stop the application and remove the processes, ports, data and files the run created. Run it even when an earlier step failed, then confirm nothing was left behind.

## Verdict
Report PASS only if every in-scope requirement was exercised and held, PASS+NOTES if it held with recorded caveats, and FAIL otherwise, including when a required step could not run. Name the exact change inspected, the commands run and their results, the artifacts examined, the requirements that have no check, and what could not be verified. Command success is not a quality guarantee. Do not silently skip a failed or unavailable check.
