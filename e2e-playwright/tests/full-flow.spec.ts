import { test, expect, type Page } from '@playwright/test';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const STUDENT_EMAIL = process.env.E2E_STUDENT_EMAIL || '';
const STUDENT_PASSWORD = process.env.E2E_STUDENT_PASSWORD || '';
const FACULTY_EMAIL = process.env.E2E_FACULTY_EMAIL || '';
const FACULTY_PASSWORD = process.env.E2E_FACULTY_PASSWORD || '';
const STUDENT_NAME = process.env.E2E_STUDENT_NAME || '';

const OFFER_LETTER_FILE = path.resolve(process.cwd(), process.env.E2E_OFFER_LETTER_FILE || './test-data/offer_letter.pdf');
const COMPLETION_CERT_FILE = path.resolve(process.cwd(), process.env.E2E_COMPLETION_CERT_FILE || './test-data/completion_certificate.pdf');

async function login(page: Page, role: 'student' | 'faculty', email: string, password: string, expectedPath: string) {
  await page.goto('/login');
  await page.getByRole('button', { name: new RegExp(`^${role}$`, 'i') }).click();
  await page.getByPlaceholder('Email Address').fill(email);
  await page.getByPlaceholder('Password').fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL(new RegExp(expectedPath));
}

async function logout(page: Page) {
  await page.getByRole('button', { name: /logout/i }).first().click();
  await expect(page).toHaveURL(/\/login/);
}

test.describe('Internship Portal full flow', () => {
  test('student + faculty end-to-end flow', async ({ page, context }) => {
    test.skip(!STUDENT_EMAIL || !STUDENT_PASSWORD || !FACULTY_EMAIL || !FACULTY_PASSWORD, 'Set credentials in e2e-playwright/.env');
    let dialogMessage = '';
    page.on('dialog', async (dialog) => {
      dialogMessage = dialog.message();
      await dialog.accept();
    });

    const unique = Date.now();
    const companyName = `E2E Company ${unique}`;
    const roleTitle = `E2E Role ${unique}`;

    // 1) Student login
    await login(page, 'student', STUDENT_EMAIL, STUDENT_PASSWORD, '/internship-student');

    // 2) Create internship
    await page.getByRole('button', { name: /add new/i }).click();

    const form = page.locator('form').first();
    await form.locator('input[type="text"]').nth(0).fill(companyName);
    await form.locator('input[type="text"]').nth(1).fill(roleTitle);

    const start = new Date();
    start.setDate(start.getDate() + 1);
    const end = new Date();
    end.setDate(end.getDate() + 10);
    const toISO = (d: Date) => d.toISOString().split('T')[0];

    await page.locator('input[type="date"]').nth(0).fill(toISO(start));
    await page.locator('input[type="date"]').nth(1).fill(toISO(end));

    await page.locator('select').filter({ has: page.locator('option:has-text("CDC Intern")') }).first().selectOption('CDC Intern');

    const formUploadInput = form.locator('input[type="file"]').first();
    await expect(formUploadInput).toBeEnabled({ timeout: 30_000 });
    await formUploadInput.setInputFiles(OFFER_LETTER_FILE);
    await expect(form.getByRole('link', { name: /view/i }).first()).toBeVisible({ timeout: 60_000 });

    expect(dialogMessage, `Unexpected alert while uploading/creating internship: ${dialogMessage}`).toBe('');

    await expect(page.getByRole('button', { name: /confirm & add/i })).toBeEnabled({ timeout: 30_000 });
    await page.getByRole('button', { name: /confirm & add/i }).click();
    await expect(page.getByText(companyName)).toBeVisible();

    // 3) Open workspace and upload missing completion certificate
    const internshipCard = page.locator('div.group').filter({ hasText: companyName }).first();
    await internshipCard.locator('button').last().click();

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
      await workspaceFileInput.setInputFiles(COMPLETION_CERT_FILE);

      await expect(
        page.locator('div:has(h5:has-text("Add Missing Document")) select option').filter({ hasText: 'Completion Certificate' })
      ).toHaveCount(0, { timeout: 60_000 });
    }

    // 4) Create a bonafide request (decoupled path)
    await page.goto('/bonafide-student');
    await page.getByRole('button', { name: /create new request/i }).click();
    await page.locator('select').filter({ has: page.locator('option:has-text("Bonafide Certificate")') }).first().selectOption({ label: 'Bonafide Certificate' });
    await page.locator('textarea').last().fill(`E2E request note ${unique}`);
    await page.getByRole('button', { name: /send request/i }).click();
    await expect(page.getByText(/bonafide certificate/i).first()).toBeVisible();

    // 5) Student logout
    await logout(page);

    // 6) Faculty login
    await login(page, 'faculty', FACULTY_EMAIL, FACULTY_PASSWORD, '/home-faculty');

    // 7) Verify internship in document verification page
    await page.goto('/document-faculty');
    await page.getByPlaceholder(/global search/i).fill(companyName);
    const row = page.locator('tbody tr').filter({ hasText: companyName }).first();
    await row.getByRole('button', { name: /review/i }).click();
    await page.getByRole('button', { name: /verify/i }).click();

    // 8) Approve a bonafide request
    await page.goto('/bonafide-faculty');
    if (STUDENT_NAME) {
      await page.getByPlaceholder(/search student, reg no, company/i).fill(STUDENT_NAME);
    }
    await page.locator('tbody tr').first().getByRole('button', { name: /review/i }).click();
    await page.getByRole('button', { name: /approve/i }).click();

    // 9) Faculty logout
    await logout(page);

    // 10) Student login again and validate locked edit + approved doc download availability
    await login(page, 'student', STUDENT_EMAIL, STUDENT_PASSWORD, '/internship-student');
    await expect(page.getByText(companyName)).toBeVisible();
    const verifiedCard = page.locator('div.group').filter({ hasText: companyName }).first();
    await expect(verifiedCard.getByText(/verified/i)).toBeVisible();

    await page.goto('/bonafide-student');
    const downloadBtn = page.getByRole('button', { name: /download/i }).first();
    await expect(downloadBtn).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      downloadBtn.click(),
    ]);
    const suggested = download.suggestedFilename();
    expect(suggested.toLowerCase()).toContain('.pdf');

    // Keep context alive for debugging artifacts if needed.
    await context.storageState({ path: path.resolve(process.cwd(), 'playwright/.auth-final-state.json') });
  });
});
