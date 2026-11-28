import 'dotenv/config';

function readPort(raw: string | undefined, fallback: number): number {
  const port = Number(raw);
  return Number.isInteger(port) && port > 0 ? port : fallback;
}

function stripTrailingSlash(value: string): string {
  return value.endsWith('/') ? value.slice(0, -1) : value;
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const port = readPort(process.env.PORT, 4000);

export const config = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port,
  // Used to build links back to the dashboard in MCP tool responses.
  publicUrl: stripTrailingSlash(process.env.PUBLIC_URL || `http://localhost:${port}`),
  // Optional. When set, MCP requests must send it as a bearer token or ?key= query param.
  mcpAccessKey: process.env.MCP_ACCESS_KEY?.trim() || null,
  // Only needed when the web app is served from a different origin (e.g. Vite dev server).
  corsOrigin: process.env.CORS_ORIGIN?.trim() || null,
} as const;
