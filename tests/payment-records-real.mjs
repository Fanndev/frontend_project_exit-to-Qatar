// Opt-in: actual Django/PostgreSQL, synthetic accounts, no mocked API payloads or screenshots.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile, realpath, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { createServer } from 'vite';
assert.equal(process.env.PAYMENT_RECORDS_QA,'1','Use only the disposable integration launcher.');
const fixture=JSON.parse(await readFile(process.env.PAYMENT_RECORDS_QA_FIXTURE,'utf8'));
assert.equal(fixture.database,'qa_payment_records');
const upstream=process.env.PAYMENT_RECORDS_QA_URL;
assert.match(upstream,/^http:\/\/127\.0\.0\.1:\d+$/);
const output=process.env.PAYMENT_RECORDS_QA_OUTPUT;
await mkdir(output,{recursive:true});
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const checks=[],httpResults=[],pdfs=[],contexts=[],errors=[],tokens={guest:fixture.guest_token};
const ledger='/api/v1/admin/reports/payment-records/',finance='/api/v1/admin/reports/finance-transactions/';
function check(label,actual,expected=true){assert.deepEqual(actual,expected,label);checks.push(label);console.log('PASS '+label);}
async function http(actor,path,{method='GET',body}={}) {
 const response=await fetch(upstream+path,{method,headers:{...(actor?{Authorization:'Bearer '+tokens[actor]}:{}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const headers=Object.fromEntries(response.headers),data=headers['content-type']?.includes('json')?await response.json():Buffer.from(await response.arrayBuffer());
 httpResults.push({actor:actor||'anonymous',path,method,status:response.status,content_type:headers['content-type'],...(headers['content-disposition']?{content_disposition:headers['content-disposition']}:{}),...(response.status>=400?{error:data}:{})});
 return {status:response.status,data,headers};
}
for(const actor of ['admin','staff','other']) {
 const response=await fetch(upstream+'/api/v1/accounts/login/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:fixture.actors[actor].username,password:fixture.password})});
 assert.equal(response.status,200);tokens[actor]=(await response.json()).access;
 check('Authenticated synthetic '+actor,(await http(actor,'/api/v1/accounts/me/')).data.username,fixture.actors[actor].username);
}
async function allRows(actor,query='') {
 const first=await http(actor,ledger+'?page=1&page_size=10'+query);assert.equal(first.status,200);
 const rows=[...first.data.data];assert.ok(rows.length<=10);
 for(let page=2;page<=first.data.pagination.num_pages;page++){const next=await http(actor,ledger+`?page=${page}&page_size=10`+query);assert.equal(next.status,200);assert.ok(next.data.data.length<=10);rows.push(...next.data.data);}
 assert.equal(rows.length,first.data.pagination.count);assert.equal(new Set(rows.map(row=>row.identity)).size,rows.length);return rows;
}
const server=await createServer({logLevel:'error',cacheDir:'node_modules/.vite-payment-records-real',server:{host:'127.0.0.1',port:5318,strictPort:true,proxy:{'/api':{target:upstream,changeOrigin:true}},fs:{allow:[process.cwd(),await realpath('node_modules')]}}});
await server.listen();const base='http://127.0.0.1:5318',browser=await chromium.launch({headless:true,channel:'msedge'});
async function open(actor,width=1440) {
 const context=await browser.newContext({viewport:{width,height:1050},acceptDownloads:true});contexts.push(context);
 await context.addInitScript(({token,role})=>{localStorage.setItem('accessToken',token);localStorage.setItem('adminSession',JSON.stringify({accessToken:token,role}));},{token:tokens[actor],role:fixture.actors[actor].role});
 await context.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,route=>route.abort());
 const page=await context.newPage(),requests=[];page.setDefaultTimeout(30000);page.on('pageerror',error=>errors.push(error.message));
 page.on('request',request=>{const url=new URL(request.url());if(url.pathname.startsWith('/api/'))requests.push({path:url.pathname,query:Object.fromEntries(url.searchParams),method:request.method()});});
 return {page,requests};
}
async function visit(page,query=''){await page.goto(base+'/admin/payments'+query,{waitUntil:'domcontentloaded',timeout:60000});await page.getByRole('heading',{name:'Pembayaran',exact:true,includeHidden:true}).waitFor();}
const button=(page,name)=>page.getByRole('button',{name,exact:true});
async function pdf(page,actor,key) {
 const id=fixture.invoices[key],path=`/api/v1/invoice/${id}/download-pdf/`;
 const responsePromise=page.waitForResponse(r=>new URL(r.url()).pathname===path),downloadPromise=page.waitForEvent('download');
 await button(page,'Unduh invoice PDF').click();const [response,download]=await Promise.all([responsePromise,downloadPromise]);
 assert.equal(response.status(),200);const headers=response.headers(),bytes=await response.body();
 check(`${actor} ${key} PDF MIME`,headers['content-type'],'application/pdf');
 const name=/filename="([^"]+)"/.exec(headers['content-disposition'])[1];check(`${actor} ${key} filename from backend`,download.suggestedFilename(),name);
 const filename=`${actor}-${key}.pdf`,target=join(output,filename);await download.saveAs(target);const saved=await readFile(target);
 check(`${actor} ${key} downloaded bytes match HTTP response`,saved.equals(bytes));check(`${actor} ${key} real PDF signature`,saved.subarray(0,5).toString(),'%PDF-');
 assert.ok(saved.toString('latin1').trimEnd().endsWith('%%EOF'));
 pdfs.push({file:filename,actor,invoice_number:`QA-PAYMENTS-${key.toUpperCase()}`,key,content_type:headers['content-type'],content_disposition:headers['content-disposition'],suggested_filename:name,bytes:saved.length,sha256:createHash('sha256').update(saved).digest('hex')});
}
try {
 const before=await http('admin','/api/v1/invoice/?page_size=100');
 const rows=await allRows('admin');check('Server list spans more than ten canonical rows',rows.length>10);
 check('Server pagination visits every row without duplication',rows.length,24);
 const unpaid=rows.find(row=>row.identity===`invoice:${fixture.invoices.pending}`);
 check('Unpaid invoice transaction remains null',[unpaid.amount,unpaid.direction,unpaid.transaction_status],[null,null,null]);
 check('Two equal installments remain distinct',rows.filter(row=>row.invoice_id===fixture.invoices.dp).map(row=>row.payment_history_id).sort((a,b)=>a-b),fixture.histories.dp);
 check('Double report link produces one payment row',rows.filter(row=>row.payment_history_id===fixture.histories.paid[0]).length,1);
 check('Admin retains both origin reports',rows.find(row=>row.payment_history_id===fixture.histories.paid[0]).origin_reports.length,2);
 check('Failed payment status stays separate from paid invoice',[rows.find(row=>row.invoice_id===fixture.invoices.failed).transaction_status,rows.find(row=>row.invoice_id===fixture.invoices.failed).invoice.status],['failed','fully_paid']);
 const staffRows=await allRows('staff');check('Staff sees permitted operational invoices',staffRows.some(row=>row.invoice_id===fixture.invoices.pending));check('Staff sees no other staff field rows',staffRows.some(row=>row.source==='field_2'),false);
 check('Staff linked report references follow ownership',staffRows.find(row=>row.payment_history_id===fixture.histories.paid[0]).origin_reports.map(row=>row.id),[fixture.reports.staff]);
 const foreign=rows.find(row=>row.source==='field_2');check('Foreign source detail denied',(await http('staff',ledger+foreign.identity+'/')).status,404);
 for(const path of [finance+'summary/',finance+'export/'])check('Staff aggregate denied '+path,(await http('staff',path)).status,403);
 for(const [actor,expected] of [[null,401],['guest',403]])check('PDF forbidden '+(actor||'anonymous'),(await http(actor,`/api/v1/invoice/${fixture.invoices.pending}/download-pdf/`)).status,expected);
 check('Unknown PDF ID returns JSON',(await http('admin','/api/v1/invoice/999999/download-pdf/')).status,404);
 const summary=(await http('admin',finance+'summary/')).data.data;
 check('SAR server receipts exclude unpaid and failed',summary.by_currency.SAR.payment_receipts,'1800.35');
 check('IDR receipt remains separate and counted once',summary.by_currency.IDR.payment_receipts,'3600000.10');
 check('SAR operational expenses stay distinct',summary.by_currency.SAR.operational_expenses,'100.50');
 check('Refund remains an outflow',summary.by_currency.SAR.payment_refunds,'100.05');
 check('Legacy partial coverage remains explicit',summary.coverage.legacy_reports_excluded_count,1);
 const admin=await open('admin');await visit(admin.page);await admin.page.locator('table:visible tbody tr').first().waitFor();
 check('One six-column table',[await admin.page.locator('table:visible').count(),await admin.page.locator('table:visible th').count()],[1,6]);
 check('UI uses ten server records per page',await admin.page.locator('table:visible tbody tr').count(),10);
 const nextPage=admin.page.waitForResponse(r=>new URL(r.url()).pathname===ledger&&new URL(r.url()).searchParams.get('page')==='2');
 await button(admin.page,'Berikutnya').click();await nextPage;await admin.page.locator('table:visible tbody tr').first().waitFor();
 check('Next page stays server-side',admin.requests.some(r=>r.path===ledger&&r.query.page==='2'&&r.query.page_size==='10'));
 for(const actor of ['admin','staff']) {
  const session=actor==='admin'?admin:await open(actor);
  for(const key of ['pending','dp','paid',...(actor==='admin'?['refund','unresolved']:[])]) {
   await visit(session.page,`?invoice=${fixture.invoices[key]}`);await session.page.getByRole('dialog').getByRole('heading',{name:`QA-PAYMENTS-${key.toUpperCase()}`,exact:true}).waitFor();
   await pdf(session.page,actor,key);await session.page.keyboard.press('Escape');
  }
  for(const width of [360,768,1024,1440]) {
   await session.page.setViewportSize({width,height:1050});await visit(session.page);await session.page.locator('[data-record]:visible').first().waitFor();
   const bounds=await session.page.getByTestId('finance-workspace').evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth,page:document.documentElement.scrollWidth,viewport:innerWidth}));
   check(`${actor} ${width} horizontal fit`,bounds.scroll<=bounds.client+1&&bounds.page<=bounds.viewport+1);
  }
  if(actor==='staff'){check('Staff browser never requests aggregate payloads',session.requests.some(r=>r.path.startsWith(finance)),false);check('Staff retains invoice action',await button(session.page,'Filter').count(),1);}
 }
 check('PDF/list reads leave invoices and payment histories unchanged',(await http('admin','/api/v1/invoice/?page_size=100')).data,before.data);
 await admin.page.setViewportSize({width:1440,height:1050});
 await admin.page.goto(base+`/admin/invoices/${fixture.invoices.dp}?currency=SAR&page=2`,{waitUntil:'domcontentloaded'});await admin.page.getByRole('dialog').getByRole('heading',{name:'QA-PAYMENTS-DP',exact:true}).waitFor();
 check('Legacy detail redirects with correct ID',new URL(admin.page.url()).searchParams.get('invoice'),String(fixture.invoices.dp));await admin.page.keyboard.press('Escape');check('Closing legacy detail retains pagination and filter',[new URL(admin.page.url()).searchParams.get('page'),new URL(admin.page.url()).searchParams.get('currency')],['2','SAR']);
 await visit(admin.page,'?search=Pengeluaran');await admin.page.locator('table:visible tbody tr').first().waitFor();check('Search executes on server',await admin.page.locator('table:visible tbody tr').count(),2);
 await admin.page.locator('table:visible tbody tr').first().getByRole('button',{name:/^Detail /}).click();const sourceDialog=admin.page.getByRole('dialog');await sourceDialog.getByRole('link',{name:/^Laporan asal /}).waitFor();
 check('Source report traceable',await sourceDialog.getByRole('link',{name:/^Laporan asal /}).count(),1);await sourceDialog.getByRole('link',{name:/^Laporan asal /}).click();await admin.page.getByRole('dialog').getByLabel('Teks pesan laporan',{exact:true}).waitFor();check('Actual source report opens',true);
 await visit(admin.page,`?package_id=${fixture.package}&staff_id=${fixture.actors.staff.id}&date_to=2030-01-01`);await admin.page.locator('summary').filter({hasText:'Saldo kas petugas'}).click();await admin.page.getByRole('region',{name:'Saldo kas petugas',exact:true}).getByText(/Belum dapat dihitung/).first().waitFor();check('Unresolved cash is not shown as zero',true);
 const exportDownload=admin.page.waitForEvent('download');await button(admin.page,'Ekspor transaksi').click();const workbook=await exportDownload;assert.ok(workbook.suggestedFilename().endsWith('.xlsx'));await workbook.saveAs(join(output,'real-transactions.xlsx'));check('Real transaction export keeps XLSX signature',(await readFile(join(output,'real-transactions.xlsx'))).subarray(0,2).toString(),'PK');
 await visit(admin.page,'?search=no-synthetic-record-matches');await admin.page.getByText('Tidak ada catatan sesuai filter.',{exact:true}).waitFor();check('Real empty response stays distinct',true);
 // Allowed operations run only on disposable synthetic invoices; provider/network access is blocked.
 await visit(admin.page,`?invoice=${fixture.invoices.pending}`);await admin.page.getByLabel('Tenggat pembayaran',{exact:true}).fill('2027-01-01');
 const reloadedInvoice=admin.page.waitForResponse(r=>new URL(r.url()).pathname===`/api/v1/invoice/${fixture.invoices.pending}/`&&r.request().method()==='GET');
 await button(admin.page,'Simpan tenggat').click();await reloadedInvoice;check('Due date persisted through existing API',(await http('admin',`/api/v1/invoice/${fixture.invoices.pending}/`)).data.due_date,'2027-01-01');
 await visit(admin.page,'?search=QA-PAYMENTS-PENDING');await button(admin.page,'Detail Jamaah QA pending').click();
 await button(admin.page,'Bayar tagihan').click();
 check('Cash DP choice follows backend restriction',await admin.page.getByRole('dialog').last().getByRole('button',{name:'DP (Down Payment)',exact:true}).isDisabled());
 await button(admin.page.getByRole('dialog').last(),'Konfirmasi Pembayaran').click();await admin.page.getByRole('dialog').getByText('Lunas',{exact:true}).waitFor();
 const paidPending=(await http('admin',`/api/v1/invoice/${fixture.invoices.pending}/`)).data;check('Synthetic cash payment preserves SAR',[paidPending.status,paidPending.payment_histories.length,paidPending.payment_histories[0].currency],['fully_paid',1,'SAR']);
 await visit(admin.page,`?invoice=${fixture.invoices.verify}`);await button(admin.page,`Verifikasi pembayaran #${fixture.histories.verify[0]}`).click();await button(admin.page.getByRole('dialog').last(),'Setujui Pembayaran').click();await admin.page.getByRole('dialog').getByText('Lunas',{exact:true}).waitFor();
 check('Existing transfer verification settles IDR',(await http('admin',`/api/v1/invoice/${fixture.invoices.verify}/`)).data.status,'fully_paid');
 await visit(admin.page,`?invoice=${fixture.invoices.pending}`);await button(admin.page,'Ajukan refund').click();
 const refundDialog=admin.page.getByRole('dialog').last();await refundDialog.getByPlaceholder('Contoh: 1500.00').fill('100.05');await refundDialog.locator('textarea').first().fill('Permintaan refund sintetis');
 const refundResponse=admin.page.waitForResponse(r=>new URL(r.url()).pathname==='/api/v1/payment/refund-requests/'&&r.request().method()==='POST');
 await button(refundDialog,'Buat Refund').click();const refundSaved=await refundResponse;check('Existing refund request accepts original SAR currency',refundSaved.status(),201);
 await visit(admin.page,`?invoice=${fixture.invoices.cancel}`);await button(admin.page,'Batalkan tagihan').click();await button(admin.page.getByRole('dialog').last(),'Ya, batalkan').click();await admin.page.getByRole('dialog').getByText('Dibatalkan',{exact:true}).waitFor();check('Existing cancellation remains reachable',(await http('admin',`/api/v1/invoice/${fixture.invoices.cancel}/`)).data.status,'cancelled');
 check('No browser runtime errors',errors,[]);
 await writeFile(join(output,'results.json'),JSON.stringify({checks:checks.length,passed:checks,http:httpResults,pdfs,browser_requests:admin.requests},null,2));
 console.log(`RESULT ${checks.length}/${checks.length} checks passed against real Django HTTP and PostgreSQL`);
} catch(error) {
 await writeFile(join(output,'failure.json'),JSON.stringify({passed:checks,http:httpResults,pdfs,error:String(error),browser_errors:errors},null,2));throw error;
} finally {await Promise.all(contexts.map(context=>context.close()));await browser.close();await server.close();}
