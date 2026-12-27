import { collectToken, createJiraClient, searchAndReconsileIssuesUsingJql, throwIfJiraError } from '../src/index.js';

const client = createJiraClient({
  baseUrl: process.env.JIRA_BASE_URL ?? 'https://acme.atlassian.net',
  auth: {
    type: 'basic',
    email: process.env.JIRA_EMAIL ?? '',
    apiToken: process.env.JIRA_API_TOKEN ?? '',
  },
});

// JQL search pages with `nextPageToken`; `collectToken` follows it to the end.
const issues = await collectToken(async (nextPageToken) => {
  const page = await searchAndReconsileIssuesUsingJql({
    client,
    query: { jql: 'project = PROJ order by created', fields: ['summary'], nextPageToken },
  }).then(throwIfJiraError);
  return { values: page.issues ?? [], nextPageToken: page.nextPageToken };
});

for (const issue of issues) console.log(issue.key, issue.fields?.summary);
