import { expect, test } from './fixtures';

const TALL_SEQUENCE_MMD = `sequenceDiagram
  autonumber
  actor Client as Web Client
  participant Gateway as API Gateway
  participant Auth as Auth Service
  participant Ledger@{ "type": "database", "alias": "Order Ledger" }

  Client->>Gateway: Step 1 - Start session
  Gateway->>Auth: Step 2 - Verify token
  Auth-->>Gateway: Step 3 - Token OK
  Gateway->>Ledger: Step 4 - Reserve order
  Ledger-->>Gateway: Step 5 - Reserved
  Gateway-->>Client: Step 6 - Session ready
  Client->>Gateway: Step 7 - Submit items
  Gateway->>Ledger: Step 8 - Validate stock
  Ledger-->>Gateway: Step 9 - Stock OK
  Gateway->>Auth: Step 10 - Check scope
  Auth-->>Gateway: Step 11 - Scope OK
  Gateway->>Ledger: Step 12 - Commit order
  Ledger-->>Gateway: Step 13 - Committed
  Gateway-->>Client: Step 14 - Confirmed
  Client->>Gateway: Step 15 - Fetch receipt
  Gateway->>Ledger: Step 16 - Load receipt
  Ledger-->>Gateway: Step 17 - Receipt data
  Gateway-->>Client: Step 18 - Receipt rendered
`;

const FLOWCHART_MMD = `flowchart TD
  A[Start] --> B[Validate]
  B --> C[Process]
  C --> D[Store]
  D --> E[Notify]
  E --> F[Audit]
  F --> G[Done]
`;

test.describe('Ticket 06: Sticky participant headers for tall sequence Diagrams', () => {
  test('pins participant, actor, and database headers aligned with lifelines and hides when back at top', async ({
    page,
  }) => {
    await page.goto('/');

    await page.locator('input[type="file"]').setInputFiles({
      name: 'tall-sequence.mmd',
      mimeType: 'text/plain',
      buffer: Buffer.from(TALL_SEQUENCE_MMD, 'utf-8'),
    });

    const stageSvg = page.locator('[data-testid="diagram-stage"] svg');
    await expect(stageSvg).toBeVisible();

    const stickyStrip = page.getByTestId('sticky-participant-headers');

    // Initially fitted cleanly in view -> top actors visible -> no sticky header strip
    await expect(stickyStrip).toHaveCount(0);

    // Reset to 1:1 (top-aligned, top actors still visible) -> still hidden
    await page.keyboard.press('1');
    await expect(stickyStrip).toHaveCount(0);

    // Zoom in and drag canvas upward significantly so top participant boxes scroll above the top edge
    await page.keyboard.press('+');
    await page.keyboard.press('+');

    const canvas = page.getByTestId('viewport-canvas');
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    if (!canvasBox) return;

    const cx = canvasBox.x + canvasBox.width / 2;
    const cy = canvasBox.y + canvasBox.height / 2;

    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - 360, { steps: 10 });
    await page.mouse.up();

    // Sticky participant headers appear for ALL participant types (actor, participant, database)
    await expect(stickyStrip).toBeVisible();
    const headers = stickyStrip.getByTestId('sticky-participant-header');
    await expect(headers).toHaveCount(4);

    for (const label of ['Web Client', 'API Gateway', 'Auth Service', 'Order Ledger']) {
      await expect(headers.filter({ hasText: label })).toBeVisible();
    }

    // Verify horizontal alignment between sticky headers and their matching top participant boxes
    for (const actor of [
      { name: 'Gateway', label: 'API Gateway' },
      { name: 'Auth', label: 'Auth Service' },
    ]) {
      const stickyBox = await headers.filter({ hasText: actor.label }).boundingBox();
      const topActorRect = await stageSvg
        .locator(`rect.actor-top[name="${actor.name}"]`)
        .boundingBox();
      expect(stickyBox).not.toBeNull();
      expect(topActorRect).not.toBeNull();
      if (!stickyBox || !topActorRect) return;

      const stickyCenterX = stickyBox.x + stickyBox.width / 2;
      const actorCenterX = topActorRect.x + topActorRect.width / 2;
      expect(Math.abs(stickyCenterX - actorCenterX)).toBeLessThan(2);
    }

    // Fit back to screen -> top actors return into view -> sticky headers disappear
    await page.keyboard.press('0');
    await expect(stickyStrip).toHaveCount(0);
  });

  test('never displays sticky headers on non-sequence Mermaid Diagrams', async ({ page }) => {
    await page.goto('/');

    await page.locator('input[type="file"]').setInputFiles({
      name: 'flow.mmd',
      mimeType: 'text/plain',
      buffer: Buffer.from(FLOWCHART_MMD, 'utf-8'),
    });

    await expect(page.locator('[data-testid="diagram-stage"] svg')).toBeVisible();

    await page.keyboard.press('1');
    await page.keyboard.press('+');
    await page.keyboard.press('+');

    const canvas = page.getByTestId('viewport-canvas');
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    if (!canvasBox) return;

    await page.mouse.move(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      canvasBox.x + canvasBox.width / 2,
      canvasBox.y + canvasBox.height / 2 - 300,
      { steps: 8 },
    );
    await page.mouse.up();

    await expect(page.getByTestId('sticky-participant-headers')).toHaveCount(0);
  });
});
