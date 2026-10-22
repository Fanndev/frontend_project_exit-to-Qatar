import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const output = await build({
  entryPoints: ["src/features/team-notes/report-editor/editorDraft.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
  plugins: [
    {
      name: "session-boundary",
      setup(b) {
        b.onResolve({ filter: /stores\/authStore$/ }, (args) => ({
          path: args.path,
          namespace: "session",
        }));
        b.onLoad({ filter: /.*/, namespace: "session" }, () => ({
          contents:
            "export const useAuthStore = { getState: () => globalThis.hotelOwner, subscribe: fn => {globalThis.onHotelOwner = fn} };",
        }));
      },
    },
  ],
});
globalThis.hotelOwner = { accessToken: "A", role: "staff", userId: 2 };
const model = await import(
  `data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString("base64")}`
);
test("format change cannot settle a generic save as Hotel or a Hotel save as generic", async () => {
  const generic = model.beginEditorSave(() =>
    Promise.resolve({ id: "field-report", report_type: "field_2" }),
  );
  assert.equal(model.pendingEditorSave("hotel"), undefined);
  const hotel = model.beginEditorSave(
    () => Promise.resolve({ id: "hotel-report", report_type: "hotel" }),
    "hotel",
  );
  assert.notEqual(generic, hotel);
  assert.equal((await model.pendingEditorSave()).id, "field-report");
  assert.equal((await model.pendingEditorSave("hotel")).id, "hotel-report");
  assert.equal(model.consumeEditorSave(generic, "hotel"), false);
  assert.equal(model.consumeEditorSave(hotel, "hotel"), true);
  assert.equal(model.pendingEditorSave(), generic);
  globalThis.hotelOwner = { accessToken: "B", role: "staff", userId: 3 };
  globalThis.onHotelOwner();
  assert.equal(model.pendingEditorSave(), undefined);
  assert.equal(model.pendingEditorSave("hotel"), undefined);
});
