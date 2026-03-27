# Playwright E2E (Full Flow)

This folder contains an end-to-end Playwright test for the Internship Portal (student + faculty flow).

## Folder Layout

- `playwright.config.ts` - Playwright config + auto webServer startup
- `tests/full-flow.spec.ts` - core full-flow automation
- `tests/01_auth_navigation.spec.ts` - role login, page navigation, logout
- `tests/02_student_internships.spec.ts` - internship create, upload validations, workspace docs
- `tests/03_student_requests.spec.ts` - Bonafide + OD request flows
- `tests/04_faculty_internship_verification.spec.ts` - faculty search + internship verification
- `tests/05_faculty_request_actions.spec.ts` - on-hold and reject request actions
- `tests/06_student_profile_security.spec.ts` - profile update + password modal validation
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

Run one file:

```bash
npx playwright test tests/02_student_internships.spec.ts --headed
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
- Suite runs with `workers: 1` to avoid race conditions while using shared student/faculty accounts.
