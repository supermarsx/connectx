import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { get } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

// Exercise emitted JavaScript with Node's TypeScript support disabled, outside
// the project cwd. All sockets are loopback-only and all data is disposable.
function run(entry, cwd, env) {
  const memoryFlags = process.execArgv.filter((arg) => /^--(?:jitless$|max-(?:old|semi)-space-size=\d+$)/.test(arg));
  const child = spawn(process.execPath, [...memoryFlags, "--no-experimental-strip-types", fileURLToPath(new URL(`../${entry}`, import.meta.url))], {
    cwd, env: { ...process.env, ...env, NODE_OPTIONS: "" }, stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  for (const stream of [child.stdout, child.stderr]) {
    stream.on("data", (data) => { output = (output + data).slice(-20000); });
  }
  const exited = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code, signal) => resolve({ code, signal }));
  });
  async function waitFor(pattern) {
    for (let attempt = 0; attempt < 160; attempt++) {
      const match = pattern.exec(output);
      if (match) return match;
      if (child.exitCode !== null || child.signalCode !== null) {
        const { code, signal } = await exited;
        assert.fail(`${entry} exited (${signal ?? code}) before ${pattern}\n${output}`);
      }
      await sleep(50);
    }
    assert.fail(`${entry} did not emit ${pattern}\n${output}`);
  }
  async function stop() {
    if (child.exitCode !== null || child.signalCode !== null) return exited;
    child.kill("SIGTERM");
    const timer = setTimeout(() => child.kill("SIGKILL"), 3000);
    try { return await exited; } finally { clearTimeout(timer); }
  }
  return { waitFor, stop, exited };
}

function readHealth(url) {
  return new Promise((resolve, reject) => {
    const request = get(url, { signal: AbortSignal.timeout(3000) }, async (response) => {
      try {
        let body = "";
        response.setEncoding("utf8");
        for await (const chunk of response) body += chunk;
        resolve({ status: response.statusCode, json: JSON.parse(body) });
      } catch (error) { reject(error); }
    });
    request.once("error", reject);
  });
}

test("compiled server starts on SQLite and authenticates a real compiled bot", { timeout: 25000 }, async () => {
  const scratch = await mkdtemp(join(tmpdir(), "connectx-smoke-"));
  const env = {
    NODE_ENV: "production", DB_PROVIDER: "sqlite", SQLITE_PATH: join(scratch, "game.db"),
    HOST: "127.0.0.1", PORT: "0", BOT_HEALTH_PORT: "0", BOT_SERVICE_ENABLED: "true",
    BOT_SERVICE_SECRET: randomUUID(), JWT_SECRET: randomUUID(), MAX_CONCURRENT_BOTS: "2",
  };
  const server = run("server/dist/index.js", scratch, env);
  let bot;
  try {
    const [, port] = await server.waitFor(/ConnectX server listening on port (\d+)/);
    const url = `http://127.0.0.1:${port}`;
    const response = await readHealth(`${url}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(response.json, {
      status: "ok", checks: { server: "ok", database: "ok", cache: "ok" },
    });
    bot = run("bot-service/dist/index.js", scratch, { ...env, GAME_SERVER_URL: url });
    const [, healthPort] = await bot.waitFor(/listening on :(\d+)\/health/);
    await server.waitFor(/Bot service ready — max 2 concurrent bots/);
    const botHealth = await readHealth(`http://127.0.0.1:${healthPort}/health`);
    assert.equal(botHealth.status, 200);
    assert.equal(botHealth.json.activeBots, 0);
  } finally {
    try { await bot?.stop(); } finally {
      await server.stop();
      await rm(scratch, { recursive: true, force: true });
    }
  }
});

test("the production bot refuses to start without an explicit secret", { timeout: 5000 }, async () => {
  const scratch = await mkdtemp(join(tmpdir(), "connectx-smoke-bot-"));
  const bot = run("bot-service/dist/index.js", scratch, { NODE_ENV: "production", BOT_SERVICE_SECRET: "" });
  try {
    await bot.waitFor(/BOT_SERVICE_SECRET must be set outside development or test/);
    assert.equal((await bot.exited).code, 1);
  } finally {
    await bot.stop();
    await rm(scratch, { recursive: true, force: true });
  }
});
