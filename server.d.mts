import type { Server } from 'node:http';

export interface AppServerOptions {
  distDir?: string;
}

export function createAppServer(options?: AppServerOptions): Server;
