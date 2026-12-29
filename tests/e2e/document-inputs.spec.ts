import { expect, openDocumentFile, test } from './fixtures';

const MULTI_DIAGRAM_MD = `# System Spec

Introductory prose that must not appear on screen.

## Auth Handshake

\`\`\`mermaid
sequenceDiagram
  Client->>Gateway: Request token
  Gateway-->>Client: Access token
\`\`\`

Some prose between diagrams.

## Broken Draft

\`\`\`mermaid
sequenceDiagram
  Client->>: broken arrow
  end end
\`\`\`

## Order Pipeline

~~~mermaid
flowchart LR
  Created --> Paid --> Shipped
~~~
`;

const ZERO_DIAGRAM_MD = `# Release Notes

Just plain markdown with a JSON snippet:

\`\`\`json
{ "version": "1.0.0" }
\`\`\`
`;

const PASTED_MMD = `sequenceDiagram
  Browser->>Worker: Render SVG
  Worker-->>Browser: SVG markup
`;

test.describe('Document inputs and multi-Diagram Markdown', () => {
  test('opens a multi-Diagram .md Document, switches Diagrams via click and keyboard, and isolates syntax errors', async ({
    page,
  }) => {
    await page.goto('/');

    await openDocumentFile(page, 'system-spec.md', MULTI_DIAGRAM_MD);

    await expect(page.getByText('system-spec.md')).toBeVisible();

    // First Diagram ("Auth Handshake") renders cleanly, prose is ignored
    const stage = page.locator('[data-testid="diagram-stage"] svg');
    await expect(stage).toBeVisible();
    await expect(stage).toContainText('Request token');
    await expect(page.getByText('Introductory prose that must not appear')).toHaveCount(0);

    // Switcher shows all 3 extracted Diagrams named from preceding headings
    const switcher = page.getByRole('navigation', { name: /diagrams/i });
    await expect(switcher).toBeVisible();
    await expect(switcher.getByRole('button', { name: 'Auth Handshake' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await expect(switcher.getByRole('button', { name: 'Broken Draft' })).toBeVisible();
    await expect(switcher.getByRole('button', { name: 'Order Pipeline' })).toBeVisible();

    // Switch via keyboard `]` to Broken Draft -> isolated syntax error
    await page.keyboard.press(']');
    await expect(page.getByRole('alert')).toContainText(/could not render diagram/i);
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toHaveCount(0);

    // Switch via Alt+ArrowRight to Order Pipeline -> renders cleanly despite broken sibling
    await page.keyboard.press('Alt+ArrowRight');
    await expect(stage).toBeVisible();
    await expect(stage).toContainText('Shipped');
    await expect(switcher.getByRole('button', { name: 'Order Pipeline' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    // Switch back via click to Auth Handshake
    await switcher.getByRole('button', { name: 'Auth Handshake' }).click();
    await expect(stage).toContainText('Request token');
  });

  test('shows No Mermaid diagrams found notice and preserves the active Document', async ({
    page,
  }) => {
    await page.goto('/');

    await openDocumentFile(page, 'valid.mmd', PASTED_MMD);

    const stage = page.locator('[data-testid="diagram-stage"] svg');
    await expect(stage).toContainText('Render SVG');
    await expect(page.getByRole('navigation', { name: /diagrams/i })).toHaveCount(0);

    await openDocumentFile(page, 'release-notes.md', ZERO_DIAGRAM_MD);

    await expect(page.getByRole('status')).toContainText(/no mermaid diagrams found/i);
    await expect(page.getByText('valid.mmd')).toBeVisible();
    await expect(stage).toContainText('Render SVG');
  });

  test('shows an empty-Document notice and preserves the active Document', async ({
    page,
  }) => {
    await page.goto('/');

    await openDocumentFile(page, 'valid.mmd', PASTED_MMD);
    const stage = page.locator('[data-testid="diagram-stage"] svg');
    await expect(stage).toContainText('Render SVG');

    await openDocumentFile(page, 'blank.mmd', '   \n\t  ');

    await expect(page.getByRole('status')).toContainText(/selected document is empty/i);
    await expect(page.getByText('valid.mmd')).toBeVisible();
    await expect(stage).toContainText('Render SVG');
  });

  test('opens a Document via window drag-and-drop with drop overlay feedback', async ({
    page,
  }) => {
    await page.goto('/');

    const dataTransfer = await page.evaluateHandle((content) => {
      const dt = new DataTransfer();
      const file = new File([content], 'dropped-spec.md', { type: 'text/markdown' });
      dt.items.add(file);
      return dt;
    }, MULTI_DIAGRAM_MD);

    await page.dispatchEvent('main', 'dragenter', { dataTransfer });
    await page.dispatchEvent('main', 'dragover', { dataTransfer });
    await expect(page.getByText(/drop document to open/i)).toBeVisible();

    await page.dispatchEvent('main', 'drop', { dataTransfer });
    await expect(page.getByText(/drop document to open/i)).toHaveCount(0);
    await expect(page.getByText('dropped-spec.md')).toBeVisible();
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toContainText('Request token');
  });

  test('opens a Document via global paste event', async ({ page }) => {
    await page.goto('/');

    await page.evaluate((text) => {
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      const event = new ClipboardEvent('paste', {
        clipboardData: dt,
        bubbles: true,
        cancelable: true,
      });
      window.dispatchEvent(event);
    }, PASTED_MMD);

    await expect(page.getByText('Pasted Document')).toBeVisible();
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toContainText('Render SVG');
  });

  test('opens a multi-Diagram Document via the Paste dialog', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /^paste$/i }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('textbox').fill(MULTI_DIAGRAM_MD);
    await dialog.getByRole('button', { name: /open document/i }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toContainText('Request token');
    await expect(page.getByRole('navigation', { name: /diagrams/i })).toBeVisible();
  });
});
