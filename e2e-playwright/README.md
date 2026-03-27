# Playwright E2E (Full Flow)

This folder contains an end-to-end Playwright test for the Internship Portal (student + faculty flow).

## Folder Layout

- `playwright.config.ts` - Playwright config + auto webServer startup
- `tests/full-flow.spec.ts` - core full-flow automation
- `.env.example` - required credentials/paths
- `test-data/` - upload files used by the flow

## Setup

1. Install dependencies:

```bash
cd e2e-playwright
npm install
npx playwright install
```

2. Create env file:

```bash
cp .env.example .env
```

3. Put test files in `test-data/`:

- `offer_letter.pdf`
- `completion_certificate.pdf`
- `internship_report.docx`

4. Fill `.env` credentials for student and faculty.

## Run

Headless:

```bash
npm test
```

Headed:

```bash
npm run test:headed
```

UI mode:

```bash
npm run test:ui
```

## Notes

- The config starts both backend (`../server`) and frontend (`../client`) automatically.
- If your servers are already running, Playwright reuses them.
- Bonafide approval step selects the first row by default. To target a specific student, set `E2E_STUDENT_NAME` in `.env`.
