import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import cors from 'cors';
import { Router, type RequestHandler } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';
import { mcpRateLimit } from '../middleware/rate-limit.js';
import { createMcpServer } from './server.js';

function jsonRpcError(code: number, message: string) {
  return { jsonrpc: '2.0', error: { code, message }, id: null };
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Optional shared-key protection. Claude's custom connector dialog only takes
 * a URL, so the key can travel as ?key=… as well as a bearer token.
 */
const requireAccessKey: RequestHandler = (req, res, next) => {
  const expected = config.mcpAccessKey;
  if (!expected) return next();

  const header = req.get('authorization') ?? '';
  const bearer = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  const fromQuery = typeof req.query.key === 'string' ? req.query.key : '';
  const provided = bearer || fromQuery;

  if (provided && safeEqual(provided, expected)) return next();
  res.status(401).json(jsonRpcError(-32001, 'Missing or invalid FollowUpDesk access key.'));
};

/**
 * Stateless Streamable HTTP: each POST gets its own server + transport, so
 * any instance can answer any request and nothing needs to live in memory
 * between calls. That suits a small host that may restart at any time.
 */
const handleMcpPost: RequestHandler = async (req, res) => {
  const server = createMcpServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  res.on('close', () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('[mcp] request failed:', error);
    if (!res.headersSent) res.status(500).json(jsonRpcError(-32603, 'Internal server error'));
  }
};

const methodNotAllowed: RequestHandler = (_req, res) => {
  res.status(405).set('Allow', 'POST').json(jsonRpcError(-32000, 'Method not allowed. This server is stateless; use POST.'));
};

export const mcpRouter = Router();

// Browser-based MCP clients (e.g. MCP Inspector) need CORS; Claude itself connects server-to-server.
mcpRouter.use(
  cors({
    origin: '*',
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Mcp-Session-Id', 'Mcp-Protocol-Version'],
    exposedHeaders: ['Mcp-Session-Id'],
  }),
);
mcpRouter.use(mcpRateLimit);
mcpRouter.post('/', requireAccessKey, handleMcpPost);
mcpRouter.get('/', methodNotAllowed);
mcpRouter.delete('/', methodNotAllowed);
