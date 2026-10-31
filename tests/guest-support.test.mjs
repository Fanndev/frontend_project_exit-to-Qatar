import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
globalThis.guestSupportQA = {
  calls: [],
  respond: async () => ({
    data: {
      status: true,
      response: "Jawaban dari backend",
      needs_human: false,
    },
  }),
};
const result = await build({
  entryPoints: ["src/services/guestSupport.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
  plugins: [
    {
      name: "http",
      setup(b) {
        b.onResolve({ filter: /axios$/ }, () => ({
          path: "http",
          namespace: "fixture",
        }));
        b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
          contents:
            "export const publicApi={post:(...args)=>{globalThis.guestSupportQA.calls.push(args);return globalThis.guestSupportQA.respond(...args)}};",
          loader: "js",
        }));
      },
    },
  ],
});
const wrapper = { exports: {} };
new Function("module", "exports", result.outputFiles[0].text)(
  wrapper,
  wrapper.exports,
);
test("support asks the existing public backend and rejects blank questions or malformed answers", async () => {
  const signal = new AbortController().signal;
  assert.equal(
    await wrapper.exports.askGuestSupport(" Info jadwal ", signal),
    "Jawaban dari backend",
  );
  const [path, body, config] = globalThis.guestSupportQA.calls[0];
  assert.equal(path, "/v1/chatbot/");
  assert.deepEqual(body, { message: "Info jadwal" });
  assert.equal(config.signal, signal);
  await assert.rejects(wrapper.exports.askGuestSupport("", signal));
  globalThis.guestSupportQA.respond = async () => ({
    data: { status: true, response: null },
  });
  await assert.rejects(wrapper.exports.askGuestSupport("Jadwal", signal));
});
