# PostgreSQL data model

[Portfolio](../README.md) · [Architecture](architecture.md) · [Full schema](../server/schema.sql)

The diagram covers all thirteen tables. It lists selected columns and labels only database-enforced foreign keys as **FK**. The edges describe application relationships, including those implemented in code.

```mermaid
erDiagram
  accounts ||--o{ logins : opens
  accounts ||--o{ studies : owns
  accounts ||--o{ saved : bookmarks
  accounts ||--o{ notices : receives
  accounts |o--o{ volunteers : submits
  guests |o--o{ volunteers : submits
  studies ||--o{ study_forms : versions
  studies ||--o{ saved : bookmarked
  studies ||--o{ volunteers : collects
  studies |o--o{ notices : concerns
  studies ||--o{ swaps : study_A
  studies ||--o{ swaps : study_B
  studies |o--o| study_posters : displays
  studies ||--o{ study_members : invites
  studies ||--o{ team_events : records
  accounts ||--o{ study_members : joins
  accounts ||--o{ team_events : acts
  study_members {
    int sid PK,FK
    int uid PK
    boolean accepted
  }
  team_events {
    int id PK
    int sid FK
    int actor
    text detail
    bigint created
  }
  accounts {
    int id PK
    text nim UK
    text email UK
    bigint email_verified_at
    text department
    text program
  }
  email_codes {
    text email PK
    text proof
    bigint sent
    int attempts
  }
  logins {
    text token PK
    int uid
    bigint expires
  }
  guests {
    int id PK
    text token UK
  }
  studies {
    int id PK
    int owner
    text team_name
    text share_key UK
    text spec
    int paused
    bigint priority_until
  }
  study_forms {
    int sid PK,FK
    int version PK
    text questions
  }
  study_posters {
    uuid key PK
    bytea image
    bytea thumbnail
  }
  saved {
    int uid PK
    int sid PK,FK
  }
  notices {
    int id PK
    int uid
    int study_id FK
    int seen
  }
  volunteers {
    int sid PK,FK
    int uid PK
    text answers
    bigint submitted
  }
  swaps {
    int id PK
    int a
    int b
    int sa FK
    int sb FK
    text status
    text aa
    text ab
    bigint deadline
    bigint cancel_due
  }
```

- **Identity.** Registered accounts share the user ID space with seeded demo profiles. Demo profiles are defined in [seed.js](../server/seed.js). Guest responses use the negative guest ID. A guest cookie identifies a browser, so it cannot guarantee one submission per person across devices.
- **Studies.** The JSON string in `studies.spec` includes the form configuration and optional poster key. `study_forms` keeps question versions. A poster reference lives inside the JSON document.
- **Teams.** A null team name denotes an individual study. The leader is stored in studies.owner. Other users have a pending or accepted membership. Activity includes edits and membership changes. Counts are derived from completed swaps by participant and study, even after a member leaves.
- **Participation.** The composite key `(sid, uid)` prevents duplicate volunteer rows for the same identity. Each swap has two users (`a`, `b`) and two studies (`sa`, `sb`). The application controls when each response becomes visible.
- **Storage.** The SQL schema also includes authentication material, reminder flags and indexes omitted here. The legacy recovery field is unused and retained for compatibility. Reset codes have separate keys prefixed with `reset:` in email_codes. Only their HMAC is stored. Keep database exports and research responses private.
