import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

const gzipAsync = promisify(gzip);

const DEFAULT_DIST_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  'dist',
);

const GZIP_MIN_LENGTH = 1024;

const SECURITY_HEADERS = Object.freeze({
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self';",
});

const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'application/javascript; charset=utf-8'],
  ['.mjs', 'application/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.ico', 'image/x-icon'],
  ['.woff2', 'font/woff2'],
  ['.woff', 'font/woff'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
]);

const COMPRESSIBLE_EXTENSIONS = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.svg',
  '.txt',
  '.map',
]);

function isInsideDir(baseDir, candidatePath) {
  const relative = path.relative(baseDir, candidatePath);
  return (
    relative === '' ||
    (!relative.startsWith('..') && !path.isAbsolute(relative))
  );
}

function acceptsGzip(acceptEncodingHeader) {
  if (typeof acceptEncodingHeader !== 'string') {
    return false;
  }
  return /\bgzip\b/i.test(acceptEncodingHeader);
}

async function resolveExistingFile(filePath) {
  try {
    const info = await stat(filePath);
    if (info.isFile()) {
      return filePath;
    }
    if (info.isDirectory()) {
      const indexFile = path.join(filePath, 'index.html');
      const indexInfo = await stat(indexFile);
      if (indexInfo.isFile()) {
        return indexFile;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function writeTextError(res, statusCode, message, extraHeaders = {}) {
  const body = Buffer.from(`${message}\n`, 'utf8');
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    ...extraHeaders,
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': String(body.length),
  });
  res.end(body);
}

export function createAppServer({ distDir = DEFAULT_DIST_DIR } = {}) {
  const resolvedDistDir = path.resolve(distDir);
  const indexHtmlPath = path.join(resolvedDistDir, 'index.html');

  return createServer(async (req, res) => {
    try {
      const method = req.method ?? 'GET';
      if (method !== 'GET' && method !== 'HEAD') {
        writeTextError(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
        return;
      }

      const rawUrl = req.url ?? '/';
      if (rawUrl.includes('\\')) {
        writeTextError(res, 400, 'Bad Request');
        return;
      }

      let rawPathname;
      try {
        const parsedUrl = new URL(rawUrl, 'http://localhost');
        rawPathname = decodeURIComponent(parsedUrl.pathname);
      } catch {
        writeTextError(res, 400, 'Bad Request');
        return;
      }

      if (rawPathname.includes('\0') || rawPathname.includes('\\')) {
        writeTextError(res, 400, 'Bad Request');
        return;
      }

      const normalizedPathname = path.posix.normalize(rawPathname);
      const relativePath = normalizedPathname.replace(/^\/+/, '');
      const candidatePath = path.resolve(resolvedDistDir, relativePath);

      if (!isInsideDir(resolvedDistDir, candidatePath)) {
        writeTextError(res, 403, 'Forbidden');
        return;
      }

      const isAssetRequest =
        normalizedPathname === '/assets' ||
        normalizedPathname.startsWith('/assets/');

      let targetFile = await resolveExistingFile(candidatePath);
      if (!targetFile) {
        if (isAssetRequest) {
          writeTextError(res, 404, 'Not Found');
          return;
        }
        targetFile = await resolveExistingFile(indexHtmlPath);
      }

      if (!targetFile || !isInsideDir(resolvedDistDir, targetFile)) {
        writeTextError(res, 404, 'Not Found');
        return;
      }

      const ext = path.extname(targetFile).toLowerCase();
      const contentType = MIME_TYPES.get(ext) ?? 'application/octet-stream';
      const isImmutableAsset =
        isAssetRequest && targetFile !== indexHtmlPath;
      const cacheControl = isImmutableAsset
        ? 'public, max-age=31536000, immutable'
        : 'no-cache';

      const rawBody = await readFile(targetFile);
      const compressible = COMPRESSIBLE_EXTENSIONS.has(ext);
      const shouldGzip =
        compressible &&
        rawBody.length >= GZIP_MIN_LENGTH &&
        acceptsGzip(req.headers['accept-encoding']);

      const body = shouldGzip ? await gzipAsync(rawBody) : rawBody;

      const headers = {
        ...SECURITY_HEADERS,
        'Content-Type': contentType,
        'Cache-Control': cacheControl,
        'Content-Length': String(body.length),
      };

      if (compressible) {
        headers['Vary'] = 'Accept-Encoding';
      }
      if (shouldGzip) {
        headers['Content-Encoding'] = 'gzip';
      }

      res.writeHead(200, headers);
      if (method === 'HEAD') {
        res.end();
        return;
      }
      res.end(body);
    } catch (error) {
      console.error('Unhandled request error:', error);
      if (!res.headersSent) {
        writeTextError(res, 500, 'Internal Server Error');
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });
}

function isMainModule() {
  if (!process.argv[1]) {
    return false;
  }
  return pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
}

if (isMainModule()) {
  const indexPath = path.join(DEFAULT_DIST_DIR, 'index.html');
  if (!existsSync(indexPath)) {
    console.error(
      `Missing built app at ${indexPath}. Run "npm run build" before starting the server.`,
    );
    process.exit(1);
  }

  const host = process.env.HOST || '0.0.0.0';
  const port = Number.parseInt(process.env.PORT ?? '8080', 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error(`Invalid PORT value: ${process.env.PORT}`);
    process.exit(1);
  }

  const server = createAppServer({ distDir: DEFAULT_DIST_DIR });
  server.listen(port, host, () => {
    console.log(`diagram-reader listening on http://${host}:${port}`);
  });

  const shutdown = (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close((error) => {
      if (error) {
        console.error('Error closing server:', error);
        process.exit(1);
      }
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
