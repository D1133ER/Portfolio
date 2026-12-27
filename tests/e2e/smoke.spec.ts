import { test, expect } from '@playwright/test';

const VISITED_KEY = 'nischal-portfolio-visited';

test.beforeEach(async ({ page }) => {
  // Skip the ~6 second boot sequence so the smoke test stays fast and focused.
  await page.addInitScript((key) => {
    window.sessionStorage.setItem(key, JSON.stringify('1'));
  }, VISITED_KEY);
});

test('visitor can log in, open windows, and use the Start menu shortcut', async ({ page }) => {
  await page.goto('/');

  // The bottom "Log In ▶" button (the user card is also a button, named after the user).
  await page.getByRole('button', { name: /^Log In/ }).click();
  await expect(page.locator('.xp-taskbar')).toBeVisible();

  // About window auto-opens shortly after the desktop mounts — wait for its dialog.
  await expect(page.getByRole('dialog', { name: 'System Properties' })).toBeVisible();

  // Keyboard shortcuts open windows.
  await page.keyboard.press('Control+Alt+C');
  const contactWindow = page.getByRole('dialog', { name: 'New Message' });
  await expect(contactWindow).toBeVisible();

  // Empty contact form validation is shown to the visitor.
  await contactWindow.getByRole('button', { name: 'Send message' }).last().click();
  await expect(contactWindow.getByText('Name is required.')).toBeVisible();

  await page.keyboard.press('Control+Alt+T');
  await expect(page.getByRole('dialog', { name: 'Command Prompt' })).toBeVisible();

  // Ctrl+Esc toggles the Start menu, Esc closes it.
  await page.keyboard.press('Control+Escape');
  await expect(page.getByLabel('Search start menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Search start menu')).toBeHidden();
});

test('landing page ships as a static HTML shell without framework JS', async ({ request }) => {
  const response = await request.get('/');

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/html');
  expect(response.headers()['content-security-policy']).toContain("default-src 'self'");
  expect(response.headers()['cache-control']).toContain('s-maxage=31536000');

  const html = await response.text();
  expect(html).toContain('id="xp-login-card"');
  expect(html).toContain('class="xp-boot"');
  expect(html).toContain('rel="canonical"');
  expect(html).not.toContain('/_next/static/');
  expect(html).not.toContain('__next_f');
});

test('first-time visitor gets the boot screen with the login screen hidden', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('/');

  await expect(page.locator('.xp-boot')).toBeVisible();
  await expect(page.locator('.xp-login')).toBeHidden();

  await context.close();
});

test('returning visitor can log in through the user card with the keyboard', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('.xp-boot')).toBeHidden();
  const card = page.getByRole('button', { name: /click to log in/i });
  await expect(card).toBeVisible();

  await card.focus();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/desktop\?enter=1$/);
  await expect(page.locator('.xp-taskbar')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'System Properties' })).toBeVisible();
});

test('icon endpoint handles invalid sizes and sets cache headers', async ({ request }) => {
  const response = await request.get('/api/icon?size=not-a-number');

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('image/png');
  expect(response.headers()['cache-control']).toContain('max-age=86400');

  const body = await response.body();
  expect(body.byteLength).toBeGreaterThan(500);
});

test('contact endpoint rejects malformed submissions', async ({ request }) => {
  const response = await request.post('/api/contact', {
    data: { name: '', email: 'not-an-email', message: 'short' },
  });

  expect(response.status()).toBe(400);
  const body = await response.json() as { error?: string };
  expect(body.error).toBeTruthy();
});

test('contact endpoint fails loudly when email delivery is not configured', async ({ request }) => {
  test.skip(
    process.env.EXPECT_NO_MAIL_CONFIG !== '1',
    'Requires the server to run without RESEND_API_KEY (set EXPECT_NO_MAIL_CONFIG=1)',
  );

  const response = await request.post('/api/contact', {
    data: {
      name: 'Smoke Test',
      email: 'smoke-test@example.com',
      message: 'This submission should never be silently accepted.',
    },
  });

  expect(response.status()).toBe(503);
  const body = await response.json() as { error?: string };
  expect(body.error).toContain('temporarily unavailable');
});
