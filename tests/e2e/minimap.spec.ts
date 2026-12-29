import {
  expect,
  openDocumentFile,
  requireBoundingBox,
  test,
} from './fixtures';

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

test.describe('Interactive minimap synced to the canvas viewport', () => {
  test('syncs viewport rectangle on zoom and navigates the canvas on click and drag', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'wide-sequence.mmd', WIDE_SEQUENCE_MMD);

    const stage = page.locator('[data-testid="diagram-stage"]');
    await expect(stage.locator('svg')).toBeVisible();

    const minimap = page.getByTestId('minimap');
    const indicator = page.getByTestId('minimap-viewport');
    const zoomReadout = page.getByTestId('zoom-readout');
    await expect(minimap).toBeVisible();
    await expect(indicator).toBeVisible();

    // Zoom in to 156% and wait for readout before capturing baseline geometry
    await page.keyboard.press('1');
    await page.keyboard.press('+');
    await page.keyboard.press('+');
    await expect(zoomReadout).toHaveText('156%');

    const zoomedIndicatorBefore = await requireBoundingBox(indicator);
    const stageBefore = await requireBoundingBox(stage);
    const mapBox = await requireBoundingBox(minimap);

    // Click near the right edge of the minimap -> main canvas pans left
    await page.mouse.click(
      mapBox.x + mapBox.width - 20,
      mapBox.y + mapBox.height / 2,
    );

    await expect
      .poll(async () => {
        const nextStage = await requireBoundingBox(stage);
        const nextIndicator = await requireBoundingBox(indicator);
        return (
          Math.abs(nextStage.x - stageBefore.x) > 40 &&
          nextIndicator.x > zoomedIndicatorBefore.x
        );
      })
      .toBe(true);

    const stageAfterClick = await requireBoundingBox(stage);

    // Drag inside the minimap back toward the left edge -> main canvas pans right
    await page.mouse.move(
      mapBox.x + mapBox.width - 25,
      mapBox.y + mapBox.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(mapBox.x + 25, mapBox.y + mapBox.height / 2, {
      steps: 6,
    });
    await page.mouse.up();

    await expect
      .poll(async () => (await requireBoundingBox(stage)).x)
      .toBeGreaterThan(stageAfterClick.x + 40);
  });

  test('toggles minimap visibility via HUD button and M keyboard shortcut', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'wide-sequence.mmd', WIDE_SEQUENCE_MMD);

    const minimap = page.getByTestId('minimap');
    await expect(minimap).toBeVisible();

    const toggleBtn = page.getByRole('button', { name: /toggle minimap/i });
    await toggleBtn.click();
    await expect(minimap).toHaveCount(0);

    await toggleBtn.click();
    await expect(minimap).toBeVisible();

    await page.keyboard.press('m');
    await expect(minimap).toHaveCount(0);

    await page.keyboard.press('M');
    await expect(minimap).toBeVisible();
  });
});
