![SalingIsi — student surveys and app testing](docs/images/banner.jpg)

[![Build and test](https://github.com/Pip0001/SalingIsi/actions/workflows/check-salingisi.yml/badge.svg?branch=main)](https://github.com/Pip0001/SalingIsi/actions/workflows/check-salingisi.yml)
[![Latest release](https://img.shields.io/badge/release-v1.2.0-146252)](https://github.com/Pip0001/SalingIsi/releases/tag/v1.2.0)
![Node.js 24](https://img.shields.io/badge/Node.js-24-246c54)
![React 19](https://img.shields.io/badge/React-19-246c54)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-6148aa)

# SalingIsi

**[Try the live demo →](https://pip0001.github.io/SalingIsi/)** · GitHub Pages · No signup or installation required.

Start as Raka, choose **Ajak Tukar** on Nadia’s AI study and send the invitation. Switch to **Nadia Putri** using **Ganti peran** to accept it in **Pertukaran**. Switch back to Raka after submitting to complete the exchange. [Step-by-step guide](docs/deployment.md)

The public demo runs PostgreSQL in browser memory with PGlite. Each tab has its own fictional data. Refreshing resets the session. Use sample data only. Real accounts, poster uploads and cross-device sharing are available in the full application.

**Find student research participants on campus.** SalingIsi brings surveys and app testing tasks into one searchable catalog. Students can volunteer in minutes or arrange a two-way exchange when both need feedback.

[Dokumentasi Indonesia](README.id.md) · [Local demo](#run-the-demo) · [Architecture](docs/architecture.md) · [ERD](docs/database.md) · [Roadmap](ROADMAP.md)

![Explore studies, active exchanges and research progress on desktop](docs/images/discover.jpg)

## Why exchange responses?

Survey links disappear in group chats. A student who completes a classmate’s survey may still be waiting for the favor to be returned. SalingIsi lets participants choose the commitment before they start.

| Mode | What you need | When results become visible |
| --- | --- | --- |
| **Isi Sukarela** · Volunteer | Meet the study criteria. No study of your own required. | The owner sees the response after submission. |
| **Ajak Tukar** · Exchange | Sign in and offer a study that fits the other student. | Both responses unlock when both students submit. |

An accepted exchange reserves a place in each study for 72 hours. If only one person submits before timeout, their study receives 24 hours of priority. A student can still volunteer through a shared link.

## Product tour

| Design a study | Review the results |
| --- | --- |
| [![Study editor with audience and topic controls](docs/images/editor.jpg)](docs/images/editor.jpg) | [![Research dashboard with response charts and CSV export](docs/images/results.jpg)](docs/images/results.jpg) |
| Build a questionnaire, import questions from Google Forms or link an app testing task. | Compare answers, inspect responses by form version and export CSV. |

<p align="center">
  <img src="docs/images/mobile.jpg" width="32%" alt="Mobile study catalog with volunteer and exchange actions">
  &nbsp;&nbsp;
  <img src="docs/images/exchange.jpg" width="32%" alt="Mobile exchange inbox with requests and deadlines">
</p>

- **Discover** by topic, study type or program. Switch between cards and a compact list, save studies and share direct links.
- **Manage** posters, multi-program eligibility and form revisions. Archive a study to stop new submissions while keeping its results.
- **Track** exchange requests, reminders and cancellation deadlines. The [business flow](docs/architecture.md#response-visibility) explains what happens when a partner stops responding.

## Run the demo

Use **Node.js 24 LTS**, npm, Git and Docker Desktop with Compose. Start Docker first. These commands assume a fresh local installation.

```sh
git clone https://github.com/Pip0001/SalingIsi.git
cd SalingIsi
npm ci
npm run db:setup
npm run db:start
npm run build
npm start -- --demo
```

Open [the local login page](http://127.0.0.1:3000/login), expand **Coba akun demo lokal**, select **Raka Pratama** and click **Masuk ke demo**. Open **Pertukaran** to inspect active requests. Try **Nara Wijaya** to see the experience without a study. Screenshots use fictional demo data.

The setup script generates local credentials in `.env`. PostgreSQL runs on port 5433. Demo access is restricted to loopback. Stop the server with Ctrl+C and use `docker compose stop` to stop PostgreSQL without removing its volume. For standard login, use `npm start` without the demo flag.

**Scope.** The full application is configured for Politeknik Caltex Riau. The interface is in Indonesian. NIM and email format checks do not verify campus membership. Use synthetic data for evaluation. Campus email verification is planned. The public demo is separate from the full application.

## Accessibility and browser tests

Press Tab and Enter to skip the header. Escape closes the profile menu or a clean dialog and restores focus. The [accessibility report](docs/accessibility.md) covers focus, contrast, form guidance and the limits of automated checks.

After database setup and a fresh build, run `npx playwright install chromium --only-shell` once and then `npm run test:ui`. Two isolated browser sessions send and accept an exchange, verify that the first answer stays private and check both results after the second submission. CI runs the same scenario with axe-core checks.

## Engineering

| Layer | Implementation |
| --- | --- |
| UI | React 19, Vite 7, Lucide, responsive CSS and locally served Plus Jakarta Sans |
| Server | Node.js HTTP API, cookie sessions, server-side validation and scheduled deadline checks |
| Storage | PostgreSQL 16, Postgres.js transactions, versioned forms and Sharp image processing |
| Quality | Node test runner and [GitHub Actions](.github/workflows/check-salingisi.yml) with a PostgreSQL service |

After database setup, use `npm run dev` for development. Run `npm test` and `npm run build` before submitting changes. Tests create isolated schemas using `TEST_DATABASE_URL` or the local `DATABASE_URL`. Use a disposable database with schema creation privileges.

- [HTTP API reference and tested JSON examples](docs/api.md)
- [System architecture and response flow](docs/architecture.md)
- [Entity relationship diagram](docs/database.md) and [SQL schema](server/schema.sql)
- [Google Forms import](README.id.md#impor-dari-google-forms) and [campus configuration](config/campus.json)
- [Release notes](CHANGELOG.md), [project progress](ROADMAP.md) and [third-party notices](THIRD-PARTY-NOTICES.txt)

Maintained by [@Pip0001](https://github.com/Pip0001).
