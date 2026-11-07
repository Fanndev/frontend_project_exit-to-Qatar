import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createRequire } from 'node:module';
import { realpath } from 'node:fs/promises';
import { createServer } from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
let server,browser;
before(async()=>{server=await createServer({logLevel:'error',cacheDir:'node_modules/.vite-payment-records-qa',server:{host:'127.0.0.1',port:5297,strictPort:true,fs:{allow:[process.cwd(),await realpath('node_modules')]}}});await server.listen();browser=await chromium.launch({headless:true,channel:'msedge'});});
after(async()=>{await browser?.close();await server?.close();});
const env=data=>({status:true,data}),pageData=(data,count=data.length,pages=1)=>({...env(data),pagination:{count,num_pages:pages,next:pages>1?'?page=2':null,previous:null}});
const metadata=id=>({id,invoice_number:`INV-QA-${id}`,currency:'SAR',currency_status:'known',total_amount:'1500.25',remaining_amount:'1500.25',status:'pending',due_date:null,created_at:'2026-10-24T00:00:00Z',updated_at:'2026-10-24T00:00:00Z',package:{id:12,name:'Paket QA'}});
const unpaid=id=>({identity:`invoice:${id}`,record_type:'invoice',source:'invoice',kind:'invoice',direction:null,occurred_on:'2026-10-24',date_basis:'invoice_created_at',date_timezone:'UTC',description:`INV-QA-${id}`,amount:null,currency:'SAR',transaction_status:null,inclusion_status:'not_applicable',exclusion_reasons:['not_a_transaction'],staff:null,package:{id:12,name:'Paket QA'},origin_reports:[],invoice_id:id,payment_history_id:null,jamaah:{id:100+id,full_name:`Jamaah belum bayar ${id}`},invoice:metadata(id)});
const payment=(id,status='success')=>({...unpaid(11),identity:`payment:${id}`,record_type:'payment',source:'payment',kind:'installment',direction:'in',amount:'50.10',transaction_status:status,inclusion_status:status==='success'?'included':'excluded',exclusion_reasons:status==='success'?[]:['payment_not_success'],date_basis:'occurred_on',payment_history_id:id,jamaah:{id:111,full_name:'Jamaah cicilan'},invoice:{...metadata(11),status:'fully_paid',remaining_amount:'0.00'}});
const field=(id,source,description)=>({...unpaid(1),identity:`field:680c184b-f872-4f56-92ea-e463cd86bdb${id}`,record_type:'field',source,kind:'operational_expense',direction:'out',amount:'80.10',transaction_status:'recorded',inclusion_status:'included',exclusion_reasons:[],date_basis:'occurred_on',date_timezone:null,staff:{id:2,name:'Staff A'},invoice:null,jamaah:null,invoice_id:null,payment_history_id:null,description,origin_reports:[{id:`report-${id}`,report_type:source,report_date:'2026-10-24',staff:{id:2,name:'Staff A'},package:{id:12,name:'Paket QA'}}]});
const initialRows=[unpaid(1),payment(21),payment(22),payment(23,'failed'),payment(24,'pending'),field(1,'field_1','Air'),field(2,'field_2','Air'),...Array.from({length:7},(_,i)=>unpaid(30+i))];
const history=id=>({id,amount:'50.10',currency:'SAR',payment_type:'installment',payment_method:'cash',status:id===23?'failed':id===24?'pending':'success',reference:`REF-${id}`,note:'Catatan tersimpan',transfer_proof:null,created_at:'2026-10-24T00:00:00Z'});
const totals={date_basis:'occurred_on',payment_timezone:'UTC',by_currency:Object.fromEntries(['SAR','IDR'].map(currency=>[currency,{payment_receipts:currency==='SAR'?'2350.10':'3600000.00',payment_refunds:'10.00',operational_expenses:'180.00',internal_transfer_in:'100.00',internal_transfer_out:'20.00',net_flow:'2160.10'}])),coverage:{status:'partial',unresolved_transactions_count:1,legacy_reports_excluded_count:2}};
async function open(t,{width=1440,role='admin',path='/admin/payments',rows=initialRows}={}) {
 const context=await browser.newContext({viewport:{width,height:1000},acceptDownloads:true});t.after(()=>context.close());
 const token='e30.'+Buffer.from(JSON.stringify({user_id:1,role,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.fixture';
 await context.addInitScript(({token,role})=>{localStorage.setItem('accessToken',token);localStorage.setItem('adminSession',JSON.stringify({accessToken:token,role}));},{token,role});
 const state={calls:[],errors:[],rows:structuredClone(rows),role,userId:1,listError:0,summaryError:0,detailError:0,pdfError:0,pdfHtml:false,delaySummary:false,delayDetail:false,delayPdf:false,delayExport:false,releases:{},invoiceStatus:'pending',missingHistory:false};
 await context.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,route=>route.abort());
 await context.route('**/api/**',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname;
  state.calls.push({path,query:Object.fromEntries(url.searchParams),method:req.method(),body:req.postDataJSON()});
  const send=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  const delay=async key=>{if(state['delay'+key])await new Promise(done=>state.releases[key]=done);};
  if(path.endsWith('/accounts/me/'))return send({id:state.userId,role:state.role,username:'QA',is_active:true,report_format:null});
  if(path.endsWith('/unread-count/'))return send(env({unread_count:0}));
  if(path.endsWith('/finance-transactions/summary/')){await delay('Summary');return state.summaryError?send({detail:'Ringkasan ditolak'},state.summaryError):send(env(totals));}
  if(path.endsWith('/finance-transactions/cash-balance/'))return send(env({package_id:12,staff_id:2,as_of:url.searchParams.get('as_of'),by_currency:{SAR:{amount:null,known_amount:'20.00',opening:null,status:'unresolved',reasons:['opening_missing']},IDR:{amount:'0.00',known_amount:'0.00',opening:{amount:'0.00'},status:'complete',reasons:[]}}}));
  if(path.endsWith('/finance-transactions/export/')){await delay('Export');return route.fulfill({contentType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',headers:{'content-disposition':'attachment; filename="transaksi-server.xlsx"'},body:Buffer.from([0x50,0x4b,0x03,0x04,0,0])});}
  if(path.endsWith('/payment-records/')) {
   if(state.listError)return send({detail:'Daftar ditolak'},state.listError);
   let data=state.rows.filter(row=>!(state.role==='staff'&&row.source==='field_2'));
   const get=key=>url.searchParams.get(key);
   if(get('search'))data=data.filter(row=>[row.description,row.jamaah?.full_name,row.invoice?.invoice_number].some(value=>value?.toLowerCase().includes(get('search').toLowerCase())));
   if(get('source'))data=data.filter(row=>row.source===get('source'));
   for(const key of ['invoice_status','transaction_status'])if(get(key))data=data.filter(row=>(key==='invoice_status'?row.invoice?.status:row.transaction_status)===get(key));
   const page=Number(get('page')||1);return send(pageData(data.slice((page-1)*10,page*10),data.length,Math.max(1,Math.ceil(data.length/10))));
  }
  if(path.includes('/payment-records/')){await delay('Detail');const identity=decodeURIComponent(path.split('/').at(-2)),row=state.rows.find(row=>row.identity===identity);return state.detailError?send({detail:'Sumber ditolak'},state.detailError):row?send(env(row)):send({detail:'Tidak ditemukan'},404);}
  if(path.endsWith('/download-pdf/')){await delay('Pdf');return state.pdfError?send({detail:'Unduhan ditolak'},state.pdfError):route.fulfill({contentType:state.pdfHtml?'text/html':'application/pdf',headers:{'content-disposition':'attachment; filename="invoice-dari-server.pdf"'},body:state.pdfHtml?'<html>Error</html>':'%PDF-1.4\n% Synthetic HTTP fixture\n%%EOF'});}
  if(/\/invoice\/\d+\/$/.test(path)) {
   const id=Number(path.split('/').at(-2));
   if(req.method()==='PATCH')return send({...metadata(id),...req.postDataJSON()});
   return send({...metadata(id),status:id===11?'fully_paid':state.invoiceStatus,jamaah:id+100,jamaah_name:`Jamaah invoice ${id}`,package_name:'Paket QA',dp_amount:'300.00',payment_histories:id===11&&!state.missingHistory?[21,22,23,24].map(history):[]});
  }
  if(/\/payment\/\d+\/$/.test(path)){const id=Number(path.split('/').at(-2));return send({...history(id),invoice:11});}
  if(path.endsWith('/cash/')){assert.equal(req.postDataJSON().payment_type,'full');state.rows=state.rows.filter(row=>row.identity!=='invoice:1');state.invoiceStatus='fully_paid';return send({message:'Tersimpan'});}
  if(path.includes('/cancel/')||path.includes('/blacklist/')||path.includes('/verify/')||path.endsWith('/cash/')||path.endsWith('/upload-proof/')||path.endsWith('/refund-requests/'))return send({message:'Tersimpan'});
  if(path.endsWith('/paket/'))return send([{id:12,name:'Paket QA',group:'A'}]);
  if(path.endsWith('/accounts/users/'))return send(pageData([{id:2,username:'Staff A',role:'staff',is_active:true,report_format:'field_1'}]));
  return send(pageData([]));
 });
 const page=await context.newPage();page.setDefaultTimeout(10000);page.on('pageerror',error=>state.errors.push(error.message));
 await page.goto('http://127.0.0.1:5297'+path,{waitUntil:'domcontentloaded'});
 await page.getByRole('heading',{name:'Pembayaran',exact:true,includeHidden:true}).waitFor();
 await page.locator('[data-record="invoice:1"]:visible').waitFor().catch(()=>{});
 return {page,state};
}
const visibleRow=(page,id)=>page.locator(`[data-record="${id}"]:visible`);
async function gate(state,name) {
 for(let i=0;i<100&&!state.releases[name];i++)await new Promise(done=>setTimeout(done,25));
 assert.equal(typeof state.releases[name],'function',`pending ${name} request reached fixture`);
}
test('one six-column table uses server pagination and keeps unpaid, equal installments, failed history and separate sources',async t=>{
 const {page,state}=await open(t);const table=page.locator('table:visible');
 assert.equal(await table.count(),1);assert.equal(await table.locator('th').count(),6);assert.equal(await table.locator('tbody tr').count(),10);
 assert.match(await visibleRow(page,'invoice:1').innerText(),/Belum ada pembayaran/);
 for(const id of [21,22])assert.match(await visibleRow(page,`payment:${id}`).innerText(),/50,1/);
 assert.match(await visibleRow(page,'payment:23').innerText(),/Lunas[\s\S]*Transaksi: Gagal/);
 for(const id of [1,2])assert.match(await visibleRow(page,`field:680c184b-f872-4f56-92ea-e463cd86bdb${id}`).innerText(),/Air/);
 assert.match(await page.getByRole('region',{name:'Ringkasan SAR',exact:true}).innerText(),/2\.350,1/);
 await page.getByRole('button',{name:'Berikutnya',exact:true}).click();await visibleRow(page,'invoice:36').waitFor();assert.equal(await table.locator('tbody tr').count(),4);
 assert.equal(state.calls.filter(c=>c.path.endsWith('/summary/')).length,1);
 assert.deepEqual(state.calls.filter(c=>c.path.endsWith('/payment-records/')).map(c=>c.query),[{page:'1',page_size:'10'},{page:'2',page_size:'10'}]);
 assert.ok(!state.calls.some(c=>c.path==='/api/v1/payment/'));assert.deepEqual(state.errors,[]);
});
test('filters project supported summary/export scope and preserve page/filter when detail closes',async t=>{
 const {page,state}=await open(t);await page.getByRole('button',{name:'Filter',exact:true}).click();const dialog=page.getByRole('dialog');
 await dialog.getByLabel('Tanggal mulai',{exact:true}).fill('2026-10-01');await dialog.getByLabel('Tanggal akhir',{exact:true}).fill('2026-10-24');
 await dialog.getByRole('button',{name:'Pilih paket',exact:true}).click();await page.getByRole('dialog').last().getByRole('button',{name:'Paket QA',exact:true}).click();
 await dialog.getByRole('button',{name:'Pilih petugas',exact:true}).click();await page.getByRole('dialog').last().getByRole('button',{name:'Staff A',exact:true}).click();
 await dialog.getByLabel('Status invoice',{exact:true}).selectOption('pending');await dialog.getByRole('button',{name:'Terapkan filter',exact:true}).click();
 await page.locator('summary').filter({hasText:'Saldo kas petugas'}).click();await page.getByText('opening_missing',{exact:true}).waitFor();assert.equal(await page.getByText('SAR: 20',{exact:true}).count(),0);
 const expected={date_from:'2026-10-01',date_to:'2026-10-24',package_id:'12',staff_id:'2'};
 assert.deepEqual(state.calls.filter(c=>c.path.endsWith('/summary/')).at(-1).query,expected);
 assert.equal(state.calls.filter(c=>c.path.endsWith('/payment-records/')).at(-1).query.invoice_status,'pending');
 await visibleRow(page,'invoice:1').getByRole('button',{name:'Detail Jamaah belum bayar 1',exact:true}).click();await page.getByRole('dialog').getByRole('heading',{name:'INV-QA-1',exact:true}).waitFor();await page.keyboard.press('Escape');assert.ok(new URL(page.url()).searchParams.has('invoice_status'));
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Ekspor transaksi',exact:true}).click();assert.equal((await download).suggestedFilename(),'transaksi-server.xlsx');assert.deepEqual(state.calls.filter(c=>c.path.endsWith('/export/')).at(-1).query,{...expected,file_type:'xlsx'});
 await page.getByLabel('Cari jamaah, invoice, atau keterangan',{exact:true}).fill('tidak ada');await page.getByRole('button',{name:'Cari',exact:true}).click();await page.getByText('Tidak ada catatan sesuai filter.',{exact:true}).waitFor();
 assert.equal(state.calls.filter(c=>c.path.endsWith('/summary/')).length,2);
 assert.deepEqual(state.errors,[]);
});
test('loading, 403/error retry, empty and fresh forbidden detail never show cached data',async t=>{
 const {page,state}=await open(t);state.listError=403;state.summaryError=503;await page.getByRole('button',{name:'Muat ulang pembayaran',exact:true}).click();await page.getByText('Daftar ditolak',{exact:true}).waitFor();await page.getByText('Ringkasan ditolak',{exact:true}).waitFor();assert.equal(await page.locator('table:visible').count(),0);
 state.listError=0;state.summaryError=0;await page.getByRole('button',{name:'Muat ulang pembayaran',exact:true}).click();
 const button=visibleRow(page,'field:680c184b-f872-4f56-92ea-e463cd86bdb1').getByRole('button',{name:'Detail Air',exact:true});await button.click();await page.getByRole('dialog').getByRole('link',{name:'Laporan asal report-1',exact:true}).waitFor();await page.keyboard.press('Escape');assert.equal(await button.evaluate(el=>el===document.activeElement),true);
 state.delayDetail=true;state.detailError=403;await button.click();await page.getByRole('dialog').getByText('Memuat detail pembayaran…',{exact:true}).waitFor();assert.equal(await page.getByRole('dialog').getByText('Staff A',{exact:true}).count(),0);state.delayDetail=false;state.releases.Detail();await page.getByRole('dialog').getByText('Sumber ditolak',{exact:true}).waitFor();
});
test('legacy routes and exact invoice/payment deep links retain IDs and query filters',async t=>{
 const {page,state}=await open(t,{path:'/admin/invoices/11?source=payment&page=2&payment=24'});const dialog=page.getByRole('dialog');await dialog.locator('[data-payment-id="24"]').waitFor();
 assert.equal(new URL(page.url()).pathname,'/admin/payments');assert.equal(new URL(page.url()).searchParams.get('invoice'),'11');assert.equal(new URL(page.url()).searchParams.get('page'),'2');assert.equal(new URL(page.url()).searchParams.get('source'),'payment');
 assert.equal(await dialog.locator('[data-payment-id]').count(),4);assert.match(await dialog.locator('[data-payment-id="23"]').innerText(),/Gagal/);
 await dialog.getByRole('button',{name:'Verifikasi pembayaran #24',exact:true}).click();await page.getByRole('dialog').last().getByRole('heading',{name:'Verifikasi Transfer Bank',exact:true}).waitFor();await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 assert.equal(new URL(page.url()).searchParams.has('invoice'),false);
 await page.goto('http://127.0.0.1:5297/admin/invoices?search=abc');await page.waitForURL('**/admin/payments?search=abc');assert.equal(await page.getByRole('link',{name:'Kwitansi',exact:true}).count(),0);
 assert.ok(state.calls.every(c=>c.method==='GET'));assert.deepEqual(state.errors,[]);
});
test('unpaid/DP/paid invoice downloads use server PDF filename and HTML/403 never becomes a download',async t=>{
 const {page,state}=await open(t);const downloads=[];page.on('download',d=>downloads.push(d));
 for(const id of [1,11]){const pending=page.waitForEvent('download');await visibleRow(page,id===1?'invoice:1':'payment:21').getByRole('button',{name:`Unduh invoice INV-QA-${id}`,exact:true}).click();assert.equal((await pending).suggestedFilename(),'invoice-dari-server.pdf');}
 state.invoiceStatus='dp_paid';await visibleRow(page,'invoice:1').getByRole('button',{name:'Detail Jamaah belum bayar 1',exact:true}).click();await page.getByRole('dialog').getByText('DP terbayar',{exact:true}).waitFor();const dp=page.waitForEvent('download');await page.getByRole('button',{name:'Unduh invoice PDF',exact:true}).click();await dp;
 state.pdfHtml=true;await page.getByRole('button',{name:'Unduh invoice PDF',exact:true}).click();await page.getByRole('dialog').getByText(/Respons unduhan tidak valid/).waitFor();assert.equal(downloads.length,3);
 state.pdfHtml=false;state.pdfError=403;await page.getByRole('button',{name:'Unduh invoice PDF',exact:true}).click();await page.getByRole('dialog').getByText('Unduhan ditolak',{exact:true}).waitFor();assert.equal(downloads.length,3);
 assert.ok(state.calls.filter(c=>c.path.endsWith('/download-pdf/')).every(c=>c.method==='GET'));
});
test('staff manages invoices without aggregate payloads and role/account switch discards pending admin data',async t=>{
 const staff=await open(t,{role:'staff'});assert.equal(staff.state.calls.filter(c=>c.path.includes('/finance-transactions/')).length,0);assert.equal(await staff.page.getByRole('button',{name:'Ekspor transaksi',exact:true}).count(),0);
 await visibleRow(staff.page,'invoice:1').getByRole('button',{name:'Detail Jamaah belum bayar 1',exact:true}).click();await staff.page.getByRole('dialog').getByRole('button',{name:'Bayar tagihan',exact:true}).waitFor();
 const {page,state}=await open(t);state.delaySummary=true;await page.getByRole('button',{name:'Muat ulang pembayaran',exact:true}).click();await page.getByText('Memuat ringkasan keuangan…',{exact:true}).waitFor();await page.waitForFunction(()=>true);
 await gate(state,'Summary');
 const before=state.calls.filter(c=>c.path.includes('/finance-transactions/')).length;state.role='staff';state.userId=2;
 await page.evaluate(async()=>{const token='e30.'+btoa(JSON.stringify({user_id:2,role:'staff',exp:Math.floor(Date.now()/1000)+3600}))+'.fixture';localStorage.setItem('accessToken',token);localStorage.setItem('adminSession',JSON.stringify({accessToken:token,role:'staff'}));const {useAuthStore}=await import('/src/stores/authStore.ts');useAuthStore.setState({accessToken:token,role:'staff',userId:2});});
 await page.getByRole('heading',{name:'Pembayaran',exact:true,includeHidden:true}).waitFor();state.delaySummary=false;state.releases.Summary();assert.equal(await page.getByRole('region',{name:'Ringkasan SAR',exact:true}).count(),0);assert.equal(state.calls.filter(c=>c.path.includes('/finance-transactions/')).length,before);
 assert.equal(await visibleRow(page,'field:680c184b-f872-4f56-92ea-e463cd86bdb2').count(),0);
});
for(const width of [360,768,1024,1440])test(`viewport ${width}: no horizontal/internal table scroll; keyboard filter and detail focus restore`,async t=>{
 const {page,state}=await open(t,{width});await page.getByRole('button',{name:'Filter',exact:true}).focus();await page.keyboard.press('Enter');await page.getByRole('dialog').getByRole('heading',{name:'Filter pembayaran',exact:true}).waitFor();await page.keyboard.press('Escape');assert.equal(await page.getByRole('button',{name:'Filter',exact:true}).evaluate(el=>el===document.activeElement),true);
 const button=visibleRow(page,'invoice:1').getByRole('button',{name:'Detail Jamaah belum bayar 1',exact:true});await button.focus();await page.keyboard.press('Enter');await page.getByRole('dialog').getByRole('heading',{name:'INV-QA-1',exact:true}).waitFor();await page.keyboard.press('Tab');assert.equal(await page.getByRole('dialog').evaluate(el=>el.contains(document.activeElement)),true);await page.keyboard.press('Escape');assert.equal(await button.evaluate(el=>el===document.activeElement),true);
 const geometry=await page.getByTestId('finance-workspace').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,page:document.documentElement.scrollWidth,viewport:innerWidth,internal:[...el.querySelectorAll('*')].filter(n=>getComputedStyle(n).overflowY==='auto'&&n.scrollHeight>n.clientHeight&&n.closest('table')).length}));
 assert.ok(geometry.scroll<=geometry.width+1,JSON.stringify(geometry));assert.ok(geometry.page<=geometry.viewport+1,JSON.stringify(geometry));assert.equal(geometry.internal,0);
 if(width>=1024){
  const compact=await page.getByTestId('finance-workspace').evaluate(el=>{
   const overview=el.querySelector('[aria-label="Ringkasan pembayaran"]').getBoundingClientRect();
   const list=el.querySelector('[aria-label="Daftar pembayaran"]'),hint=list.querySelector(':scope > p').getBoundingClientRect(),table=list.querySelector('table').getBoundingClientRect();
   const notes=[...el.querySelectorAll('.payment-overview > details > summary')].map(node=>node.getBoundingClientRect());
   return {overviewHeight:overview.height,listGap:list.getBoundingClientRect().top-overview.bottom,tableGap:table.top-hint.bottom,noteAlignment:Math.abs(notes[0].top-notes[1].top)};
  });
  assert.ok(compact.overviewHeight<=240,JSON.stringify(compact));assert.ok(compact.listGap<=16,JSON.stringify(compact));assert.ok(compact.tableGap<=1,JSON.stringify(compact));assert.ok(compact.noteAlignment<=1,JSON.stringify(compact));
 }
 for(const cell of await page.locator('table:visible th,table:visible td').all()){const size=await cell.evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth}));assert.ok(size.scroll<=size.client+1,JSON.stringify(size));}
 assert.deepEqual(state.errors,[]);
});
test('invoice actions remain reachable and use existing endpoints with the same currency',async t=>{
 const {page,state}=await open(t);await visibleRow(page,'invoice:1').getByRole('button',{name:'Detail Jamaah belum bayar 1',exact:true}).click();const dialog=page.getByRole('dialog');await dialog.getByLabel('Tenggat pembayaran',{exact:true}).fill('2026-11-01');await dialog.getByRole('button',{name:'Simpan tenggat',exact:true}).click();await dialog.getByRole('button',{name:'Bayar tagihan',exact:true}).click();await page.getByRole('dialog').last().getByRole('heading',{name:'Bayar Tagihan',exact:true}).waitFor();await page.keyboard.press('Escape');
 await dialog.getByRole('button',{name:'Ajukan refund',exact:true}).click();await page.getByRole('dialog').last().getByRole('heading',{name:'Buat Pengajuan Refund',exact:true}).waitFor();await page.keyboard.press('Escape');await dialog.getByRole('button',{name:'Batalkan tagihan',exact:true}).click();await page.getByRole('dialog').last().getByRole('button',{name:'Ya, batalkan',exact:true}).click();await dialog.getByRole('button',{name:'Bayar tagihan',exact:true}).waitFor();
 assert.deepEqual(state.calls.find(c=>c.path==='/api/v1/invoice/1/'&&c.method==='PATCH').body,{due_date:'2026-11-01'});assert.ok(state.calls.some(c=>c.path==='/api/v1/invoice/1/cancel/'&&c.method==='PATCH'));
});
test('admin payment dialog actions remain readable and separate on desktop and mobile',async t=>{
 for(const width of [390,1440]){
  const {page,state}=await open(t,{width});
  await visibleRow(page,'invoice:1').getByRole('button',{name:'Detail Jamaah belum bayar 1',exact:true}).click();
  const dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'Bayar tagihan',exact:true}).waitFor();
  const actions=dialog.getByRole('button',{name:/^(Unduh PDF|Simpan tenggat|Bayar tagihan|Ajukan refund|Batalkan tagihan|Blacklist jamaah|Lihat jamaah)$/});
  for(const button of await actions.all()){
   const box=await button.boundingBox();assert.ok(box && box.height>=40,`${width}px: ${await button.innerText()} is too small`);
  }
  const buttons=await dialog.getByRole('button',{name:/^(Bayar tagihan|Ajukan refund|Batalkan tagihan|Blacklist jamaah|Lihat jamaah)$/}).all();
  const boxes=await Promise.all(buttons.map(button=>button.boundingBox()));
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
   const a=boxes[i],b=boxes[j];assert.ok(!a||!b||a.x+a.width<=b.x+1||b.x+b.width<=a.x+1||a.y+a.height<=b.y+1||b.y+b.height<=a.y+1,`${width}px: payment actions overlap`);
  }
  assert.deepEqual(state.errors,[]);
 }
});
test('pending exports are discarded when list scope changes, and pending PDFs are canceled on account change/logout',async t=>{
 const {page,state}=await open(t);const downloads=[];page.on('download',d=>downloads.push(d));
 state.delayExport=true;await page.getByRole('button',{name:'Ekspor transaksi',exact:true}).click();await gate(state,'Export');
 await page.getByLabel('Cari jamaah, invoice, atau keterangan',{exact:true}).fill('belum');await page.getByRole('button',{name:'Cari',exact:true}).click();await page.waitForURL('**/admin/payments?search=belum');state.delayExport=false;state.releases.Export();
 await page.getByRole('button',{name:'Ekspor transaksi',exact:true}).waitFor();await page.waitForFunction(()=>!document.querySelector('button[aria-label="Unduh invoice INV-QA-1"]')?.disabled);assert.equal(downloads.length,0);
 for(const logout of [false,true]) {
  const current=await open(t);const files=[];current.page.on('download',d=>files.push(d));current.state.delayPdf=true;
  await visibleRow(current.page,'invoice:1').getByRole('button',{name:'Unduh invoice INV-QA-1',exact:true}).click();await gate(current.state,'Pdf');
  if(logout)await current.page.evaluate(async()=>{const {useAuthStore}=await import('/src/stores/authStore.ts');useAuthStore.getState().clearSession();});
  else {current.state.userId=8;await current.page.evaluate(async()=>{const token='e30.'+btoa(JSON.stringify({user_id:8,role:'admin',exp:Math.floor(Date.now()/1000)+3600}))+'.fixture';localStorage.setItem('accessToken',token);localStorage.setItem('adminSession',JSON.stringify({accessToken:token,role:'admin'}));const {useAuthStore}=await import('/src/stores/authStore.ts');useAuthStore.setState({accessToken:token,role:'admin',userId:8});});}
  current.state.delayPdf=false;current.state.releases.Pdf();
  if(logout)await current.page.waitForURL('**/admin/login');else await current.page.getByRole('heading',{name:'Pembayaran',exact:true}).waitFor();
  assert.equal(files.length,0);assert.deepEqual(current.state.errors,[]);
 }
});
test('401 PDF redirects to login and never saves an error as a PDF',async t=>{
 const {page,state}=await open(t);const downloads=[];page.on('download',d=>downloads.push(d));state.pdfError=401;
 await visibleRow(page,'invoice:1').getByRole('button',{name:'Unduh invoice INV-QA-1',exact:true}).click();await page.waitForURL('**/admin/login');assert.equal(downloads.length,0);
});
test('long names, unresolved currency, null remaining and IDR stay readable without invented totals',async t=>{
 const rows=structuredClone(initialRows);rows[0].jamaah.full_name='Jamaah panjang '.repeat(15);rows[0].invoice.invoice_number='INV-'+ 'LONG'.repeat(20);rows[0].invoice.package.name='Paket panjang '.repeat(12);rows[0].invoice.remaining_amount=null;
 rows[3].currency=null;rows[3].inclusion_status='unresolved';rows[3].exclusion_reasons=['currency_unresolved'];
 rows[4].currency='IDR';rows[4].amount='3600000.10';rows[4].invoice.currency='IDR';
 const {page,state}=await open(t,{width:1024,rows});assert.match(await visibleRow(page,'invoice:1').innerText(),/Belum tersedia/);assert.match(await visibleRow(page,'payment:23').innerText(),/Mata uang belum terverifikasi/);assert.match(await visibleRow(page,'payment:24').innerText(),/Rp 3.600.000,10/);
 const sizes=await page.locator('table:visible th,table:visible td').evaluateAll(nodes=>nodes.map(el=>({client:el.clientWidth,scroll:el.scrollWidth})));assert.ok(sizes.every(v=>v.scroll<=v.client+1),JSON.stringify(sizes));
 await visibleRow(page,'payment:23').getByRole('button',{name:'Detail Jamaah cicilan',exact:true}).click();await page.getByRole('dialog').getByText('currency_unresolved',{exact:true}).waitFor({state:'attached'});assert.deepEqual(state.errors,[]);
});
test('explicit payment deep link retrieves the exact history outside the returned invoice history',async t=>{
 const {page,state}=await open(t);state.missingHistory=true;
 await page.goto('http://127.0.0.1:5297/admin/payments?invoice=11&payment=24');await page.getByRole('dialog').locator('[data-payment-id="24"]').waitFor();
 assert.ok(state.calls.some(c=>c.path==='/api/v1/payment/24/'));assert.equal(await page.getByRole('dialog').locator('[data-payment-id]').count(),1);
});
test('record detail remains usable when first payment removes its synthetic unpaid row',async t=>{
 const {page,state}=await open(t);await visibleRow(page,'invoice:1').getByRole('button',{name:'Detail Jamaah belum bayar 1',exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Bayar tagihan',exact:true}).click();const paymentDialog=page.getByRole('dialog').last();await paymentDialog.getByRole('button',{name:'Konfirmasi Pembayaran',exact:true}).click();
 const detail=page.getByRole('dialog');await detail.getByRole('heading',{name:'INV-QA-1',exact:true}).waitFor();await detail.getByText('Lunas',{exact:true}).waitFor();assert.equal(await detail.getByText('Tidak ditemukan',{exact:true}).count(),0);
 assert.ok(state.calls.some(c=>c.path==='/api/v1/payment/cash/'&&c.body.currency==='SAR'));assert.deepEqual(state.errors,[]);
});
