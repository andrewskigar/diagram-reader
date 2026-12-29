import {
  expect,
  openDocumentFile,
  requireBoundingBox,
  test,
} from './fixtures';

const SEARCH_SEQUENCE_MMD = `sequenceDiagram
  autonumber
  participant Client as Web Client
  participant Gateway as API Gateway
  participant Ledger as Order Ledger

  Client->>Gateway: Create order<br/>request payload
  Gateway->>Ledger: Reserve inventory
  Ledger-->>Gateway: Inventory locked
  Gateway->>Ledger: Commit order record
  Ledger-->>Gateway: Order confirmed
  Gateway-->>Client: Order receipt ready
  Client->>Gateway: Fetch status
  Gateway->>Ledger: Query status
  Ledger-->>Gateway: Status active
  Gateway-->>Client: Status OK
`;

test.describe('In-diagram text search (Ctrl+F)', () => {
  test('opens and refocuses with Ctrl+F, counts all matches, and cycles with Enter / Shift+Enter', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'orders.mmd', SEARCH_SEQUENCE_MMD);
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toBeVisible();

    await page.keyboard.press('Control+f');
    const searchInput = page.getByRole('searchbox', { name: /search diagram/i });
    await expect(searchInput).toBeVisible();
    await expect(searchInput).toBeFocused();

    // "order" matches 2 mirrored "Order Ledger" participant boxes + 4 messages = 6
    await searchInput.fill('order');
    const countBadge = page.getByTestId('search-match-count');
    await expect(countBadge).toHaveText('1 / 6');
    await expect(page.getByTestId('search-highlight')).toHaveCount(6);
    await expect(
      page.locator('[data-testid="search-highlight"][data-active="true"]'),
    ).toHaveCount(1);

    // Blurring search and pressing Ctrl+F refocuses the open search input
    await page.getByRole('button', { name: /reset zoom to 100%/i }).click();
    await page.getByRole('button', { name: /zoom in/i }).click();
    await expect(searchInput).not.toBeFocused();
    await page.keyboard.press('Control+f');
    await expect(searchInput).toBeFocused();

    // Cycle forward with Enter -> active match centers vertically in the viewport
    const canvas = page.getByTestId('viewport-canvas');
    const canvasBox = await requireBoundingBox(canvas);
    const canvasCenterY = canvasBox.y + canvasBox.height / 2;

    await page.keyboard.press('Enter');
    await expect(countBadge).toHaveText('2 / 6');

    const activeHighlight = page.locator(
      '[data-testid="search-highlight"][data-active="true"]',
    );
    await expect
      .poll(async () => {
        const box = await requireBoundingBox(activeHighlight);
        return Math.abs(box.y + box.height / 2 - canvasCenterY);
      })
      .toBeLessThan(20);

    // Cycle backward with Shift+Enter -> returns to 1 / 6
    await page.keyboard.press('Shift+Enter');
    await expect(countBadge).toHaveText('1 / 6');
  });

  test('matches phrases wrapped across <br/> lines and reports 0 / 0 for non-matching queries', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'orders.mmd', SEARCH_SEQUENCE_MMD);
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toBeVisible();

    await page.keyboard.press('Control+f');
    const searchInput = page.getByRole('searchbox', { name: /search diagram/i });
    const countBadge = page.getByTestId('search-match-count');
    const highlights = page.getByTestId('search-highlight');

    await searchInput.fill('order request');
    await expect(countBadge).toHaveText('1 / 1');
    await expect(highlights).toHaveCount(1);

    await searchInput.fill('nonexistent-xyz');
    await expect(countBadge).toHaveText('0 / 0');
    await expect(highlights).toHaveCount(0);
  });

  test('does not replace the active Document when pasting inside the search input', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'orders.mmd', SEARCH_SEQUENCE_MMD);
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toBeVisible();

    await page.keyboard.press('Control+f');
    const searchInput = page.getByRole('searchbox', { name: /search diagram/i });

    await searchInput.evaluate((input) => {
      const dt = new DataTransfer();
      dt.setData('text/plain', 'sequenceDiagram\n  X->>Y: Should not load');
      const event = new ClipboardEvent('paste', {
        clipboardData: dt,
        bubbles: true,
        cancelable: true,
      });
      input.dispatchEvent(event);
    });

    await expect(page.getByText('orders.mmd')).toBeVisible();
  });

  test('closes on Escape, clears highlights, and restores focus to the canvas', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'orders.mmd', SEARCH_SEQUENCE_MMD);
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toBeVisible();

    await page.keyboard.press('Control+f');
    const searchInput = page.getByRole('searchbox', { name: /search diagram/i });

    await searchInput.fill('status');
    await expect(page.getByTestId('search-match-count')).toHaveText('1 / 4');
    await expect(page.getByTestId('search-highlight')).toHaveCount(4);

    await page.keyboard.press('Escape');
    await expect(searchInput).toHaveCount(0);
    await expect(page.getByTestId('search-highlight')).toHaveCount(0);
    await expect(page.getByTestId('viewport-canvas')).toBeFocused();
  });
});
