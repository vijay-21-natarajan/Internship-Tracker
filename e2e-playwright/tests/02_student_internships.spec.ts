import { test, expect } from '@playwright/test';
import { E2E, hasRequiredCreds } from './helpers/env';
import { loginUI, logoutUI } from './helpers/auth';

test.describe('Student Internships', () => {
  test('create internship, validate upload type restriction, upload docs in workspace', async ({ page }) => {
    test.skip(!hasRequiredCreds(), 'Missing required credentials in .env');
    const unique = Date.now();
    const companyName = `E2E Company ${unique}`;
    const roleTitle = `E2E Role ${unique}`;

    let lastDialog = '';
    page.on('dialog', async (dialog) => {
      lastDialog = dialog.message();
      await dialog.accept();
    });

    await loginUI(page, 'student', E2E.studentEmail, E2E.studentPassword, '/internship-student');
    await page.getByRole('button', { name: /add new/i }).click();

    const form = page.locator('form').first();
    await form.locator('input[type="text"]').nth(0).fill(companyName);
    await form.locator('input[type="text"]').nth(1).fill(roleTitle);

    const start = new Date();
    start.setDate(start.getDate() + 1);
    const end = new Date();
    end.setDate(end.getDate() + 12);
    const toISO = (d: Date) => d.toISOString().split('T')[0];

    await form.locator('input[type="date"]').nth(0).fill(toISO(start));
    await form.locator('input[type="date"]').nth(1).fill(toISO(end));
    await form.locator('select').filter({ has: page.locator('option:has-text("CDC Intern")') }).first().selectOption('CDC Intern');

    // Negative: unsupported file type should be rejected
    await form.locator('input[type="file"]').first().setInputFiles({
      name: 'invalid.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('invalid')
    });
    await expect.poll(() => lastDialog).toContain('Only PDF or Word files');
    lastDialog = '';

    // Positive: accepted type
    await form.locator('input[type="file"]').first().setInputFiles(E2E.offerFile);
    await expect(form.getByRole('link', { name: /view/i }).first()).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole('button', { name: /confirm & add/i })).toBeEnabled();
    await page.getByRole('button', { name: /confirm & add/i }).click();

    // Open workspace
    const internshipCard = page.locator('div.group').filter({ hasText: companyName }).first();
    await expect(internshipCard).toBeVisible();
    await internshipCard.locator('button').last().click();
    await expect(page.getByText(/internship workspace/i)).toBeVisible();

    // Pending internships should show edit button
    await expect(page.getByRole('button', { name: /edit internship details/i })).toBeVisible();

    // Add missing completion certificate only if dropdown still offers it.
    const completionOptionCount = await page
      .locator('div:has(h5:has-text("Add Missing Document")) select option')
      .filter({ hasText: 'Completion Certificate' })
      .count();

    if (completionOptionCount > 0) {
      const workspaceSection = page.locator('div').filter({ hasText: /add missing document/i }).first();
      const workspaceSelect = workspaceSection.locator('select').first();
      await workspaceSelect.selectOption('Completion Certificate');

      const workspaceFileInput = workspaceSection.locator('input[type="file"]').first();
      await expect(workspaceFileInput).toBeVisible({ timeout: 15_000 });
      await workspaceFileInput.setInputFiles(E2E.completionFile);

      // After successful upload, this category is removed from dropdown by frontend logic.
      await expect(
        page.locator('div:has(h5:has-text("Add Missing Document")) select option').filter({ hasText: 'Completion Certificate' })
      ).toHaveCount(0, { timeout: 60_000 });
    }

    await logoutUI(page);
  });
});
