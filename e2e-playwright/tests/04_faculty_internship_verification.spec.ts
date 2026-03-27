import { test, expect } from '@playwright/test';
import { E2E, hasRequiredCreds } from './helpers/env';
import { apiLogin, loginUI, logoutUI } from './helpers/auth';
import { createInternshipViaApi } from './helpers/data';

test.describe('Faculty Internship Verification', () => {
  test('faculty can search and verify an internship', async ({ page, request }) => {
    test.skip(!hasRequiredCreds(), 'Missing required credentials in .env');
    const unique = String(Date.now());

    const studentSession = await apiLogin(request, E2E.apiUrl, E2E.studentEmail, E2E.studentPassword);
    const internship = await createInternshipViaApi(request, E2E.apiUrl, studentSession.token, unique);

    await loginUI(page, 'faculty', E2E.facultyEmail, E2E.facultyPassword, '/home-faculty');
    await page.goto('/document-faculty');

    await page.getByPlaceholder(/global search/i).fill(internship.company_name);
    const row = page.locator('tbody tr').filter({ hasText: internship.company_name }).first();
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: /review/i }).click();
    await page.getByRole('button', { name: /verify/i }).click();

    // After refresh, row should show verified state
    await page.getByPlaceholder(/global search/i).fill(internship.company_name);
    await expect(page.locator('tbody tr').filter({ hasText: /verified/i }).first()).toBeVisible();

    await logoutUI(page);
  });
});
