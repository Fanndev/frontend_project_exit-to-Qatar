import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { MemoryRouter } = require("react-router-dom");
const result = await build({
  entryPoints: ["src/pages/guest/RegisterPage.tsx"],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  external: ["react", "react/jsx-runtime", "react-router-dom"],
  plugins: [
    {
      name: "registration-boundaries",
      setup(b) {
        b.onResolve(
          {
            filter:
              /stores\/(bookingStore|useJamaahStore)$|services\/fullPackageRegistration$|(^|\/)axios$|^react-toastify$|components\/guest\/(Navbar|Footer)$/,
          },
          (args) => ({ path: args.path, namespace: "boundary" }),
        );
        b.onLoad({ filter: /.*/, namespace: "boundary" }, (args) => ({
          loader: "js",
          contents: /components\/guest\/(Navbar|Footer)$/.test(args.path)
            ? "export default function Shell(){return null;}"
            : args.path.includes("bookingStore")
              ? "export function useBookingStore(){return {selectedPaket:null,setSelectedPaket(){}}};useBookingStore.getState=()=>({currentJamaah:null,currentInvoice:null,registrationToken:null,bookingVersion:0});"
              : args.path.includes("useJamaahStore")
                ? "export const useJamaahStore=()=>({isLoading:false});"
                : args.path.includes("fullPackageRegistration")
                  ? 'export const completedFullPackageRegistration=()=>null; export function registerFullPackage(){throw Error("Rendering a URL must not register anyone")}'
                  : args.path.includes("axios")
                    ? 'export const publicApi={get(){throw Error("Server rendering must not fetch")},post(){throw Error("Rendering a URL must not submit")}};export default publicApi;'
                    : "export const toast={success(){},error(){}};",
        }));
      },
    },
  ],
});
globalThis.localStorage = {
  getItem() {
    return null;
  },
  setItem() {},
  removeItem() {},
};
const m = { exports: {} };
new Function("require", "module", "exports", result.outputFiles[0].text)(
  require,
  m,
  m.exports,
);
const render = (path) =>
  renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: [path] },
      React.createElement(m.exports.default),
    ),
  );
test("identity form checks the passport first and only collects the requested identity documents", () => {
  const html = render("/register?step=1");
  assert.ok(
    html.indexOf('placeholder="CONTOH: A12345678"') <
      html.indexOf('placeholder="Contoh: MUHAMMAD FARHAN RIYADI"'),
  );
  assert.match(html, /NIK sesuai KTP/);
  assert.doesNotMatch(
    html,
    /Tipe Visa KSA Saat Ini|Tanggal Masuk Saudi Terakhir|Estimasi Habis Masa Stay|Titik Jemput &amp; Kebutuhan Khusus/,
  );
  assert.match(html, /Unggah Dokumen Paspor &amp; KTP/);
  assert.match(html, /aria-label="Foto paspor"/);
  assert.match(html, /aria-label="Foto KTP asli"/);
});

const uploadBundle = await build({
  entryPoints: ["src/components/guest/RegistrationDocumentUpload.tsx"],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  external: ["react", "react/jsx-runtime"],
});
const uploadModule = { exports: {} };
new Function("require", "module", "exports", uploadBundle.outputFiles[0].text)(
  require,
  uploadModule,
  uploadModule.exports,
);
test("both document controls show an accessible green ready state and keep file replacement available", () => {
  for (const label of ["Foto paspor", "Foto KTP asli"]) {
    const file = new File(["synthetic QA document"], "dokumen-qa.png", {
      type: "image/png",
    });
    const html = renderToStaticMarkup(
      React.createElement(uploadModule.exports.default, {
        label,
        file,
        onSelect() {},
      }),
    );
    assert.match(html, /border-emerald-300 bg-emerald-50/);
    assert.match(html, /role="status"/);
    assert.match(html, /Berkas siap dikirim/);
    assert.match(html, /Klik untuk mengganti/);
    assert.match(html, /dokumen-qa.png/);
    assert.match(html, /type="file"/);
  }
});
test("stored identity images remain visible and can be replaced without choosing another file first", () => {
  const html = renderToStaticMarkup(React.createElement(uploadModule.exports.default, {
    label: "Foto paspor", file: null, existingUrl: "https://example.test/passport.png", onSelect() {},
  }));
  assert.match(html, /border-emerald-300 bg-emerald-50/);
  assert.match(html, /Pratinjau foto paspor/);
  assert.match(html, /Dokumen sudah tersimpan/);
  assert.match(html, /type="file"/);
});
test("opening step=2 directly renders package selection without submitting registration", () => {
  const html = render("/register?step=2");
  assert.match(html, /Pilihan Paket Tersedia/);
  assert.doesNotMatch(html, />Data Identitas Jamaah</);
});
test("registration keeps schedule selection upstream and exposes no duplicate package dialog", () => {
  for (const step of [1, 2, 3]) {
    const html = render(`/register?step=${step}`);
    assert.doesNotMatch(
      html,
      /Ubah Paket|Pilih Paket &amp; Tarif|Program Full Package/,
    );
  }
  assert.match(
    render("/register?step=2"),
    /Memuat program untuk jadwal terpilih/,
  );
  assert.doesNotMatch(render("/register?step=2"), /<select/);
});
test("opening step=3 directly renders confirmation with registration disabled until prerequisites are complete", () => {
  const html = render("/register?step=3");
  assert.match(html, /Konfirmasi Pendaftaran Full Package/);
  for (const section of ["Pilih Tipe Pembayaran", "Nominal Pembayaran Uang Muka", "Metode Pembayaran", "Rekening Resmi", "Unggah Bukti Transfer", "Pernyataan &amp; Kebijakan Layanan", "Ringkasan Tagihan"])
    assert.match(html, new RegExp(section));
  assert.match(html, /Belum Diisi/);
  assert.match(html, /Anda dapat meninjau tahap ini/);
  assert.doesNotMatch(html, />Selesai</);
  assert.match(
    html,
    /<button[^>]*disabled=""[^>]*>Selesaikan Pendaftaran/,
  );
});
test("step query accepts pasted trailing whitespace and invalid steps safely render identity form", () => {
  assert.match(
    render("/register?campaign=qa&step=3%C2%A0"),
    /Konfirmasi Pendaftaran Full Package/,
  );
  for (const value of ["", "0", "4", "2abc", "NaN"])
    assert.match(render("/register?step=" + value), />Data Identitas Jamaah</);
});
