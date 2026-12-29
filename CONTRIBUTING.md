# Contributing to the Jira Cloud TypeScript SDK

Thank you for helping. Bug reports, small fixes and clearer texts are all welcome.

- **Found a problem?** Open an [issue](https://github.com/mohitkale/jira-cloud-typescript-sdk/issues) with what you did, what you expected and what happened.
- **A larger change?** Open an issue first, so that nobody does work that does not fit.
- **A security problem?** Read [SECURITY.md](SECURITY.md) first.

## Run the tests

You need Node.js 22 or later.

```bash
npm ci                                                                       # install
npm test                                                                     # the tests
npm run typecheck && npm run typecheck:examples && npm run typecheck:readme  # types
npm run lint && npm run coverage && npm run build                            # style, all operations exported, and the build
```

The tests do not need a Jira site.

GitHub runs the checks again on every pull request.

## Rules

- Never edit `src/generated/` by hand. Change the generator settings, then run `npm run generate`.
- Never use a real site address, email address or API token in a test or an issue.
- A bug fix needs a test that fails without it.
- Say in the pull request what you tested, and what you did not test.

By contributing, you agree that your work is published under the [MIT license](LICENSE).
