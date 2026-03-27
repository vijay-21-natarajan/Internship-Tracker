import { test, expect } from '@playwright/test';
import { E2E, hasRequiredCreds } from './helpers/env';
import { loginUI, logoutUI } from './helpers/auth';

test.describe('Student Profile and Security', () => {
  test('edit profile and validate password modal checks', async ({ page }) => {
    test.skip(!hasRequiredCreds(), 'Missing required credentials in .env');
    const unique = String(Date.now()).slice(-6);
    let lastDialog = '';
    page.on('dialog', async (dialog) => {
      lastDialog = dialog.message();
      await dialog.accept();
    });

    await loginUI(page, 'student', E2E.studentEmail, E2E.studentPassword, '/internship-student');
    await page.goto('/profile-student');

    // Edit profile
    await page.getByRole('button', { name: /edit profile/i }).click();
    const modal = page.locator('form').first();
    const nameInput = modal.locator('input[type="text"]').nth(1);
    await nameInput.fill(`E2E Student ${unique}`);
    await modal.getByRole('button', { name: /save profile details/i }).click();
    await expect.poll(() => lastDialog).toContain('Profile updated successfully');
    lastDialog = '';

    // Password modal - mismatch validation (client-side)
    await page.getByRole('button', { name: /update security password/i }).click();
    const passwordInputs = page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill('wrong-current-pass');
    await passwordInputs.nth(1).fill('NewPassword@123');
    await passwordInputs.nth(2).fill('MismatchPassword@123');
    await page.getByRole('button', { name: /save new password/i }).click();
    await expect.poll(() => lastDialog).toContain('do not match');

    await logoutUI(page);
  });
});
