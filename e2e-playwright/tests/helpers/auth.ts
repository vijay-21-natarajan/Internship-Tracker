import { expect, type APIRequestContext, type Page } from '@playwright/test';

export async function loginUI(
  page: Page,
  role: 'student' | 'faculty',
  email: string,
  password: string,
  expectedPath: string
) {
  await page.goto('/login');
  await page.getByRole('button', { name: new RegExp(`^${role}$`, 'i') }).click();
  await page.getByPlaceholder('Email Address').fill(email);
  await page.getByPlaceholder('Password').fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL(new RegExp(expectedPath));
}

export async function logoutUI(page: Page) {
  await page.getByRole('button', { name: /logout/i }).first().click();
  await expect(page).toHaveURL(/\/login/);
}

export async function apiLogin(request: APIRequestContext, apiBase: string, email: string, password: string) {
  const res = await request.post(`${apiBase}/api/auth/login`, {
    data: { email, password }
  });
  const json = await res.json();
  if (!res.ok() || !json?.success) {
    throw new Error(`API login failed for ${email}: ${json?.error || res.status()}`);
  }
  return {
    token: json.data.session.access_token as string,
    user: json.data.user as { id: string; email: string; role: string }
  };
}
