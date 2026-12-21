# Global Engineering Job Radar

A responsive, static-hosted international engineering and project-management job discovery dashboard and application tracker built with **React, TypeScript, Vite, Tailwind CSS, and GitHub Actions**.

Designed to run at **zero server cost** on **GitHub Pages**, with scheduled daily job collection from permitted public APIs and private, browser-based application tracking via `localStorage`.

---

## 1. What the Project Does

- **International job discovery** across Europe (21 countries), Asia (7 countries), and other regions (Canada, Australia, New Zealand, UAE).
- **Three career tracks:**
  - **Track A — Project Management & Delivery** (PM, Technical PM, Project Engineer, Coordinator, Operations, Delivery)
  - **Track B — Automotive & Mechanical Engineering** (Automotive, Mechanical, Product, R&D, Validation, Testing, Manufacturing, Systems)
  - **Track C — CAD & Design Engineering** (Mechanical/Automotive Design, SolidWorks, CATIA V5, Siemens NX, 3D Modelling)
- **Honest rule-based match scoring (0–100):** categorises jobs as **Strong Match**, **Possible Match**, or **Low Match** using configurable weights, distinguishing **professionally demonstrated** skills from **academic/project** exposure and **developing** skills.
- **Work-permit & language visibility:** flags explicit/potential sponsorship vs. existing work-authorisation requirements without assuming sponsorship.
- **Country Intelligence:** searchable reference covering 32 countries with official government immigration links.
- **Application Tracker (no database / no login):** save jobs, update statuses (`New`, `Interested`, `Saved`, `Applied`, `Interview`, `Rejected`, `Closed`), track dates, follow-ups, recruiter contacts, CV version, and notes.
- **Manual Job Entry:** paste any job from restricted boards (e.g. LinkedIn, Indeed, OEM portals) to score and track locally.
- **Automated Daily Collection:** GitHub Actions fetches public ATS/job-board feeds, normalises, deduplicates, scores, validates JSON, and triggers a fresh Pages deploy.

---

## 2. Technologies Used

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 3, Lucide React
- **Data Pipeline:** Node.js + `tsx` (modular collectors, normalizer, deduplicator, matching engine)
- **Testing:** Node built-in test runner (`node:test` + `node:assert`)
- **Hosting:** GitHub Pages (hash-based navigation & relative base path `./`)
- **Automation:** GitHub Actions (`collect-jobs.yml` & `deploy.yml`)
- **Persistence:** Static JSON (`public/data/*.json`) + browser `localStorage`

---

## 3. Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Run automated tests
npm test

# 3. Collect live jobs from permitted public APIs (optional — requires internet)
npm run collect

# 4. Start the local dev server
npm run dev
```

On Windows PowerShell where `npm.ps1` may be restricted, use `npm.cmd` instead of `npm` (e.g. `npm.cmd run dev`).

---

## 4. Building for Production

```bash
npm run build
npm run preview
```

Outputs a static bundle to `dist/` using `base: './'` so it works identically on localhost and on GitHub Pages project URLs (`https://<username>.github.io/<repo>/`).

---

## 5. Configuring Job Sources

All sources live in **`src/config/sources.json`**. Supported automated collector types:
- `greenhouse` — Public Greenhouse Job Board API (`boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true`)
- `lever` — Public Lever Postings API (`api.lever.co/v0/postings/{company}?mode=json`)
- `ashby` — Public Ashby Job Board API (`api.ashbyhq.com/posting-api/job-board/{company}`)
- `smartrecruiters` — Public SmartRecruiters Postings API (`api.smartrecruiters.com/v1/companies/{id}/postings`)
- `arbeitnow` — Public Arbeitnow Europe/Germany API (`www.arbeitnow.com/api/job-board-api`)
- `manual_only` — Listed transparently for sites that forbid automated scraping (LinkedIn, Indeed, StepStone, custom OEM portals)

To add a new Greenhouse company, append an entry like:
```json
{
  "id": "gh-example",
  "name": "Example Mobility (Greenhouse API)",
  "type": "greenhouse",
  "company": "Example Mobility",
  "token": "examplemobility",
  "endpoint": "https://boards-api.greenhouse.io/v1/boards/examplemobility/jobs?content=true",
  "website": "https://examplemobility.com/careers",
  "countryOrRegion": "Germany / UK",
  "automated": true,
  "active": true
}
```

A failure in one source **never** stops other sources from succeeding. Failures are recorded in `public/data/metadata.json` and visible under **Settings → Configured Job Sources Registry**.

---

## 6. Configuring GitHub Actions & Permissions

Two workflows are included:
- `.github/workflows/collect-jobs.yml` — Runs daily, updates `public/data/*.json`, validates output, commits if changed, and dispatches deployment.
- `.github/workflows/deploy.yml` — Runs tests, builds `dist/`, and deploys to GitHub Pages.

