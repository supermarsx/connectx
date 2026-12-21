import http from "node:http";
import { botManager } from "./botManager.js";
import { config } from "./config.js";

let server: http.Server | null = null;

export function startHealthServer(port = config.HEALTH_PORT): void {
  server = http.createServer((req, res) => {
    if (req.url === "/health" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "ok",
          activeBots: botManager.activeBotCount,
          activeMatches: botManager.activeMatchCount,
          uptime: process.uptime(),
        }),
      );
    } else {
      res.writeHead(404);
      res.end();
    }
  });

  const listener = server;
  listener.listen(port, config.HOST, () => {
    const address = listener.address();
    const listeningPort = typeof address === "object" && address ? address.port : port;
    console.log(`[health] Health endpoint listening on :${listeningPort}/health`);
  });
}

export function stopHealthServer(): void {
  server?.close();
}
