import { expect, test } from './fixtures';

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

test.describe('Ticket 07: In-diagram text search (Ctrl+F)', () => {
  test('opens and refocuses with Ctrl+F, matches wrapped labels, cycles matches, and restores canvas focus on Escape', async ({
    page,
  }) => {
    await page.goto('/');

    await page.locator('input[type="file"]').setInputFiles({
      name: 'orders.mmd',
      mimeType: 'text/plain',
      buffer: Buffer.from(SEARCH_SEQUENCE_MMD, 'utf-8'),
    });

    await expect(page.locator('[data-testid="diagram-stage"] svg')).toBeVisible();

    // Open search with Ctrl+F
    await page.keyboard.press('Control+f');
    const searchInput = page.getByRole('searchbox', { name: /search diagram/i });
    await expect(searchInput).toBeVisible();
    await expect(searchInput).toBeFocused();

    // Typing a query highlights all case-insensitive matches and reports current / total
    await searchInput.fill('order');
    const countBadge = page.getByTestId('search-match-count');
    await expect(countBadge).toContainText(/^1 \/ [4-9]/);

    const highlights = page.getByTestId('search-highlight');
    const totalHighlights = await highlights.count();
    expect(totalHighlights).toBeGreaterThanOrEqual(4);
    await expect(page.locator('[data-testid="search-highlight"][data-active="true"]')).toHaveCount(1);

    // Clicking canvas blurs search; pressing Ctrl+F again refocuses the open search input
    await page.getByRole('button', { name: /reset zoom to 100%/i }).click();
    await page.getByRole('button', { name: /zoom in/i }).click();
    await expect(searchInput).not.toBeFocused();
    await page.keyboard.press('Control+f');
    await expect(searchInput).toBeFocused();

    // Cycle forward with Enter -> index advances to 2 / N and active match centers near viewport center
    const canvas = page.getByTestId('viewport-canvas');
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    if (!canvasBox) return;

    await page.keyboard.press('Enter');
    await expect(countBadge).toHaveText(`2 / ${totalHighlights}`);

    const activeBox = await page
      .locator('[data-testid="search-highlight"][data-active="true"]')
      .boundingBox();
    expect(activeBox).not.toBeNull();
    if (!activeBox) return;

    const activeCenterY = activeBox.y + activeBox.height / 2;
    const canvasCenterY = canvasBox.y + canvasBox.height / 2;
    expect(Math.abs(activeCenterY - canvasCenterY)).toBeLessThan(20);

    // Cycle backward with Shift+Enter -> returns to 1 / N
    await page.keyboard.press('Shift+Enter');
    await expect(countBadge).toHaveText(`1 / ${totalHighlights}`);

    // Matches phrases wrapped across <br/> / multiple <tspan> nodes
    await searchInput.fill('order request');
    await expect(countBadge).toHaveText('1 / 1');
    await expect(highlights).toHaveCount(1);

    // Non-matching query displays 0 / 0 and removes highlights
    await searchInput.fill('nonexistent-xyz');
    await expect(countBadge).toHaveText('0 / 0');
    await expect(highlights).toHaveCount(0);

    // Pasting while focused inside search input does NOT replace the active Document
    await searchInput.fill('');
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

    // Escape closes search, clears highlights, and restores focus to canvas
    await searchInput.fill('status');
    await expect(countBadge).toContainText(/^1 \/ [2-9]/);
    await page.keyboard.press('Escape');
    await expect(searchInput).toHaveCount(0);
    await expect(highlights).toHaveCount(0);
    await expect(canvas).toBeFocused();
  });
});
