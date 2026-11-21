import { expect, test as base } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    const externalRequests: string[] = [];

    page.on('request', (request) => {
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

    await use(page);

    expect(
      externalRequests,
      `Expected zero outbound requests leaving localhost, saw: ${externalRequests.join(', ')}`,
    ).toEqual([]);
  },
});

export { expect };
