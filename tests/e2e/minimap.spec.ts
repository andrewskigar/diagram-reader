import { expect, test } from '@playwright/test';

const WIDE_SEQUENCE_MMD = `sequenceDiagram
  participant A as Edge Gateway
  participant B as Auth Service
  participant C as Orders API
  participant D as Inventory API
  participant E as Billing API
  participant F as Audit Ledger

  A->>B: Verify token
  B-->>A: Valid
  A->>C: Place order
  C->>D: Reserve stock
  D-->>C: Reserved
  C->>E: Capture payment
  E-->>C: Captured
  C->>F: Append audit event
  F-->>C: Ack
  C-->>A: 201 Created
`;

test.describe('Ticket 05: Interactive minimap synced to the canvas viewport', () => {
  test('toggles minimap visibility, syncs viewport rectangle on zoom, and navigates on click and drag', async ({
    page,
  }) => {
    await page.goto('/');

    await page.locator('input[type="file"]').setInputFiles({
      name: 'wide-sequence.mmd',
      mimeType: 'text/plain',
      buffer: Buffer.from(WIDE_SEQUENCE_MMD, 'utf-8'),
    });

    const stage = page.locator('[data-testid="diagram-stage"]');
    await expect(stage.locator('svg')).toBeVisible();

    const minimap = page.getByTestId('minimap');
    const indicator = page.getByTestId('minimap-viewport');
    await expect(minimap).toBeVisible();
    await expect(indicator).toBeVisible();

    // Zoom in significantly so viewport rectangle shrinks noticeably
    await page.keyboard.press('1');
    await page.keyboard.press('+');
    await page.keyboard.press('+');

    const zoomedIndicatorBefore = await indicator.boundingBox();
    const stageBefore = await stage.boundingBox();
    expect(zoomedIndicatorBefore).not.toBeNull();
    expect(stageBefore).not.toBeNull();
    if (!zoomedIndicatorBefore || !stageBefore) return;

    // Click near the right edge of the minimap -> main canvas pans left to bring right side into view
    const mapBox = await minimap.boundingBox();
    expect(mapBox).not.toBeNull();
    if (!mapBox) return;

    await page.mouse.click(mapBox.x + mapBox.width - 20, mapBox.y + mapBox.height / 2);

    const stageAfterClick = await stage.boundingBox();
    const indicatorAfterClick = await indicator.boundingBox();
    expect(stageAfterClick).not.toBeNull();
    expect(indicatorAfterClick).not.toBeNull();
    if (!stageAfterClick || !indicatorAfterClick) return;

    expect(Math.abs(stageAfterClick.x - stageBefore.x)).toBeGreaterThan(40);
    expect(indicatorAfterClick.x).toBeGreaterThan(zoomedIndicatorBefore.x);

    // Drag inside the minimap back toward the left edge -> main canvas pans right
    await page.mouse.move(mapBox.x + mapBox.width - 25, mapBox.y + mapBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(mapBox.x + 25, mapBox.y + mapBox.height / 2, { steps: 6 });
    await page.mouse.up();

    const stageAfterDrag = await stage.boundingBox();
    expect(stageAfterDrag).not.toBeNull();
    if (!stageAfterDrag) return;
    expect(stageAfterDrag.x).toBeGreaterThan(stageAfterClick.x + 40);

    // Toggle minimap off and back on via HUD button
    const toggleBtn = page.getByRole('button', { name: /toggle minimap/i });
    await toggleBtn.click();
    await expect(minimap).toHaveCount(0);

    await toggleBtn.click();
    await expect(minimap).toBeVisible();
  });
});
