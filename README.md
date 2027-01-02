![SalingIsi — student surveys and app testing](docs/images/banner.jpg)

[![Build and test](https://github.com/Pip0001/SalingIsi/actions/workflows/check-salingisi.yml/badge.svg?branch=main)](https://github.com/Pip0001/SalingIsi/actions/workflows/check-salingisi.yml)
[![Latest release](https://img.shields.io/badge/release-v1.5.0-146252)](https://github.com/Pip0001/SalingIsi/releases/tag/v1.5.0)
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
| **Isi Sukarela** · Volunteer | Meet the study criteria. No study of your own required. | The owner and active team see the response after submission. |
| **Ajak Tukar** · Exchange | Sign in and offer a study that fits the other student. | Both responses unlock when both students submit. |

An accepted exchange reserves a place in each study for 72 hours. If only one person submits before timeout, their study receives 24 hours of priority. A student can still volunteer through a shared link.

## Research teams

Choose **Kelompok** in the study editor or open **Riset Saya → ⋯ → Bentuk Tim** on an existing study. A team belongs to a single study. Leaders invite registered students by NIM or campus email. Invitees accept or decline in **Riset Saya → Undangan**. Invitations appear in the app.

- Active members can edit, share, view past and current results, and export CSV. Check respondent consent before adding anyone. Only the leader manages membership, transfers leadership, archives or deletes the study.
- Choose an individual recipient for each exchange. The two students involved remain responsible. Both submissions must arrive before either team sees results. A completed exchange counts once for the participating member. Volunteer responses count toward the study total separately.
- Members cannot respond to their own study or exchange with teammates. Close outstanding invitations to exchange and active commitments for the study before leaving or removing someone. Leaders must transfer their role first. Previous contributions remain counted.
- Filter by ownership, inspect open tasks and review the latest 30 team activities. The server adds team tables at startup. Back up PostgreSQL first. Existing studies remain individual.

**Try it in the demo.** As Raka, form a team on an existing study and invite Nara Wijaya. Switch to Nara in the same tab and accept under **Riset Saya → Undangan**. [Detailed guide](README.id.md#tim-riset-dan-kolaborasi).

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

## Campus email verification

The full app requires a single-use email code before creating a student account. Accounts created before v1.3.0 need one verification on their next login. Back up PostgreSQL and check legacy addresses before startup. The schema updates automatically. Studies and answers are retained.

- **Local simulation** — Use a test database and run `npm start -- --local-mail` on loopback without email credentials. Enter the six-digit OTP from the terminal. Simulated accounts need email verification again on the regular server.
- **Gmail API** — Enable Gmail API in Google Cloud and create a dedicated Desktop OAuth client with only `gmail.send`. Set `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` and `GMAIL_FROM` in your private .env. Run `npm run gmail:setup` on a trusted laptop and authorize the sender in the same computer’s browser. The script appends `GMAIL_REFRESH_TOKEN`. Students never grant Google access.
- **Upgrade from v1.3.0** — Remove SMTP settings. Already verified accounts keep their status. Restart with `npm start`. In production, keep all four Gmail values in backend secrets, set `COOKIE_SECURE=1` and `NODE_ENV=production`, and use HTTPS. External testing tokens typically expire in seven days. Confirm Workspace policy, sending limits and delivery to a consenting campus test inbox before rollout.
- For production, set the same private `OTP_SECRET` on every instance using 32 random bytes encoded as hex. Without it, restarting the server invalidates pending codes.
- Codes expire after 10 minutes or five attempts. Resending after 60 seconds replaces the old code. Registration signs you in immediately after verification. Previous recovery keys no longer work.
- **Forgot password** — Enter your student number or campus email at [Lupa Kata Sandi](http://127.0.0.1:3000/forgot-password). Select **Kirim OTP**, then enter the separate six-digit reset code sent to your registered email and confirm a new password. All existing sessions end on success. Sign in again. Terminal mode only resets simulated accounts.

Verification confirms mailbox access. Student status and NIM ownership still require campus checks. Guest responses remain self-declared. GitHub Pages uses fictional profiles and sends no email. [Setup and upgrade guide](README.id.md#verifikasi-email-kampus).

## Advanced Form Builder

Create single-choice or checkbox grids (up to 20 rows and 12 columns), start a named section on any question, and enable a free-text Other option for radio buttons and checkboxes. One radio or dropdown question per section can route to a later section or finish after the current section. Active sections appear on one page. Preview each path before publishing. Hidden answers are cleared and ignored on the server. Results and CSV show each grid row separately. [Indonesian walkthrough](README.id.md#advanced-form-builder).

## Smart Google Forms Import

In the full app, open **Buat Riset → Kuesioner → Impor dari Google Forms**. Paste the editor URL ending in `/d/ID/edit`, connect an editor account and review the questions and warnings. **Gabungkan** appends questions and fills blank metadata. **Ganti semua** replaces the draft title, description and questions. Confirm the import before publishing. The total limit is 60 questions. API import keeps sections, supported grids, free-text Other and forward routes. Review warnings for unsupported items, media and branching. With the JSON fallback, set up routing manually.

Enable Google Forms API, configure the consent screen and test users, then create a **Web application** OAuth client separate from Gmail OTP. Register the exact JavaScript origin (e.g. `http://127.0.0.1:3000` or the production HTTPS origin). Set `GOOGLE_FORMS_CLIENT_ID` in the server's local `.env` and restart. No client secret is needed. Google Identity Services requests only `https://www.googleapis.com/auth/forms.body.readonly`. The browser reads the selected form directly without persisting the access token or fetching responses. The Apps Script JSON fallback also works on GitHub Pages. See the [setup and troubleshooting guide](README.id.md#impor-dari-google-forms).

## Open Usability Testing

[Take the public test](https://pip0001.github.io/SalingIsi/#pengujian) · [Admin dashboard](https://pip0001.github.io/SalingIsi/#rekap-ux) · [Privacy and deployment](docs/open-testing.md)

The dedicated Pages route guides visitors through five fictional tasks without a login. Only final submission sends session metrics, SUS, SEQ and optional feedback to Supabase. Study answers stay in the browser. A private receipt allows deletion. Only confirmed, allowlisted admins can read the 30-day report and export CSV. Submitted sessions do not measure abandonment or unique people. Forks must replace the public configuration or clear it for practice.

In **Detail per sesi**, admins can search anonymous session IDs, review task metrics and individual SUS answers, then review and confirm permanent deletion of up to 100 selected sessions at once. Previously exported CSV files remain unchanged.

## Moderated testing

After starting the full app, open [the moderator tool](http://127.0.0.1:3000/evaluasi.html) or run `node scripts/ux-offline.js` to create a standalone HTML file. The [study protocol](docs/usability.md) covers consent, five demo tasks, an Indonesian adaptation of SUS and a separate 24-hour field comparison. Files are processed locally. Keep participant files private. No student outcomes have been collected yet.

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
