import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createAppServer } from '../../server.mjs';

describe('createAppServer', () => {
  let tempRoot: string;
  let distDir: string;
  let baseUrl: string;
  let closeServer: () => Promise<void>;

  beforeEach(async () => {
    tempRoot = await mkdtemp(path.join(os.tmpdir(), 'diagram-reader-server-'));
    distDir = path.join(tempRoot, 'dist');
    await mkdir(path.join(distDir, 'assets'), { recursive: true });
    await writeFile(path.join(tempRoot, 'secret.txt'), 'top-secret', 'utf8');
    await writeFile(
      path.join(distDir, 'index.html'),
      '<!doctype html><html><body>Diagram Reader</body></html>',
      'utf8',
    );
    await writeFile(
      path.join(distDir, 'assets', 'app-abc123.js'),
      `console.log("${'x'.repeat(2048)}");`,
      'utf8',
    );
    await writeFile(
      path.join(distDir, 'assets', 'font.woff2'),
      Buffer.from('fake-woff2-bytes'),
    );

    const server = createAppServer({ distDir });
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
    closeServer = () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
  });

  afterEach(async () => {
    await closeServer();
    await rm(tempRoot, { recursive: true, force: true });
  });

  it('serves index.html at / with security headers and no-cache', async () => {
    const res = await fetch(`${baseUrl}/`);
    const body = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(res.headers.get('cache-control')).toBe('no-cache');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
    expect(body).toContain('Diagram Reader');
  });

  it('falls back to index.html for unknown non-asset SPA routes', async () => {
    const res = await fetch(`${baseUrl}/viewer/demo`);
    const body = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(body).toContain('Diagram Reader');
  });

  it('serves static assets with immutable caching and proper MIME types', async () => {
    const res = await fetch(`${baseUrl}/assets/font.woff2`);

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('font/woff2');
    expect(res.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('returns 404 for missing files under /assets/ instead of falling back to index.html', async () => {
    const res = await fetch(`${baseUrl}/assets/missing-chunk.js`);

    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });

  it('gzips compressible responses at or above 1024 bytes when accepted', async () => {
    const http = await import('node:http');
    const result = await new Promise<{
      statusCode: number | undefined;
      headers: Record<string, string | string[] | undefined>;
      body: Buffer;
    }>((resolve, reject) => {
      const req = http.get(
        `${baseUrl}/assets/app-abc123.js`,
        { headers: { 'Accept-Encoding': 'gzip' } },
        (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () =>
            resolve({
              statusCode: res.statusCode,
              headers: res.headers,
              body: Buffer.concat(chunks),
            }),
          );
        },
      );
      req.on('error', reject);
    });

    expect(result.statusCode).toBe(200);
    expect(result.headers['content-encoding']).toBe('gzip');
    expect(result.headers['vary']).toBe('Accept-Encoding');
    expect(result.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    expect(gunzipSync(result.body).toString('utf8')).toContain('console.log');
  });

  it('supports HEAD requests with headers and an empty body', async () => {
    const res = await fetch(`${baseUrl}/`, { method: 'HEAD' });
    const body = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(Number(res.headers.get('content-length'))).toBeGreaterThan(0);
    expect(body).toBe('');
  });

  it('rejects non-GET/HEAD methods with 405', async () => {
    const res = await fetch(`${baseUrl}/`, { method: 'POST' });

    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('GET, HEAD');
  });

  it('blocks path traversal attempts and malformed URL encodings', async () => {
    const http = await import('node:http');
    const rawRequest = (rawPath: string) =>
      new Promise<{ statusCode: number | undefined; body: string }>((resolve, reject) => {
        const parsed = new URL(baseUrl);
        const req = http.request(
          {
            hostname: parsed.hostname,
            port: parsed.port,
            path: rawPath,
            method: 'GET',
          },
          (res) => {
            const chunks: Buffer[] = [];
            res.on('data', (chunk: Buffer) => chunks.push(chunk));
            res.on('end', () =>
              resolve({
                statusCode: res.statusCode,
                body: Buffer.concat(chunks).toString('utf8'),
              }),
            );
          },
        );
        req.on('error', reject);
        req.end();
      });

    const encodedTraversal = await rawRequest('/%2e%2e/secret.txt');
    expect(encodedTraversal.body).not.toContain('top-secret');

    const backslashTraversal = await rawRequest('/..\\secret.txt');
    expect(backslashTraversal.statusCode).toBe(400);
    expect(backslashTraversal.body).not.toContain('top-secret');

    const encodedBackslash = await rawRequest('/..%5csecret.txt');
    expect(encodedBackslash.statusCode).toBe(400);
    expect(encodedBackslash.body).not.toContain('top-secret');

    const badEncoding = await rawRequest('/%E0%A4%A');
    expect(badEncoding.statusCode).toBe(400);
  });
});
