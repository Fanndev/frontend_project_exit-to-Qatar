import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const React = require("react");
const { MemoryRouter } = require("react-router-dom");
const { renderToStaticMarkup } = require("react-dom/server");
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const bundle = await build({
  entryPoints: ["src/pages/guest/Home.tsx"], bundle: true, write: false, platform: "node", format: "esm",
  plugins: [{ name: "home-boundaries", setup(builder) {
    builder.onResolve({filter: /^(react|react-router-dom|lucide-react)$/}, args => ({path: pathToFileURL(require.resolve(args.path)).href, external: true}));
    builder.onResolve({filter: /services\/axios|destinationStore|feedbackTransport|PublicTestimonials|components\/guest\/(Navbar|Footer|FloatingTrust)$|^gsap/}, args => ({path: args.path, namespace: "boundary"}));
    builder.onLoad({filter: /.*/, namespace: "boundary"}, args => ({contents:
      args.path.includes("axios") ? "export const publicApi = { get: async () => ({ data: [] }) };"
      : args.path.includes("destinationStore") ? "export default () => globalThis.homeQatarTest;"
      : args.path.includes("feedbackTransport") ? "export const feedbackPreviewEnabled = () => false;"
      : args.path.includes("PublicTestimonials") ? "export const PublicTestimonials = () => null;"
      : args.path.includes("ScrollTrigger") ? "export const ScrollTrigger = {};"
      : args.path === "gsap" ? "export const gsap = {};"
      : "export default () => null;", loader: "js"}));
  }}],
});
const {default: Home} = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64")).catch(error => { throw new Error(error.message); });
const record = {id: 42, title: "Judul dari database", category: "qatar", image: "/media/destination/image/seed-photo.webp", location: "Doha", place_name: "Tempat dari database", is_active: true};
function render(state = {}) {
  globalThis.homeQatarTest = {destinations: [], getAllData: () => {}, isLoading: false, isError: false, ...state};
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Home)));
  return html.match(/<section id="informasi-terkini"[\s\S]*?<\/section>/)[0];
}

test("homepage uses active Qatar records, real photo URLs and selectable title/location text, with exact detail links", () => {
  const html = render({destinations: [record, {...record, id: 43, category: "saudi"}, {...record, id: 44, is_active: false}]});
  assert.match(html, /href="\/infoterkini\/42"/);
  assert.doesNotMatch(html, /href="\/infoterkini\/(43|44)"/);
  assert.match(html, /src="\/media\/destination\/image\/seed-photo.webp"/);
  assert.match(html, />Judul dari database<\/h3>/);
  assert.match(html, />Doha<\/span>/);
  assert.doesNotMatch(html, /info_qatar_|SHEIKH FAISAL|sr-only/);
});

test("seed rows without a photo have an explicit placeholder while server text remains escaped", () => {
  const html = render({destinations: [{...record, image: null, location: null, title: "Informasi <b>asli</b>"}]});
  assert.match(html, /Foto belum tersedia/);
  assert.match(html, /Tempat dari database/);
  assert.match(html, /Informasi &lt;b&gt;asli&lt;\/b&gt;/);
  const card = html.match(/<a [^>]*href="\/infoterkini\/42"[\s\S]*?<\/a>/)[0];
  assert.doesNotMatch(card, /<img|info_qatar_/);
});

test("loading, failure/retry and empty database states never fall back to static destination cards", () => {
  assert.match(render({isLoading: true, destinations: [record]}), /Memuat informasi Qatar/);
  const failure = render({isError: true, destinations: [record]});
  assert.match(failure, /role="alert"/);
  assert.match(failure, /Coba lagi/);
  assert.doesNotMatch(failure, /infoterkini\/42/);
  assert.match(render(), /Belum ada informasi Qatar/);
});
