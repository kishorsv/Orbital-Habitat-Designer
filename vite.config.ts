import { defineConfig, Plugin } from 'vite';
import express from 'express';
import { WebSocketServer } from 'ws';
import { apiRouter, setWebSocketServer } from './src/server/api.ts';

function fullstackPlugin(): Plugin {
  return {
    name: 'fullstack-express-api',
    configureServer(server) {
      const app = express();
      app.use(express.json({ limit: '10mb' }));
      app.use(express.urlencoded({ extended: true }));
      app.use(apiRouter);

      server.middlewares.use('/api', app);

      if (server.httpServer) {
        const wss = new WebSocketServer({ noServer: true });
        setWebSocketServer(wss);

        server.httpServer.on('upgrade', (req, socket, head) => {
          if (req.url === '/ws') {
            try {
              wss.handleUpgrade(req, socket, head, (ws) => {
                wss.emit('connection', ws, req);
              });
            } catch (err: any) {
              console.error(
                `[WS-UPGRADE-ERROR] Failed handling WebSocket upgrade on ${req.url}:`,
                err?.message || err,
                '\nStack:', err?.stack,
                '\nHeaders:', JSON.stringify(req.headers)
              );
              socket.destroy(err);
            }
          }
        });
      }
    },
  };
}

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  plugins: [fullstackPlugin()],
});
