import {
  expect,
  openDocumentFile,
  requireBoundingBox,
  test,
} from './fixtures';

const TALL_SEQUENCE_MMD = `sequenceDiagram
  autonumber
  participant Web as Web Client
  participant Edge as API Gateway
  participant Auth as Auth Service
  participant Orders as Orders Service
  participant DB as Primary DB

  Web->>Edge: POST /orders
  Edge->>Auth: Validate JWT
  Auth-->>Edge: Claims OK
  Edge->>Orders: Create order
  Orders->>DB: BEGIN TX
  Orders->>DB: INSERT order
  Orders->>DB: INSERT line items
  Orders->>DB: COMMIT
  DB-->>Orders: Order #4812
  Orders-->>Edge: 201 Created
  Edge-->>Web: 201 Created
`;

const TWO_DIAGRAM_MD = `# First Diagram

\`\`\`mermaid
sequenceDiagram
  A->>B: First message
\`\`\`

# Second Diagram

\`\`\`mermaid
flowchart LR
  One --> Two --> Three --> Four --> Five
\`\`\`
`;

test.describe('Interactive viewport zoom, pan, Fit / 1:1, and shortcuts', () => {
  test('zooms via wheel and HUD controls, pans by dragging, and resets with Fit and 1:1', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'orders.mmd', TALL_SEQUENCE_MMD);

    const stage = page.locator('[data-testid="diagram-stage"]');
    await expect(stage.locator('svg')).toBeVisible();

    const zoomReadout = page.getByTestId('zoom-readout');
    await expect(zoomReadout).toBeVisible();

    // Reset to 1:1 via HUD button -> zoom readout becomes 100%
    await page.getByRole('button', { name: /reset zoom to 100%/i }).click();
    await expect(zoomReadout).toHaveText('100%');

    // Zoom in via HUD button and keyboard '+'
    await page.getByRole('button', { name: /zoom in/i }).click();
    await expect(zoomReadout).toHaveText('125%');

    await page.keyboard.press('+');
    await expect(zoomReadout).toHaveText('156%');

    // Zoom out via keyboard '-'
    await page.keyboard.press('-');
    await expect(zoomReadout).toHaveText('125%');

    // Wheel zoom toward cursor changes scale
    const canvas = page.getByTestId('viewport-canvas');
    const canvasBox = await requireBoundingBox(canvas);

    await page.mouse.move(
      canvasBox.x + canvasBox.width / 2,
      canvasBox.y + canvasBox.height / 2,
    );
    await page.mouse.wheel(0, -180);
    await expect(zoomReadout).not.toHaveText('125%');

    // Drag pan moves the diagram stage position cleanly
    const beforeDrag = await requireBoundingBox(stage);
    const startX = canvasBox.x + canvasBox.width / 2;
    const startY = canvasBox.y + canvasBox.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 120, startY + 75, { steps: 6 });
    await page.mouse.up();

    await expect
      .poll(async () => {
        const box = await requireBoundingBox(stage);
        return box.x - beforeDrag.x > 100 && box.y - beforeDrag.y > 55;
      })
      .toBe(true);

    // Keyboard '0' fits Diagram cleanly back inside the canvas
    await page.keyboard.press('0');
    await expect
      .poll(async () => {
        const box = await requireBoundingBox(stage);
        return (
          box.x >= canvasBox.x &&
          box.x + box.width <= canvasBox.x + canvasBox.width + 2
        );
      })
      .toBe(true);

    // Keyboard '1' resets to 100%
    await page.keyboard.press('1');
    await expect(zoomReadout).toHaveText('100%');
  });

  test('retains per-Diagram viewport state when switching Diagrams within a Document', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'two.md', TWO_DIAGRAM_MD);

    const stageSvg = page.locator('[data-testid="diagram-stage"] svg');
    await expect(stageSvg).toBeVisible();
    const zoomReadout = page.getByTestId('zoom-readout');

    // Set Diagram 1 to 125%
    await page.keyboard.press('1');
    await page.keyboard.press('+');
    await expect(zoomReadout).toHaveText('125%');

    // Switch to Diagram 2 and set it to 80%
    await page.keyboard.press(']');
    await expect(stageSvg).toContainText('Five');
    await page.keyboard.press('1');
    await page.keyboard.press('-');
    await expect(zoomReadout).toHaveText('80%');

    // Switch back to Diagram 1 -> restores 125%
    await page.keyboard.press('[');
    await expect(stageSvg).toContainText('First message');
    await expect(zoomReadout).toHaveText('125%');
  });

  test('opens Keyboard Shortcuts popover with ? and dismisses it with Escape', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'two.md', TWO_DIAGRAM_MD);
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toBeVisible();

    await page.keyboard.press('?');
    await expect(page.getByRole('dialog', { name: /keyboard shortcuts/i })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: /keyboard shortcuts/i })).toHaveCount(0);
  });
});