Enable Actions write permissions:
1. Go to **Repository Settings → Actions → General**.
2. Under **Workflow permissions**, select **Read and write permissions**.
3. Save.

---

## 7. GitHub Secrets (If Needed Later)

None of the current MVP public API sources require API keys or secrets.

If you later integrate a paid/keyed job API (e.g. Adzuna, Jooble, RapidAPI):
1. Go to **Repository Settings → Secrets and variables → Actions**.
2. Click **New repository secret** and add your key.
3. Reference it inside `.github/workflows/collect-jobs.yml` as `env: API_KEY: ${{ secrets.YOUR_SECRET_NAME }}`.
4. **Never** put API keys in `src/`, `public/data/*.json`, or `localStorage`.

---

## 8. Enabling GitHub Pages

1. Go to **Repository Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` (or trigger **Deploy to GitHub Pages** manually from the **Actions** tab).
4. Wait ~1–2 minutes for the green checkmark; your live URL will appear in the workflow summary and Pages settings.

---

## 9. Manually Triggering Job Collection

1. Open the **Actions** tab in your GitHub repository.
2. Select **Collect Jobs (Daily)**.
3. Click **Run workflow** → choose branch `main` → click **Run workflow**.

---

## 10. Changing the Collection Schedule

Edit the `cron` expression in `.github/workflows/collect-jobs.yml`:
```yaml
schedule:
  - cron: '0 5 * * *' # 05:00 UTC daily (~10:30 IST / ~06:00-07:00 CET / ~05:00-06:00 UK)
```
Cron times in GitHub Actions are always **UTC**. Remember to also update `SCHEDULE_LOCAL_NOTE` in `scripts/collect-jobs.ts` so the UI matches.

---

## 11. How Application Data Is Stored

- **Collected jobs, country intelligence, and feed metadata:** stored in `public/data/jobs.json`, `countries.json`, and `metadata.json`.
- **Your saved jobs, application statuses, dates, recruiter contacts, notes, manual jobs, and edited profile/weights:** stored privately in your browser's **`localStorage`**.
- Scheduled updates to `jobs.json` **never** overwrite your `localStorage` application records or manual jobs.

---

## 12. Limitations of Browser `localStorage`

- Data stays **only in the specific browser and device** where you saved it.
- It does **not** automatically sync between your laptop and phone.
- Clearing browser site data will erase it.
- **Mitigation:** use **Settings → Export Backup (JSON)** regularly and **Import Backup (JSON)** to move/restore records.

---

## 13. Adding More Countries, Profile Skills, and Job Titles

- **Via UI:** open **Settings** to edit your headline, total years of experience, languages, skills (with Professional / Academic / Developing levels), enabled tracks, target countries, and match weights.
- **Defaults in code:** edit `src/config/defaultProfile.ts` (so the daily GitHub Actions collector also uses your updated defaults).
- **Countries & immigration portals:** edit `src/config/countries.ts`.
- **Job title keywords & matching logic:** edit `src/utils/matching.ts`.

---

## 14. Known Limitations & Future Improvements

- Not all automotive OEMs expose open public JSON job feeds (BMW, Mercedes, VW, Volvo, Toyota, LinkedIn, Indeed, and StepStone are honestly listed as **Manual Only**).
- Rule-based matching is a **screening aid**, not a substitute for reading the full posting.
- Visa/sponsorship status is only flagged when explicitly stated or indicated by the feed; otherwise labelled `Not specified`.
- SmartRecruiters detail fetches are capped politely per run to avoid rate-limiting.

### Planned Future Enhancements (not in MVP)
- Google Sheets / Supabase cloud sync & auth
- AI-assisted JD analysis & CV tailoring
- Resume version library
- Automated follow-up & new-match email digests
- Salary & cost-of-living comparison benchmarks

---

## 15. Simple Deployment Checklist

- [ ] Create a new GitHub repository (public is recommended for free GitHub Pages).
- [ ] Push this project folder to the `main` branch.
- [ ] In **Settings → Actions → General**, enable **Read and write permissions**.
- [ ] In **Settings → Pages**, set **Source** to **GitHub Actions**.
- [ ] In **Actions → Collect Jobs (Daily)**, click **Run workflow** once to populate/refresh live jobs.
- [ ] In **Actions → Deploy to GitHub Pages**, wait for the build to turn green (or confirm it auto-triggered).
- [ ] Open your live GitHub Pages URL, bookmark it, and verify Overview, Discover Jobs, Saving, Notes, and Country Intelligence.
- [ ] Periodically click **Settings → Export Backup (JSON)** to safeguard your application tracker.

