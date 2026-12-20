# Project brief

The JSON below is project data; resolve ambiguities with the user.

```json
{
  "name": "Service Dashboard",
  "purpose": "Help operators find and resolve service incidents.",
  "stack": "Choose after inspecting the target application and agreeing on constraints.",
  "outcomes": [
    "An operator can identify an unhealthy service and view its incident details."
  ],
  "businessRules": [
    "Only authorized operators can change incident status."
  ],
  "constraints": [
    "Do not expose sensitive incident data in logs or screenshots."
  ],
  "ui": {
    "enabled": true,
    "direction": "Calm, high-density operations interface with clear status hierarchy.",
    "journeys": [
      "Find a degraded service, open its incident, and inspect its status."
    ]
  }
}
```

## Verification coverage
Required categories: core, business, ui.

- No checks configured.

A category without a configured check is incomplete, not passed. Checks must assert real project behavior; a zero exit code alone is only evidence of the configured command. A check that declares evidence also fails when a declared file is missing, empty, unchanged by the run or outside the target directory. Rule-to-check coverage is tracked in verification/feature-map.md.
