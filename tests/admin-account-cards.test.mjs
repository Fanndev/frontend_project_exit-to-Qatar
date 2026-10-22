import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);

const result = await build({
  stdin: {
    contents: `
      export * from "./src/features/team-notes/teamData";
      export * from "./src/utils/reportFormats";
      export { exportParams } from "./src/features/team-notes/reportDownloads";
    `,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
});

const model = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].text).toString("base64")
);

test("readAccount safely extracts ID, username, role and report_format", () => {
  const account1 = model.readAccount({
    id: 10,
    username: "Hotel Staff A",
    role: "staff",
    is_active: true,
    report_format: "hotel",
  });
  assert.equal(account1.id, 10);
  assert.equal(account1.username, "Hotel Staff A");
  assert.equal(account1.report_format, "hotel");

  const account2 = model.readAccount({
    id: 11,
    username: "Hotel Staff B",
    role: "staff",
    is_active: true,
    report_format: "hotel",
  });
  // Dua akun hotel dengan format sama memiliki ID unik terpisah
  assert.equal(account2.id, 11);
  assert.equal(account2.username, "Hotel Staff B");
  assert.equal(account2.report_format, "hotel");
  assert.notEqual(account1.id, account2.id);

  // Akun tanpa report_format
  const accountNoFormat = model.readAccount({
    id: 12,
    username: "Staff Umum",
    role: "staff",
    is_active: true,
    report_format: null,
  });
  assert.equal(accountNoFormat.report_format, null);
});

test("switching account cards switches filters cleanly and clears obsolete format", () => {
  let params = new URLSearchParams();

  // 1. Super Admin memilih Akun Hotel A (ID 10)
  params = model.updateReportFilters(
    params,
    { author_id: "10", report_type: "hotel", page: 1 },
    "admin",
  );
  assert.equal(params.get("author_id"), "10");
  assert.equal(params.get("report_type"), "hotel");

  // 2. Super Admin berpindah ke Akun Lapangan 1 (ID 15)
  // Format hotel lama dibersihkan dan digantikan format akun baru
  params = model.updateReportFilters(
    params,
    { author_id: "15", report_type: "field_1", page: 1 },
    "admin",
  );
  assert.equal(params.get("author_id"), "15");
  assert.equal(params.get("report_type"), "field_1");

  // 3. Super Admin memilih "Semua Laporan"
  params = model.updateReportFilters(
    params,
    { author_id: "", report_type: "", page: 1 },
    "admin",
  );
  assert.equal(params.has("author_id"), false);
  assert.equal(params.has("report_type"), false);
});

test("Staff cannot set author_id via query or filter updates (RBAC isolation)", () => {
  let params = new URLSearchParams("author_id=10&report_type=hotel");
  const staffFilters = model.readReportFilters(params, "staff");
  assert.equal("author_id" in staffFilters, false);

  const updatedParams = model.updateReportFilters(
    params,
    { author_id: "10", report_type: "hotel" },
    "staff",
  );
  assert.equal(updatedParams.has("author_id"), false);
});

test("exportParams includes selected author and active format for admin", () => {
  const filters = {
    author_id: "10",
    report_type: "hotel",
    date_from: "2026-10-01",
    date_to: "2026-10-18",
    page: 2,
  };

  const adminParams = model.exportParams(filters, "admin", "pdf");
  assert.equal(adminParams.author_id, 10);
  assert.equal(adminParams.report_type, "hotel");
  assert.equal(adminParams.date_from, "2026-10-01");
  assert.equal(adminParams.date_to, "2026-10-18");
  assert.equal("page" in adminParams, false); // Export scope mencakup semua halaman

  const staffParams = model.exportParams(filters, "staff", "xlsx");
  assert.equal("author_id" in staffParams, false); // Staff tidak dapat mengekspor author orang lain
});

