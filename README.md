# Jira Cloud TypeScript SDK

[![CI](https://github.com/mohitkale/jira-cloud-typescript-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/mohitkale/jira-cloud-typescript-sdk/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A fully typed TypeScript and Node.js client for the **Jira Cloud REST API v3**.
It covers all 632 operations in Atlassian's official OpenAPI specification, with
sign-in, pagination, error handling and retries built in.

- **Everything is typed.** Requests and responses use types generated from
  Atlassian's spec by [`@hey-api/openapi-ts`](https://heyapi.dev), so your
  editor knows every field.
- **Nothing is missing.** CI checks that every operation in the spec is exported.
- **Very little to trust.** The handwritten part is a few hundred lines:
  configuration, pagination and errors. There are no handwritten endpoints.
- **ESM and CommonJS**, with one runtime dependency (`axios`).

> **Not yet tested on a real Jira site.** Tests check the exact HTTP requests the
> SDK sends and how it handles responses, but nobody has run it against a live
> site yet. Try it on a test project first, and please
> [open an issue](https://github.com/mohitkale/jira-cloud-typescript-sdk/issues)
> if something doesn't match.

## Install

The package isn't on npm yet. Install it from GitHub:

```sh
npm install github:mohitkale/jira-cloud-typescript-sdk
```

npm downloads the source and builds it, which takes about half a minute. You then
import it as `jira-cloud-v3-sdk`. To stay on a fixed version, add a commit to the
end: `github:mohitkale/jira-cloud-typescript-sdk#<commit>`.

Requires Node 22 or later. CI tests Node 22, 24 and 26.

<details>
<summary>Install from a local copy instead</summary>

```sh
git clone https://github.com/mohitkale/jira-cloud-typescript-sdk.git
cd jira-cloud-typescript-sdk
npm ci
npm pack
```

Then, in your own project:

```sh
npm install /path/to/jira-cloud-typescript-sdk/jira-cloud-v3-sdk-0.1.0.tgz
```

</details>

## Quickstart

Create an [API token](https://id.atlassian.com/manage-profile/security/api-tokens),
then:

```ts
import { createJiraClient, getIssue, throwIfJiraError } from 'jira-cloud-v3-sdk';

const client = createJiraClient({
  baseUrl: 'https://acme.atlassian.net',
  auth: {
    type: 'basic',
    email: process.env.JIRA_EMAIL ?? '',
    apiToken: process.env.JIRA_API_TOKEN ?? '',
  },
});

const issue = await getIssue({ client, path: { issueIdOrKey: 'PROJ-1' } }).then(throwIfJiraError);
console.log(issue.key, issue.fields?.summary);
```

More in [`examples/`](examples): [get an issue](examples/get-issue.ts),
[create an issue](examples/create-issue.ts),
[search with JQL](examples/search-issues.ts) and
[read every comment](examples/paginate-comments.ts).

## Sign in

The base URL depends on the kind of credential:

| Credential | `auth.type` | `baseUrl` |
| --- | --- | --- |
| [API token](https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/) | `basic` | `https://your-site.atlassian.net` |
| API token with scopes | `basic` | `https://api.atlassian.com/ex/jira/{cloudId}` |
| [OAuth 2.0 (3LO)](https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/) access token | `bearer` | `https://api.atlassian.com/ex/jira/{cloudId}` |

```ts
createJiraClient({
  baseUrl: 'https://api.atlassian.com/ex/jira/11223344-a1b2-3b33-c444-def123456789',
  auth: { type: 'bearer', token: accessToken },
});
```

Personal access tokens belong to Jira Data Center, which this SDK doesn't cover.

Change credentials or point at another site without rebuilding the client:

```ts
import { updateJiraClient } from 'jira-cloud-v3-sdk';

updateJiraClient(client, { auth: { type: 'bearer', token: rotated } });
updateJiraClient(client, { baseUrl: 'https://other.atlassian.net' });
updateJiraClient(client, { auth: null }); // sign out
```

You can also pass `headers`, `timeout` (in milliseconds) and your own `axios`
instance to `createJiraClient()`.

## Call the API

Every operation is exported from the package root under Atlassian's own name. Each
one takes `{ client, path?, query?, body?, headers? }`:

```ts
import { createIssue } from 'jira-cloud-v3-sdk';

const created = await createIssue({
  client,
  body: { fields: { project: { key: 'PROJ' }, summary: 'Hello', issuetype: { name: 'Task' } } },
}).then(throwIfJiraError);
console.log(created.key);
```

To find a name, search
[Atlassian's API reference](https://developer.atlassian.com/cloud/jira/platform/rest/v3/intro/)
for the endpoint, then let your editor's autocomplete do the rest.

## Pagination

Some Jira endpoints page by offset and others by token. One helper covers each
kind, and you pass it the call to repeat. Use `paginateOffset` and `paginateToken`
instead of the `collect` versions to stream items one at a time.

**Search with JQL** (token pages):

```ts
import { collectToken, searchAndReconsileIssuesUsingJql } from 'jira-cloud-v3-sdk';

const issues = await collectToken(async (nextPageToken) => {
  const page = await searchAndReconsileIssuesUsingJql({
    client,
    query: { jql: 'project = PROJ order by created', fields: ['summary'], nextPageToken },
  }).then(throwIfJiraError);
  return { values: page.issues ?? [], nextPageToken: page.nextPageToken };
});
```

This is the current search endpoint. Atlassian is
[removing the older one](https://developer.atlassian.com/changelog/#CHANGE-2046),
exported as `searchForIssuesUsingJql`.

**List projects** (offset pages):

```ts
import { collectOffset, searchProjects } from 'jira-cloud-v3-sdk';

const projects = await collectOffset(
  async ({ startAt, maxResults }) =>
    searchProjects({ client, query: { startAt, maxResults } }).then(throwIfJiraError),
  { maxResults: 50 },
);
```

Pages that name their items differently (comment search returns
`PageOfComments.comments`) are adapted at the call site:

```ts
import { collectOffset, getComments } from 'jira-cloud-v3-sdk';

const comments = await collectOffset(
  async ({ startAt, maxResults }) => {
    const page = await getComments({
      client,
      path: { issueIdOrKey: 'PROJ-1' },
      query: { startAt, maxResults },
    }).then(throwIfJiraError);
    const values = page.comments ?? [];
    const origin = page.startAt ?? startAt;
    return {
      values,
      startAt: origin,
      maxResults: page.maxResults,
      total: page.total,
      isLast: page.total === undefined ? undefined : origin + values.length >= page.total,
    };
  },
  { maxResults: 50 },
);
```

## Errors and retries

The SDK keeps the generator default (`throwOnError: false`): operations
resolve to `{ data, error, … }`. `throwIfJiraError()` converts failures to a
single `JiraApiError` (with `status`, server payload, and `retryAfterMs`);
`withRetry()` retries only 429 / 502 / 503 / 504 and network failures —
never 400 / 401 / 403 / 404 / 500 — honoring `Retry-After`:

```ts
import { createIssue, JiraApiError, throwIfJiraError, withRetry } from 'jira-cloud-v3-sdk';

const created = await withRetry(() =>
  createIssue({
    client,
    body: { fields: { project: { key: 'PROJ' }, summary: 'Hello', issuetype: { name: 'Task' } } },
  }).then(throwIfJiraError),
).catch((error: unknown) => {
  if (error instanceof JiraApiError) console.error(error.status, error.message);
  throw error;
});
```

Set `throwOnError: true` in `createJiraClient()` to throw axios errors
instead, and normalize them with `toJiraApiError()`.

## Regenerate from the spec

The spec is pinned at `openapi/jira-cloud-v3.json`; its source, date, version and
SHA-256 are in `openapi/SOURCE.md`.

```sh
npm ci
npm run download-spec   # optional: fetch Atlassian's latest spec
npm run generate        # rebuild src/generated/ (never edit it by hand)
npm run coverage        # check that every operation is exported
```

## Contribute

```sh
npm run typecheck && npm run typecheck:examples && npm run typecheck:readme && npm run lint && npm run coverage && npm test && npm run build
```

CI runs the same checks on every pull request. Read [`AGENTS.md`](AGENTS.md) for the
project's rules and [`ARCHITECTURE.md`](ARCHITECTURE.md) for the design.

## Background: can AI build a clean SDK?

This repo is an experiment answering a public challenge from
[@DonBlavio](https://x.com/DonBlavio): can AI build a wrapper library around
the **full** Jira Cloud API spec in TypeScript — types generated from the
schema docs (via `openapi-ts`), all methods covered — without producing the
usual AI-generated monstrosity?

The hypothesis under test: keep the AI away from repetitive endpoint code
entirely. Deterministic generation covers every operation; handwritten code
is limited to client configuration, generic pagination, and error handling.

The audits from that experiment are in [`QUALITY_REPORT.md`](QUALITY_REPORT.md)
and [`VERIFICATION_REPORT.md`](VERIFICATION_REPORT.md).

## License

[MIT](LICENSE). This is an independent project, not affiliated with Atlassian.
