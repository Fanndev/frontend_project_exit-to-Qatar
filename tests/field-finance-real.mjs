// Opt-in integration: real local Django/PostgreSQL and synthetic accounts. No API response fixtures or screenshots.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'vite';
assert.equal(process.env.FIELD_FINANCE_QA,'1','Run only against the disposable QA service.');
const fixture=JSON.parse(await readFile(process.env.FIELD_FINANCE_QA_FIXTURE,'utf8'));
assert.equal(fixture.database,'qa_reports_structured');
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const upstream='http://127.0.0.1:8019',base='http://127.0.0.1:5308',finance='/admin/reports/finance-transactions/',reports='/admin/reports/team-reports/';
const results=[],contexts=[],errors=[],tokens={};
function check(label,actual,expected){assert.deepEqual(actual,expected,label);results.push(label);console.log('PASS '+label);}
async function http(actor,path,method='GET',body){
 const response=await fetch(upstream+'/api/v1'+path,{method,headers:{Authorization:'Bearer '+tokens[actor],'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const data=response.headers.get('content-type')?.includes('json')?await response.json():await response.arrayBuffer();
 return {status:response.status,data};
}
for(const [key,actor] of Object.entries(fixture.actors)){
 const response=await fetch(upstream+'/api/v1/accounts/login/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:actor.username,password:fixture.password})});
 assert.equal(response.status,200);tokens[key]=(await response.json()).access;
 check('Authenticated QA '+key,(await http(key,'/accounts/me/')).data.username,actor.username);
}
const server=await createServer({logLevel:'error',cacheDir:'node_modules/.vite-field-finance-real',server:{host:'127.0.0.1',port:5308,strictPort:true,proxy:{'/api':{target:upstream,changeOrigin:true}},fs:{allow:[process.cwd(),await realpath('node_modules')]}}});
await server.listen();const browser=await chromium.launch({headless:true,channel:'msedge'});
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const field=(page,name)=>page.getByLabel(name,{exact:true});
async function open(actor,width=1440){
 const context=await browser.newContext({viewport:{width,height:1000},acceptDownloads:true});contexts.push(context);
 await context.addInitScript(({token,role})=>{localStorage.setItem('accessToken',token);localStorage.setItem('adminSession',JSON.stringify({accessToken:token,role}));Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('QA clipboard denied');}}});},{token:tokens[actor],role:fixture.actors[actor].role});
 await context.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,route=>route.abort());
 const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',error=>errors.push(error.message));return {page,context};
}
async function editor(page,kind){
 await page.goto(base+'/admin/reports?view=team&tab=notes&compose=1',{waitUntil:'domcontentloaded'});
 await field(page,'Tanggal laporan *').fill('2026-10-23');
 await field(page,kind==='field_1'?'Paket keberangkatan *':'Paket laporan *').selectOption(String(fixture.package));
}
async function save(page){
 const response=page.waitForResponse(response=>response.request().method()==='POST'&&response.url().endsWith('/team-reports/'));
 await button(page,'Simpan & Salin Pesan').click();const result=await response;
 assert.equal(result.status(),201,await result.text());const saved=(await result.json()).data;
 await page.getByRole('status').filter({hasText:'Laporan tersimpan, pesan belum tersalin'}).waitFor();return saved;
}
async function fillExpense(page,index,{currency='SAR',amount,description}){
 for(const [name,value] of [[`Item ${index} *`,description],[`Kuantitas ${index} *`,'1'],[`Dasar / satuan ${index} *`,'Pembelian nyata'],[`Tarif satuan ${index} *`,amount],[`Uraian pengeluaran ${index} *`,description]])await field(page,name).fill(value);
 await field(page,`Mata uang ${index} *`).selectOption(currency);
}
try{
 const a=await open('field1',375);await editor(a.page,'field_1');
 check('Field 1 retains nine ordered expense rows',await a.page.getByLabel(/^Item \d+ \*$/).count(),9);
 for(let i=0;i<8;i++){await a.page.getByRole('table',{name:'Tabel pengeluaran operasional'}).getByRole('button',{name:/^Hapus /}).last().click();await a.page.getByRole('dialog').getByRole('button',{name:'Ganti konteks',exact:true}).click();await a.page.getByRole('dialog').waitFor({state:'hidden'});}
 await fillExpense(a.page,1,{amount:'50',description:'Air QA'});await button(a.page,'Tambah Pengeluaran').click();await fillExpense(a.page,2,{amount:'1000',currency:'IDR',description:'Operasional IDR QA'});
 await button(a.page,'Tambah transaksi').click();await field(a.page,'Uraian transaksi 3 *').fill('Dana baru QA');await field(a.page,'Nominal transaksi 3 *').fill('100');
 await button(a.page,'Tambah transaksi').click();await field(a.page,'Jenis transaksi 4 *').selectOption('cash_payment');await field(a.page,'Uraian transaksi 4 *').fill('Cash jamaah QA');
 await field(a.page,'Invoice jamaah *').selectOption(String(fixture.cash_invoice));await button(a.page,'Gunakan sisa tagihan SAR').click();await field(a.page,'Lokasi penerimaan cash 4 *').fill('Petugas fixture lokal');
 await field(a.page,'Catat saldo awal SAR').check();await field(a.page,'Saldo awal SAR *').fill('0');await field(a.page,'Catatan tambahan').fill('QA-FIELD-A');
 const attempts=[];let lost=false;
 await a.context.route('**/api/v1/admin/reports/team-reports/',async route=>{
  if(route.request().method()!=='POST')return route.continue();attempts.push(route.request().postDataJSON());
  if(!lost){lost=true;const committed=await route.fetch();assert.equal(committed.status(),201,await committed.text());return route.abort('timedout');}
  return route.continue();
 });
 await button(a.page,'Simpan & Salin Pesan').click();await button(a.page,'Cek hasil simpan sebelumnya').waitFor();
 a.page.once('dialog',dialog=>dialog.accept());await a.page.reload({waitUntil:'domcontentloaded'});await button(a.page,'Cek hasil simpan sebelumnya').waitFor();
 check('Full reload does not create another financial POST',attempts.length,1);await button(a.page,'Cek hasil simpan sebelumnya').click();
 await a.page.getByRole('status').filter({hasText:'Laporan tersimpan, pesan belum tersalin'}).waitFor();
 check('Committed save response lost: replay sends same request identity',attempts[1].request_id,attempts[0].request_id);
 check('Replay preserves transaction identities',attempts[1].report_data.transactions.map(row=>row.transaction_id),attempts[0].report_data.transactions.map(row=>row.transaction_id));
 const listA=(await http('field1',reports)).data.data,reportA=listA.find(row=>row.report_data.notes==='QA-FIELD-A');assert(reportA);
 check('Field 1 round trip has four finance transactions',reportA.result.finance.transactions.length,4);
 check('Field 1 SAR exact expense',''+reportA.result.finance.by_currency.SAR.operational_expenses,'50.00');
 await button(a.page,'Salin Lagi').click();check('Clipboard retry performs no report POST',attempts.length,2);
 const invoice=(await http('admin',`/invoice/${fixture.cash_invoice}/`)).data;
 check('Idempotent cash created exactly one history',invoice.payment_histories.length,1);check('Cash settles existing invoice',invoice.status,'fully_paid');
 const b=await open('field2');await editor(b.page,'field_2');
 await button(b.page,'Tambah transaksi').click();await field(b.page,'Jenis transaksi 1 *').selectOption('operational_expense');
 for(const [name,value]of[['Uraian transaksi 1 *','Makanan QA'],['Item transaksi 1 *','Makanan'],['Satuan transaksi 1 *','Pembelian'],['Kuantitas transaksi 1 *','1'],['Tarif transaksi 1 *','30']])await field(b.page,name).fill(value);
 await button(b.page,'Tambah transaksi').click();await field(b.page,'Jenis transaksi 2 *').selectOption('payment_link');await field(b.page,'Uraian transaksi 2 *').fill('Gateway existing QA');
 await b.page.locator('[id="report_data.transactions.1.invoice_id"]').selectOption(String(fixture.gateway_invoice));await field(b.page,'Payment existing *').selectOption(String(fixture.gateway_payment));
 await field(b.page,'Tanggal kejadian sesuai bukti sumber *').fill('2026-10-22');await button(b.page,'Gunakan payment dengan tanggal dikonfirmasi').click();
 await field(b.page,'Catatan tambahan').fill('QA-FIELD-B');const reportB=await save(b.page);
 check('Field 2 retains operational groups',Array.isArray(reportB.source_snapshot.groups),true);
 check('Field 2 links existing payment without new receipt',reportB.result.finance.transactions.find(row=>row.kind==='payment_link').payment_history_id,fixture.gateway_payment);
 const gatewayInvoice=(await http('admin',`/invoice/${fixture.gateway_invoice}/`)).data;check('Gateway history remains single',gatewayInvoice.payment_histories.length,1);
 const summary=(await http('admin',finance+'summary/')).data.data;
 check('Server SAR expenses aggregate 50 + 30 across reports',summary.by_currency.SAR.operational_expenses,'80.00');check('Server IDR expenses independent',summary.by_currency.IDR.operational_expenses,'1000.00');
 check('Cash receipt counted once',summary.by_currency.SAR.payment_receipts,'100.00');check('Gateway receipt counted once',summary.by_currency.IDR.payment_receipts,'500.00');
 check('Internal funding separate from receipts',summary.by_currency.SAR.internal_transfer_in,'100.00');check('Legacy coverage explicit',summary.coverage.legacy_reports_excluded_count,1);
 const all=(await http('admin',finance)).data;check('Canonical rows do not duplicate linked payments',all.data.length,6);
 check('Canonical gateway still no invented creator',all.data.find(row=>row.identity===`payment:${fixture.gateway_payment}`).staff,null);
 const ownA=(await http('field1',finance)).data.data,ownB=(await http('field2',finance)).data.data;
 check('Staff A sees four own rows',ownA.length,4);check('Staff B sees two own rows',ownB.length,2);check('Other staff cannot see private rows',(await http('outsider',finance)).data.data.length,0);
 for(const path of [finance+'summary/',finance+'export/',finance+'?staff_id='+fixture.actors.field1.id])check('Staff forbidden '+path,(await http('field1',path)).status,403);
 check('Foreign field source detail returns 404',(await http('field1',finance+ownB.find(row=>row.source==='field_2').identity+'/')).status,404);
 const admin=await open('admin');await admin.page.goto(base+'/admin/payments',{waitUntil:'domcontentloaded'});
 const table=admin.page.locator('table:visible');await table.getByText('Air QA',{exact:true}).waitFor();await table.getByText('Makanan QA',{exact:true}).waitFor();
 check('Admin has one visible finance table',await table.count(),1);check('Admin table shows six distinct rows',await table.locator('tbody tr').count(),6);
 check('Admin displays server SAR aggregate',(await admin.page.getByRole('region',{name:'Ringkasan SAR',exact:true}).innerText()).includes('SAR 80'),true);
 await table.getByRole('button',{name:'Detail Air QA',exact:true}).click();const dialog=admin.page.getByRole('dialog');await dialog.getByRole('link',{name:'Laporan asal '+reportA.id,exact:true}).click();
 await admin.page.getByRole('dialog').getByLabel('Teks pesan laporan',{exact:true}).waitFor();
 await admin.page.goto(base+'/admin/payments',{waitUntil:'domcontentloaded'});await admin.page.locator('table:visible').getByText('Air QA',{exact:true}).waitFor();
 const download=admin.page.waitForEvent('download');await button(admin.page,'Ekspor transaksi').click();check('Real XLSX exported',(await download).suggestedFilename().endsWith('.xlsx'),true);
 await admin.page.locator(`table:visible tr[data-record="payment:${fixture.gateway_payment}"]`).getByRole('button',{name:/^Detail /}).click();await admin.page.getByRole('dialog').getByRole('heading',{name:'Detail pembayaran',exact:true}).waitFor();
 check('Real existing payment detail opens',await admin.page.getByRole('dialog').getByRole('heading',{name:'QA-FINANCE-IDR',exact:true}).count(),1);
 for(const width of [375,768,1440]){await admin.page.setViewportSize({width,height:1000});check('Invoice dialog usable at '+width,await admin.page.getByRole('dialog').evaluate(node=>{const rect=node.getBoundingClientRect();return rect.left>=0&&rect.right<=innerWidth+1;}),true);}
 check('No browser runtime errors',errors,[]);console.log(`RESULT ${results.length}/${results.length} checks passed against real HTTP API`);
}finally{await Promise.all(contexts.map(context=>context.close()));await browser.close();await server.close();}