const uiBundle = await build({
  entryPoints: ["src/features/team-notes/AdminAccountCards.tsx"],
  bundle: true,
  packages: "external",
  write: false,
  platform: "node",
  format: "cjs",
  jsx: "automatic",
});
const wrapper = { exports: {} };
new Function("require", "module", "exports", uiBundle.outputFiles[0].text)(
  require,
  wrapper,
  wrapper.exports,
);
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const render = (props) =>
  renderToStaticMarkup(
    React.createElement(wrapper.exports.AdminAccountCards, {
      accounts: [],
      onSelect() {},
      ...props,
    }),
  );

test("all account cards remain keyboard reachable without a partial tab widget or clipped identity", () => {
  const html = render({
    accounts: [
      {
        id: 10,
        username: "Nama akun Hotel panjang yang harus terbaca",
        role: "staff",
        is_active: true,
        report_format: "hotel",
      },
      {
        id: 11,
        username: "Staff kedua",
        role: "staff",
        is_active: true,
        report_format: "hotel",
      },
    ],
  });
  assert(
    !html.includes('tabindex="-1"'),
    "Unselected cards cannot be skipped by the keyboard",
  );
  assert(
    !html.includes('role="tab"'),
    "Filter buttons must not claim incomplete tab semantics",
  );
  assert(
    !html.includes("truncate"),
    "Owner and report format must wrap on narrow cards",
  );
  assert(html.includes("account-card-10") && html.includes("account-card-11"));
});

test("empty directory and unassigned accounts have explicit states, never an invented Umum format", () => {
  assert.match(render({ accounts: [] }), /Belum ada akun/);
  assert.match(
    render({
      accounts: [
        {
          id: 12,
          username: "Belum diatur",
          role: "staff",
          is_active: true,
          report_format: null,
        },
      ],
    }),
    /Belum ditetapkan/,
  );
});

test("malformed account format is rejected rather than used as a query value", () => {
  assert.throws(() =>
    model.readAccount({
      id: 10,
      username: "Invalid",
      role: "staff",
      is_active: true,
      report_format: { name: "hotel" },
    }),
  );
  assert.throws(() =>
    model.readAccount({
      id: 10,
      username: "Invalid",
      role: "staff",
      is_active: true,
      report_format: "manager",
    }),
  );
});

const tableBundle = await build({entryPoints:['src/features/team-notes/SavedFormatReportList.tsx'],bundle:true,packages:'external',write:false,platform:'node',format:'cjs',jsx:'automatic'});
const tableWrapper={exports:{}};
new Function('require','module','exports',tableBundle.outputFiles[0].text)(require,tableWrapper,tableWrapper.exports);
const saved={id:'saved',title:'Riwayat tetap',body:'',author:10,author_name:'Nama saat simpan',report_date:'2026-10-01',created_at:'2026-10-02T07:00:00Z',package_label:'Paket snapshot',schema_version:2};
const renderList=(row)=>renderToStaticMarkup(React.createElement(tableWrapper.exports.SavedFormatReportList,{items:[{...saved,...row}],actions:()=>null}));
test('format summaries read Hotel/Full Paket counts and unknown variants from stored snapshots, not names/current assignment',()=>{
  const hotel=renderList({report_type:'hotel',report_data:{rooms:[{hotel:'Hotel lama',number:'504',occupants:[{name:'A'}]}]},result:{room_count:2,people_count:5,bed_count:3}});
  assert.match(hotel,/Hotel \/ kamar/);assert.match(hotel,/Hotel lama · Kamar 504/);assert.match(hotel,/2 kamar · 5 penghuni · 3 kasur/);
  const field=renderList({report_type:'field_2',result:{jamaah_count:127},source_snapshot:{groups:[{variant_name:'Varian di luar contoh',count:127,jamaah:[{full_name:'A'}]}]}});
  assert.match(field,/127 jamaah/);assert.match(field,/Varian di luar contoh: 127/);
  const full=renderList({report_type:'full_package',result:{jamaah_count:125,checked_in_count:0}});
  assert.match(full,/125 jamaah · 0 sudah check-in/);
  const missing=renderList({report_type:'hotel',report_data:{rooms:[]},result:{}});
  assert.match(missing,/Tidak tersimpan/);assert(!missing.includes('0 penghuni'));
});
