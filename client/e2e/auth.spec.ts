import { test, expect } from '@playwright/test';

test('client signup and sign-in', async ({ page }) => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const name = 'Playwright Auth Test';
  const username = `e2e-${suffix}`;
  const email = `e2e-${suffix}@example.com`;
  const password = 'Password123!';

  await page.goto('/signup');
  await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();

  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/authors$/);
  await expect(page.getByText('Authors', { exact: true }).first()).toBeVisible();

  const signupSession = await page.evaluate(async () =>
    (await fetch('/api/session')).json()
  );
  expect(signupSession.authenticated).toBe(true);
  expect(signupSession.user.email).toBe(email);

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/authors$/);
  await expect(page.getByText('Authors', { exact: true }).first()).toBeVisible();

  const signinSession = await page.evaluate(async () =>
    (await fetch('/api/session')).json()
  );
  expect(signinSession.authenticated).toBe(true);
  expect(signinSession.user.email).toBe(email);

  await page.evaluate(async () => {
    const response = await fetch('/api/account', { method: 'DELETE' });
    if (!response.ok) throw new Error(`Account cleanup failed: ${response.status}`);
  });
});
