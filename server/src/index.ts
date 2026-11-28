import { createApp } from './app.js';
import { config } from './config.js';
import { prisma } from './db/prisma.js';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`FollowUpDesk listening on port ${config.port}`);
  console.log(`  Dashboard: ${config.publicUrl}`);
  console.log(`  MCP:       ${config.publicUrl}/mcp${config.mcpAccessKey ? ' (access key required)' : ''}`);
});

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down.`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  // Don't hang forever on a stuck keep-alive connection.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
