# System architecture

[Portfolio](../README.md) · [Database diagram](database.md) · [Panduan Indonesia](../README.id.md)

The [public demo](deployment.md) runs entirely in the browser. The following diagram describes the full application.

SalingIsi runs as one Node.js application and one PostgreSQL database. The browser and API share an origin. In production mode Node serves the Vite build from `dist/`. Development uses Vite middleware.

```mermaid
flowchart TB
  subgraph client[Browser]
    UI[React UI]
    Import[Question importer]
    CSV[CSV export]
    Import --> UI --> CSV
  end
  Import -->|OAuth read-only| API[Google Forms API]
  Forms[Google Forms + Apps Script] -. Manual JSON export .-> Import
  UI -->|Open task link| External[App under test]
  subgraph server[Node.js]
    HTTP[HTTP routing and static files]
    Auth[Accounts and sessions]
    Store[Studies, responses and swaps]
    Clock[Deadline checks]
    Sharp[Poster processing]
    HTTP --> Auth
    HTTP --> Store
    Clock --> Store
    Store --> Sharp
  end
  UI <-->|Same-origin HTTP| HTTP
  Auth -->|One-time code| Mail[Gmail API via OAuth 2.0]
  Auth --> PG[(PostgreSQL)]
  Store --> PG
  style UI fill:#cbf4de,color:#12382f
  style PG fill:#e3dbff,color:#31265c
```

## Why these boundaries matter

- [Routing](../server/index.js) serves account pages, shared forms, posters and the JSON API. A shared link can open a survey without signing in. Swapping requires an account.
- [Business rules](../server/store.js) check eligibility and capacity on the server. Transactions serialize competing writes so a final slot cannot be claimed twice.
- [Deadline processing](../server/deadlines.js) runs through the store, including a check every minute while the server is running. No external scheduler is required.
- [Poster processing](../server/posters.js) uses Sharp. PostgreSQL holds both display sizes. The browser builds CSV files from results visible to the owner and accepted members.
- [Google Forms import](../src/formsOAuth.js) uses Google Identity Services in the browser with a public client ID from the server. Only form structure is requested. The [Apps Script fallback](../src/GoogleForms.gs) copies a questionnaire into a draft. Existing responses remain in Google Forms and later changes do not sync.

- [Team management](../server/teams.js) checks permissions inside the same serialized writes as form and exchange updates. Invitations, membership and personal exchange obligations are distinct. Shared results include only completed exchanges and volunteer responses.

## Response visibility

```mermaid
flowchart TD
  A[Choose a study] --> B{Participation}
  B -->|Volunteer| C[Submit eligible response]
  C --> D[Study team can view results]
  B -->|Exchange| E[Offer an eligible study]
  E --> F[Partner accepts and reserves two slots]
  F --> G[First submission stays locked]
  G --> H{Second response in time?}
  H -->|Yes| I[Both study teams see results]
  H -->|No| J[Close exchange and release slots]
  F -->|Neither submits before timeout| J
  J --> K[If one submitted, prioritize their study for 24 hours]
```

An accepted exchange has a 72-hour deadline. An unanswered cancellation request expires after 24 hours or at the original deadline, whichever comes first. Agreed cancellations do not earn priority. See the [operating guide](../README.id.md) for reminders, archiving and deletion.
