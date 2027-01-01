import { spawnSync } from "node:child_process";
const result = spawnSync(
  process.execPath,
  [
    process.env.npm_execpath,
    "exec",
    "--yes",
    "--",
    "wrangler@4.177.0",
    "pages",
    "functions",
    "build",
    "functions",
    "--outdir",
    ".wrangler/compiled",
  ],
  { stdio: "inherit", env: { ...process.env, WRANGLER_SEND_METRICS: "false" } },
);
process.exitCode = result.status ?? 1;
