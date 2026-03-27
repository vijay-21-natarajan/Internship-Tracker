import { test, expect } from '@playwright/test';
import { E2E, hasRequiredCreds } from './helpers/env';
import { loginUI, logoutUI } from './helpers/auth';

test.describe('Auth and Navigation', () => {
  test('student nav + logout works', async ({ page }) => {
    test.skip(!hasRequiredCreds(), 'Missing required credentials in .env');

    await loginUI(page, 'student', E2E.studentEmail, E2E.studentPassword, '/internship-student');

    await page.getByRole('button', { name: /information/i }).click();
    await expect(page).toHaveURL(/\/explore-student/);

    await page.getByRole('button', { name: /my internships/i }).click();
    await expect(page).toHaveURL(/\/internship-student/);

    await page.getByRole('button', { name: /bonafide requests/i }).click();
    await expect(page).toHaveURL(/\/bonafide-student/);

    await page.getByRole('button', { name: /profile/i }).click();
    await expect(page).toHaveURL(/\/profile-student/);

    await logoutUI(page);
  });

  test('faculty nav + logout works', async ({ page }) => {
    test.skip(!hasRequiredCreds(), 'Missing required credentials in .env');

    await loginUI(page, 'faculty', E2E.facultyEmail, E2E.facultyPassword, '/home-faculty');

    await page.getByRole('link', { name: /document verification/i }).click();
    await expect(page).toHaveURL(/\/document-faculty/);

    await page.getByRole('link', { name: /od requests/i }).click();
    await expect(page).toHaveURL(/\/od-faculty/);

    await page.getByRole('link', { name: /bonafide requests/i }).click();
    await expect(page).toHaveURL(/\/bonafide-faculty/);

    await page.getByRole('link', { name: /profile/i }).click();
    await expect(page).toHaveURL(/\/profile-faculty/);

    await logoutUI(page);
  });
});
