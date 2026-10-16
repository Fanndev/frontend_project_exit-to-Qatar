// Read-only secondary XLSX import/render check; never rewrites an export.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { writeFile } from "node:fs/promises";
import path from "node:path";
const root = process.env.TEAM_QA_ROOT;
if (!root || !path.basename(root).startsWith("exit-team-qa-"))
  throw Error("Isolated QA root required");
const require = createRequire(
  "C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json",
);
const { FileBlob, SpreadsheetFile } = await import(
  pathToFileURL(require.resolve("@oai/artifact-tool"))
);
const book = await SpreadsheetFile.importXlsx(
  await FileBlob.load(path.join(root, "http-artifacts/field_1-before.xlsx")),
);
const summary = await book.inspect({
  kind: "sheet",
  include: "id,name",
  maxChars: 4000,
});
console.log(summary.ndjson);
await writeFile(path.join(root, "workbook-inspect.ndjson"), summary.ndjson);
const blob = await book.render({
  sheetName: "Lapangan 1",
  range: "A1:H15",
  scale: 1.5,
});
await writeFile(
  path.join(root, "workbook-preview.png"),
  new Uint8Array(await blob.arrayBuffer()),
);
