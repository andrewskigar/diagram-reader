import {
  expect,
  test as base,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  type Download,
  type Locator,
  type Page,
} from '@playwright/test';

function attachOfflineGuard(context: BrowserContext): () => void {
  const externalRequests: string[] = [];

  context.on('request', (request) => {
    const url = request.url();
    if (url.startsWith('data:') || url.startsWith('blob:')) return;
    try {
      const { hostname } = new URL(url);
      if (hostname !== '127.0.0.1' && hostname !== 'localhost') {
        externalRequests.push(url);
      }
    } catch {
      externalRequests.push(url);
    }
  });

  return () => {
    expect(
      externalRequests,
      `Expected zero outbound requests leaving localhost, saw: ${externalRequests.join(', ')}`,
    ).toEqual([]);
  };
}

export const test = base.extend({
  context: async ({ context }, use) => {
    const assertOffline = attachOfflineGuard(context);
    await use(context);
    assertOffline();
  },
});

/** Runs an E2E callback inside an isolated BrowserContext with offline verification and guaranteed cleanup. */
export async function withOfflineContext(
  browser: Browser,
  options: BrowserContextOptions,
  run: (page: Page) => Promise<void>,
): Promise<void> {
  const context = await browser.newContext(options);
  const assertOffline = attachOfflineGuard(context);
  try {
    const page = await context.newPage();
    await run(page);
    assertOffline();
  } finally {
    await context.close();
  }
}

/** Uploads an in-memory Document through the accessible file input. */
export async function openDocumentFile(
  page: Page,
  name: string,
  content: string,
): Promise<void> {
  const mimeType = /\.(md|markdown)$/i.test(name)
    ? 'text/markdown'
    : 'text/plain';
  await page.getByLabel(/open mermaid document/i).setInputFiles({
    name,
    mimeType,
    buffer: Buffer.from(content, 'utf-8'),
  });
}

/** Returns a locator's bounding box, failing immediately if the element is detached or hidden. */
export async function requireBoundingBox(locator: Locator): Promise<{
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}> {
  const box = await locator.boundingBox();
  expect(box, 'Expected element to have a visible bounding box').not.toBeNull();
  if (!box) {
    throw new Error('Expected element to have a visible bounding box');
  }
  return box;
}

/** Returns the local filesystem path for a Playwright download, failing clearly if unavailable. */
export async function requireDownloadPath(download: Download): Promise<string> {
  const filePath = await download.path();
  expect(filePath, 'Expected downloaded artifact to have a local path').not.toBeNull();
  if (!filePath) {
    throw new Error('Expected downloaded artifact to have a local path');
  }
  return filePath;
}

export { expect };
