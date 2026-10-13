import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { createDashboardDemo } from "./dashboard-demo-data.mjs";

const { values } = parseArgs({ options: { date: { type: "string" }, output: { type: "string", default: ".qa_runtime/dashboard-demo/seed.json" } } });
const day = values.date || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const seed = createDashboardDemo(day);
await mkdir(path.dirname(values.output), { recursive: true });
await writeFile(values.output, JSON.stringify(seed, null, 2) + "\n");
console.log(`Seed dashboard demo: ${path.resolve(values.output)} (${day}); tidak mengakses database.`);
