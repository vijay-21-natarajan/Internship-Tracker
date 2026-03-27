import { test, expect } from '@playwright/test';
import { E2E, hasRequiredCreds } from './helpers/env';
import { apiLogin, loginUI, logoutUI } from './helpers/auth';
import { createInternshipViaApi, createBonafideRequestViaApi, getRequestTypes } from './helpers/data';

test.describe('Faculty Request Actions', () => {
  test('on-hold and reject actions on Bonafide requests', async ({ page, request }) => {
    test.skip(!hasRequiredCreds(), 'Missing required credentials in .env');
    const unique = String(Date.now());

    const studentSession = await apiLogin(request, E2E.apiUrl, E2E.studentEmail, E2E.studentPassword);
    const internship = await createInternshipViaApi(request, E2E.apiUrl, studentSession.token, unique);
    const types = await getRequestTypes(request, E2E.apiUrl, studentSession.token);
    const bonafideType = types.find((t) => t.code === 'BONAFIDE');
    if (!bonafideType) {
      test.skip(true, 'BONAFIDE request type not available');
    }
    await createBonafideRequestViaApi(request, E2E.apiUrl, studentSession.token, bonafideType!.id, internship.id);

    await loginUI(page, 'faculty', E2E.facultyEmail, E2E.facultyPassword, '/home-faculty');
    await page.goto('/bonafide-faculty');

    await page.getByPlaceholder(/search student, reg no, company/i).fill(internship.company_name);
    const targetRow = page.locator('tbody tr').filter({ hasText: internship.company_name }).first();
    await expect(targetRow).toBeVisible();
    await targetRow.getByRole('button', { name: /review/i }).click();

    await page.getByRole('textbox').fill(`E2E on hold ${unique}`);
    await page.getByRole('button', { name: /on hold/i }).click();
    await expect(page.locator('tbody tr').filter({ hasText: /on hold/i }).first()).toBeVisible();

    // Re-open and reject
    await page.getByPlaceholder(/search student, reg no, company/i).fill(internship.company_name);
    const holdRow = page.locator('tbody tr').filter({ hasText: internship.company_name }).first();
    await holdRow.getByRole('button', { name: /review/i }).click();
    await page.getByRole('textbox').fill(`E2E reject ${unique}`);
    await page.getByRole('button', { name: /reject/i }).click();
    await expect(page.locator('tbody tr').filter({ hasText: /rejected/i }).first()).toBeVisible();

    await logoutUI(page);
  });
});
