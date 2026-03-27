import { test, expect } from '@playwright/test';
import { E2E, hasRequiredCreds } from './helpers/env';
import { loginUI, logoutUI, apiLogin } from './helpers/auth';
import { createInternshipViaApi, getRequestTypes } from './helpers/data';

test.describe('Student Requests (Bonafide + OD)', () => {
  test('create Bonafide without internship and create OD with internship', async ({ page, request }) => {
    test.skip(!hasRequiredCreds(), 'Missing required credentials in .env');
    const unique = String(Date.now());

    const studentSession = await apiLogin(request, E2E.apiUrl, E2E.studentEmail, E2E.studentPassword);
    const types = await getRequestTypes(request, E2E.apiUrl, studentSession.token);
    const odType = types.find((t) => t.code === 'OD');
    const bonafideType = types.find((t) => t.code === 'BONAFIDE');
    if (!odType || !bonafideType) {
      test.skip(true, 'OD/BONAFIDE request types not available');
    }

    // Ensure OD has one internship available in dropdown
    await createInternshipViaApi(request, E2E.apiUrl, studentSession.token, unique);

    await loginUI(page, 'student', E2E.studentEmail, E2E.studentPassword, '/internship-student');
    await page.goto('/bonafide-student');

    // Bonafide (decoupled)
    await page.getByRole('button', { name: /create new request/i }).click();
    await page.locator('select').filter({ has: page.locator('option:has-text("Bonafide Certificate")') }).first().selectOption({ label: 'Bonafide Certificate' });
    await page.locator('textarea').last().fill(`E2E bonafide note ${unique}`);
    await page.getByRole('button', { name: /send request/i }).click();
    await expect(page.getByText(/bonafide certificate/i).first()).toBeVisible();

    // OD (internship-bound)
    await page.getByRole('button', { name: /create new request/i }).click();
    await page.locator('select').filter({ has: page.locator('option:has-text("On Duty (OD) Request")') }).first().selectOption({ label: 'On Duty (OD) Request' });
    await page.locator('form select').nth(1).selectOption({ index: 1 });
    await page.locator('textarea').last().fill(`E2E od note ${unique}`);
    await page.getByRole('button', { name: /send request/i }).click();
    await expect(page.getByText(/on duty|od/i).first()).toBeVisible();

    await logoutUI(page);
  });
});
