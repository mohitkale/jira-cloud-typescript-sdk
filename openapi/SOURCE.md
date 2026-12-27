# OpenAPI Source of Truth

This directory pins the exact specification used to generate this SDK.

- Source URL: https://developer.atlassian.com/cloud/jira/platform/swagger-v3.v3.json
- Local file: `openapi/jira-cloud-v3.json`
- Fetched at (UTC): 2026-12-27T12:50:26.124Z
- Upstream `info.version`: 1001.0.0-SNAPSHOT-b645a4b125af27868e93be51f0205cb9f3c1026d
- SHA-256 of downloaded document: `79fbaba4331dd35327b3487699d0b653daab3a4169f5aa70d1e7bb2ba8602aa2`
- Paths: 435
- Operations: 632

## Reproduce

From a clean clone, no manual lookup is needed:

```sh
npm install
npm run generate
```

`openapi-ts.config.ts` reads `./openapi/jira-cloud-v3.json` (the pinned file).
Run `npm run download-spec` to refresh the pin; this rewrites both the JSON
and this file. Regeneration output goes to `src/generated/` and must never be
hand-edited (see AGENTS.md).
