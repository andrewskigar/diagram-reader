import { expect, test } from '@playwright/test';

const SEQUENCE_MMD = `sequenceDiagram
  autonumber
  participant Client
  participant AuthAPI as Auth API
  participant DB as User Store

  Client->>AuthAPI: POST /oauth/token
  AuthAPI->>DB: Verify credentials
  DB-->>AuthAPI: Account valid
  AuthAPI-->>Client: 200 OK (JWT)
`;

const FLOWCHART_MMD = `flowchart LR
  Ingress[API Gateway] --> Auth[Auth Service]
  Auth --> Ledger[Order Ledger]
`;

const INVALID_MMD = `sequenceDiagram
  Client->>: broken arrow syntax
  %%% invalid
  end end end
`;

test.describe('Ticket 01: Offline standalone .mmd viewer', () => {
  test('shows clean empty state and makes zero external network requests', async ({ page }) => {
    const externalRequests: string[] = [];
    page.on('request', (request) => {
      const url = request.url();
      if (url.startsWith('data:') || url.startsWith('blob:')) return;
      const { hostname } = new URL(url);
      if (hostname !== '127.0.0.1' && hostname !== 'localhost') {
        externalRequests.push(url);
      }
    });

    await page.goto('/');

    await expect(page.getByRole('heading', { name: /open a mermaid document/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /open document/i }).first()).toBeVisible();
    await expect(page.locator('textarea')).toHaveCount(0);

    // Open a sequence diagram .mmd Document and assert still zero external requests
    await page.locator('input[type="file"]').setInputFiles({
      name: 'auth-flow.mmd',
      mimeType: 'text/plain',
      buffer: Buffer.from(SEQUENCE_MMD, 'utf-8'),
    });

    await expect(page.getByText('auth-flow.mmd')).toBeVisible();
    const diagramSvg = page.locator('[data-testid="diagram-stage"] svg');
    await expect(diagramSvg).toBeVisible();
    await expect(diagramSvg).toContainText('Auth API');
    await expect(diagramSvg).toContainText('POST /oauth/token');

    expect(externalRequests).toEqual([]);
  });

  test('replaces the active Document when opening a second .mmd Document and resets on refresh', async ({
    page,
  }) => {
    await page.goto('/');

    const fileInput = page.locator('input[type="file"]');

    await fileInput.setInputFiles({
      name: 'auth-flow.mmd',
      mimeType: 'text/plain',
      buffer: Buffer.from(SEQUENCE_MMD, 'utf-8'),
    });

    const diagramSvg = page.locator('[data-testid="diagram-stage"] svg');
    await expect(diagramSvg).toContainText('POST /oauth/token');
    await expect(page.getByText('auth-flow.mmd')).toBeVisible();

    await fileInput.setInputFiles({
      name: 'architecture.mmd',
      mimeType: 'text/plain',
      buffer: Buffer.from(FLOWCHART_MMD, 'utf-8'),
    });

    await expect(page.getByText('architecture.mmd')).toBeVisible();
    await expect(page.getByText('auth-flow.mmd')).toHaveCount(0);
    await expect(diagramSvg).toContainText('Order Ledger');
    await expect(diagramSvg).not.toContainText('POST /oauth/token');

    await page.reload();

    await expect(page.getByRole('heading', { name: /open a mermaid document/i })).toBeVisible();
    await expect(page.getByText('architecture.mmd')).toHaveCount(0);
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toHaveCount(0);
  });

  test('displays Mermaid parse error cleanly for invalid .mmd syntax', async ({ page }) => {
    await page.goto('/');

    await page.locator('input[type="file"]').setInputFiles({
      name: 'broken.mmd',
      mimeType: 'text/plain',
      buffer: Buffer.from(INVALID_MMD, 'utf-8'),
    });

    await expect(page.getByText('broken.mmd')).toBeVisible();
    const errorAlert = page.getByRole('alert');
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText(/could not render diagram/i);
    await expect(errorAlert).toContainText(/syntax|parse|error/i);
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toHaveCount(0);
  });
});
