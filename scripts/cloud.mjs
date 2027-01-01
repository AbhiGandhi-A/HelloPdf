import {
  readFileSync,
  writeFileSync,
  cpSync,
  rmSync,
  mkdtempSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
const [stage, task] = process.argv.slice(2),
  env = process.env;
if (
  !["production", "staging"].includes(stage) ||
  !["backup", "migrate", "deploy"].includes(task)
)
  throw Error("Select staging or production and backup, migrate or deploy");
function value(key, re) {
  const v = env[key];
  if (!v || !re.test(v)) throw Error("Check " + key);
  return v;
}
const name = value("CF_PROJECT", /^[a-z0-9-]+$/),
  id = value("D1_ID", /^[a-f0-9-]{36}$/),
  database = value("D1_NAME", /^[\w-]+$/);

const binding =
  '[[d1_databases]]\nbinding = "DB"\ndatabase_name = "' +
  database +
  '"\ndatabase_id = "' +
  id +
  '"\nmigrations_dir = "migrations"\n';
let config =
  readFileSync("wrangler.toml", "utf8")
    .split("# Local")[0]
    .replace('"hellopdf"', JSON.stringify(name)) +
  binding +
  '[vars]\nSTAGE = "' +
  stage +
  '"\n';
for (const [key, block, field, pattern] of [
  ["ASSETS_BUCKET", "r2_buckets", "bucket_name", /^[a-z0-9-]+$/],
  ["CACHE", "kv_namespaces", "id", /^[a-f0-9]{32}$/],
]) {
  if (env[key])
    config +=
      "[[" +
      block +
      ']]\nbinding = "' +
      key +
      '"\n' +
      field +
      ' = "' +
      value(key, pattern) +
      '"\n';
}
if (env.CONFIRM_STAGE !== stage)
  throw Error(
    "Set CONFIRM_STAGE after verifying the project, database and authorization",
  );
const dir = mkdtempSync(".release-");
writeFileSync(dir + "/wrangler.toml", config, { flag: "wx" });
try {
  for (const folder of task === "deploy"
    ? ["functions", "server", "dist"]
    : ["migrations"])
    cpSync(folder, dir + "/" + folder, { recursive: true });
  const args =
    task === "deploy"
      ? ["pages", "deploy", "dist", "--project-name", name, "--branch", "main"]
      : task === "backup"
        ? [
            "d1",
            "export",
            "DB",
            "--remote",
            "--output",
            value("BACKUP_PATH", /^\/.+\.sql$/),
          ]
        : ["d1", "migrations", "apply", "DB", "--remote"];
  const result = spawnSync("npx", ["--yes", "wrangler@4.177.0", ...args], {
    cwd: dir,
    stdio: "inherit",
  });
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(dir, { recursive: true });
}
