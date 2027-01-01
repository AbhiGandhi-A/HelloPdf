import { readFileSync } from "node:fs";
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const data = read("package-lock.json").packages;
const licenses = new Map();
for (const [path, pkg] of Object.entries(data)) {
  if (!path) continue;
  const license = pkg.license || "NO DECLARATION";
  if (!licenses.has(license)) licenses.set(license, []);
  licenses.get(license).push(path.split("node_modules/").pop());
}
for (const [license, names] of licenses) console.log(license, names.length);
