import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { open } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = fileURLToPath(new URL("../", import.meta.url));
const url = new URL("http://localhost:5190/");
const run = promisify(execFile);
const require = createRequire(import.meta.url);

async function gameIsReady() {
  const response = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(1500),
  }).catch(() => null);
  if (!response) return false;

  if (response.ok && (await response.text()).includes("<title>Codew Valley</title>")) {
    return true;
  }

  throw new Error(`Another page is using ${url}. Close its server and try again.`);
}

async function startGame() {
  let vite;
  try {
    vite = join(dirname(require.resolve("vite/package.json")), "bin", "vite.js");
    require.resolve("pyodide/package.json");
  } catch {
    throw new Error("Game dependencies are missing. Run npm install in the Codew Valley folder, then try again.");
  }

  await run(process.execPath, [join(root, "scripts", "copy-pyodide.mjs")], { cwd: root });

  const logPath = join(tmpdir(), `codew-valley-${process.pid}.log`);
  const log = await open(logPath, "w");
  let server;
  try {
    server = spawn(process.execPath, [vite, "--port", url.port, "--strictPort"], {
      cwd: root,
      detached: true,
      windowsHide: true,
      stdio: ["ignore", log.fd, log.fd],
    });
    await once(server, "spawn");
    server.unref();
  } finally {
    await log.close();
  }

  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (await gameIsReady()) return;
    if (server.exitCode !== null || server.signalCode !== null) break;
    await setTimeout(250);
  }

  throw new Error(`The game server did not start. See ${logPath}`);
}

try {
  if (Number(process.versions.node.split(".")[0]) < 22) {
    throw new Error("Codew Valley needs Node.js 22 or newer.");
  }

  if (!(await gameIsReady())) await startGame();
  if (process.argv[2]) url.search = process.argv[2];
  // Open the documented game URL with Windows' default browser and regular profile.
  await run("cmd.exe", ["/d", "/c", "start", '""', url.href], {
    windowsHide: true,
    windowsVerbatimArguments: true,
  });
} catch (error) {
  console.error(`\nCodew Valley could not open.\n${error.stderr?.trim() || error.message}\n`);
  process.exitCode = 1;
}
