import { expect, test } from '@playwright/test';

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

test.describe('Ticket 03: Interactive viewport zoom, pan, Fit / 1:1, and shortcuts', () => {
  test('zooms via wheel and HUD controls, pans by dragging, and resets with Fit and 1:1', async ({
    page,
  }) => {
    await page.goto('/');

    await page.locator('input[type="file"]').setInputFiles({
      name: 'orders.mmd',
      mimeType: 'text/plain',
      buffer: Buffer.from(TALL_SEQUENCE_MMD, 'utf-8'),
    });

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
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    if (!canvasBox) return;

    await page.mouse.move(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);
    await page.mouse.wheel(0, -180);
    await expect(zoomReadout).not.toHaveText('125%');

    // Drag pan moves the diagram stage position cleanly
    const beforeDrag = await stage.boundingBox();
    expect(beforeDrag).not.toBeNull();
    if (!beforeDrag) return;

    const startX = canvasBox.x + canvasBox.width / 2;
    const startY = canvasBox.y + canvasBox.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 120, startY + 75, { steps: 6 });
    await page.mouse.up();

    const afterDrag = await stage.boundingBox();
    expect(afterDrag).not.toBeNull();
    if (!afterDrag) return;

    expect(afterDrag.x - beforeDrag.x).toBeGreaterThan(100);
    expect(afterDrag.y - beforeDrag.y).toBeGreaterThan(55);

    // Keyboard '0' fits Diagram cleanly back inside the canvas
    await page.keyboard.press('0');
    const fittedBox = await stage.boundingBox();
    expect(fittedBox).not.toBeNull();
    if (!fittedBox) return;

    expect(fittedBox.x).toBeGreaterThanOrEqual(canvasBox.x);
    expect(fittedBox.x + fittedBox.width).toBeLessThanOrEqual(canvasBox.x + canvasBox.width + 2);

    // Keyboard '1' resets to 100%
    await page.keyboard.press('1');
    await expect(zoomReadout).toHaveText('100%');
  });

  test('retains per-Diagram viewport state within a Document and opens Keyboard Shortcuts with ?', async ({
    page,
  }) => {
    await page.goto('/');

    await page.locator('input[type="file"]').setInputFiles({
      name: 'two.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from(TWO_DIAGRAM_MD, 'utf-8'),
    });

    await expect(page.locator('[data-testid="diagram-stage"] svg')).toBeVisible();
    const zoomReadout = page.getByTestId('zoom-readout');

    // Set Diagram 1 to 100% then zoom in once -> 125%
    await page.keyboard.press('1');
    await page.keyboard.press('+');
    await expect(zoomReadout).toHaveText('125%');

    // Switch to Diagram 2 -> auto-fits (not 125% or set to 1:1 then zoom out)
    await page.keyboard.press(']');
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toContainText('Five');
    await page.keyboard.press('1');
    await page.keyboard.press('-');
    await expect(zoomReadout).toHaveText('80%');

    // Switch back to Diagram 1 -> restores 125%!
    await page.keyboard.press('[');
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toContainText('First message');
    await expect(zoomReadout).toHaveText('125%');

    // Toggle shortcuts popover via '?' and dismiss with Escape
    await page.keyboard.press('?');
    await expect(page.getByRole('dialog', { name: /keyboard shortcuts/i })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: /keyboard shortcuts/i })).toHaveCount(0);
  });
});
