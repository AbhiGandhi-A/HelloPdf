import { writeFileSync, existsSync } from "node:fs";
if (!existsSync("src/published.json"))
  writeFileSync("src/published.json", "{}\n", { flag: "wx" });
