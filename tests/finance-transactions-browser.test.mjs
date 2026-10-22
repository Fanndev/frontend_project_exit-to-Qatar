import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createRequire } from 'node:module';
import { realpath } from 'node:fs/promises';
import { createServer } from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
let server,browser;
before(async()=>{server=await createServer({logLevel:'error',cacheDir:'node_modules/.vite-finance-ledger-qa',server:{host:'127.0.0.1',port:5297,strictPort:true,fs:{allow:[process.cwd(),await realpath('node_modules')]}}});await server.listen();browser=await chromium.launch({headless:true,channel:'msedge'});});
after(async()=>{await browser?.close();await server?.close();});
const env=data=>({status:true,data}),pageData=(data,count=data.length,pages=1)=>({...env(data),pagination:{count,num_pages:pages,next:pages>1?'?page=2':null,previous:null}});
const field=(id,source,amount,description,date)=>({identity:`field:680c184b-f872-4f56-92ea-e463cd86bdb${id}`,source,kind:description==='Dana baru'?'operational_funding':'operational_expense',direction:description==='Dana baru'?'in':'out',occurred_on:date,description,amount,currency:'SAR',status:'recorded',inclusion_status:'included',exclusion_reasons:[],staff:{id:source==='field_1'?2:3,name:source==='field_1'?'Staff A':'Staff B'},package:{id:12,name:'Paket QA'},origin_reports:[{id:`report-${id}`,report_type:source,report_date:date}],invoice_id:null,payment_history_id:null});
const fields=[field('1','field_1','50.00','Air','2026-10-20'),field('2','field_2','30.00','Makanan','2026-10-21'),field('3','field_1','100.00','Dana baru','2026-10-21')];
const payment={...fields[0],identity:'payment:21',source:'payment',kind:'full',direction:'in',occurred_on:'2026-10-21',description:'Gateway belum lengkap',amount:'250000.10',currency:null,status:'pending',inclusion_status:'unresolved',exclusion_reasons:['source_incomplete'],staff:null,origin_reports:[{id:'report-2',report_type:'field_2',report_date:'2026-10-21',staff:{id:3,name:'Staff B'},package:{id:12,name:'Paket QA'}}],invoice_id:11,payment_history_id:21};
const totals={date_basis:'occurred_on',payment_timezone:'UTC',by_currency:{SAR:{payment_receipts:'0.00',payment_refunds:'0.00',operational_expenses:'80.00',internal_transfer_in:'100.00',internal_transfer_out:'0.00',net_flow:'-80.00'},IDR:{payment_receipts:'250000.10',payment_refunds:'1000.00',operational_expenses:'1000.00',internal_transfer_in:'0.00',internal_transfer_out:'0.00',net_flow:'248000.10'}},coverage:{status:'partial',unresolved_transactions_count:1,legacy_reports_excluded_count:2}};
async function open(t,{width=1440,role='admin',suffix='',invoiceEmpty=false}={}){
 const context=await browser.newContext({viewport:{width,height:1050},acceptDownloads:true});t.after(()=>context.close());
 const token='e30.'+Buffer.from(JSON.stringify({user_id:1,role,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.fixture';
 await context.addInitScript(({token,role})=>{localStorage.setItem('accessToken',token);localStorage.setItem('adminSession',JSON.stringify({accessToken:token,role}));},{token,role});
 const state={calls:[],errors:[],listError:0,summaryError:0,detailError:0,empty:false,exportError:false,role,release:null,delay:false,invoiceEmpty,userId:1,twoInstallments:false,detailDelay:false,releaseDetail:null,exportDelay:false,releaseExport:null};
 await context.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,route=>route.abort());
 await context.route('**/api/**',async route=>{
  const request=route.request(),url=new URL(request.url());state.calls.push({path:url.pathname,query:Object.fromEntries(url.searchParams),method:request.method()});
  const send=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  if(url.pathname.endsWith('/accounts/me/'))return send({id:state.userId,role:state.role,username:'Admin QA',is_active:true,report_format:null});
  if(url.pathname.endsWith('/unread-count/'))return send(env({unread_count:0}));
  if(url.pathname.endsWith('/finance-transactions/summary/')){if(state.delay)await new Promise(resolve=>state.release=resolve);return state.summaryError?send({detail:'Ringkasan ditolak'},state.summaryError):send(env(totals));}
  if(url.pathname.endsWith('/finance-transactions/cash-balance/'))return send(env({package_id:12,staff_id:2,as_of:url.searchParams.get('as_of'),by_currency:{SAR:{amount:null,known_amount:'20.00',opening:null,status:'unresolved',reasons:['opening_missing']},IDR:{amount:'0.00',known_amount:'0.00',opening:{amount:'0.00'},status:'complete',reasons:[]}}}));
  if(url.pathname.endsWith('/finance-transactions/export/')){if(state.exportDelay)await new Promise(resolve=>state.releaseExport=resolve);return state.exportError?send({detail:'Export ditolak'},403):route.fulfill({contentType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',headers:{'content-disposition':'attachment; filename="keuangan-transaksi.xlsx"'},body:Buffer.from([0x50,0x4b,0x03,0x04,0,0])});}
  if(url.pathname.endsWith('/finance-transactions/'))return state.listError?send({detail:'Daftar ditolak'},state.listError):send(pageData(state.empty?[]:url.searchParams.get('page')==='2'?[payment]:fields,state.empty?0:4,state.empty?1:2));
  if(url.pathname.includes('/finance-transactions/')){if(state.detailDelay)await new Promise(resolve=>state.releaseDetail=resolve);const row=[...fields,payment].find(row=>url.pathname.endsWith('/'+row.identity+'/'));return state.detailError?send({detail:'Sumber tidak ditemukan'},state.detailError):send(env(row));}
  if(url.pathname.endsWith('/paket/'))return send([{id:12,name:'Paket QA',group:'A'}]);
  if(url.pathname.endsWith('/accounts/users/'))return send(pageData([{id:2,username:'Staff A',role:'staff',is_active:true,report_format:'field_1'}]));
  if(url.pathname.endsWith('/payment/21/'))return send({id:21,invoice:11,invoice_number:'INV-QA',jamaah_name:'Jamaah QA',amount:'250000.10',currency:'IDR',status:'pending',payment_type:'full',payment_method:'bank_transfer',created_at:'2026-10-21T00:00:00Z'});
  if(url.pathname.endsWith('/payment/'))return send(pageData(state.twoInstallments?[{id:31,invoice:11,invoice_number:'INV-QA',jamaah_name:'Cicilan pertama',amount:'50.10',currency:'SAR',status:'success',payment_type:'installment',payment_method:'cash',created_at:'2026-10-21T00:00:00Z'},{id:32,invoice:11,invoice_number:'INV-QA',jamaah_name:'Cicilan kedua',amount:'50.10',currency:'SAR',status:'success',payment_type:'installment',payment_method:'cash',created_at:'2026-10-21T00:00:00Z'}]:state.invoiceEmpty?[]:[{id:21,invoice:11,invoice_number:'INV-QA',jamaah_name:'Jamaah QA',amount:'250000.10',currency:'IDR',status:'pending',payment_type:'full',payment_method:'bank_transfer',created_at:'2026-10-21T00:00:00Z'}]));
  return send(pageData([]));
 });
 const page=await context.newPage();page.setDefaultTimeout(6000);page.on('pageerror',error=>state.errors.push(error.message));
 await page.goto('http://127.0.0.1:5297/admin/payments'+suffix,{waitUntil:'domcontentloaded'});
 return {page,state};
}
test('one finance table keeps separate source rows and uses all-page server totals with incomplete coverage',async t=>{
 const{page,state}=await open(t);await page.getByRole('heading',{name:'Keuangan',exact:true}).waitFor();
 const table=page.locator('table:visible');await table.getByText('Air',{exact:true}).waitFor();
 assert.equal(await page.locator('table:visible').count(),1);
 assert.ok((await table.innerText()).includes('Lapangan 1'));assert.ok((await table.innerText()).includes('Lapangan 2'));
 assert.equal(await table.locator('tbody tr').count(),3);
 assert.ok((await page.getByRole('region',{name:'Ringkasan SAR',exact:true}).innerText()).includes('80 SAR'));
 assert.ok((await page.getByRole('region',{name:'Ringkasan IDR',exact:true}).innerText()).includes('250.000,10 IDR'));
 await page.getByText(/2 laporan lama belum memiliki rincian transaksi/).waitFor();
 assert.equal(await table.getByRole('link',{name:'Laporan asal report-1',exact:true}).getAttribute('href'),'/admin/reports?view=team&tab=notes&report=report-1');
 await table.getByRole('button',{name:'Detail transaksi Air',exact:true}).click();
 const dialog=page.getByRole('dialog');await dialog.getByText(fields[0].identity,{exact:true}).waitFor();await page.keyboard.press('Escape');
 await page.waitForFunction(()=>document.activeElement?.textContent?.includes('Detail'));
 await page.getByRole('button',{name:'Berikutnya',exact:true}).click();await page.locator('table:visible').getByText('Gateway belum lengkap',{exact:true}).waitFor();
 assert.ok((await page.locator('table:visible').innerText()).includes('unresolved'));
 assert.ok((await page.locator('table:visible').innerText()).includes('Mata uang belum terverifikasi'));
 assert.equal(state.calls.filter(row=>row.path.endsWith('/summary/')).length,1);
 assert.ok(!state.calls.some(row=>row.path==='/api/v1/payment/'));
 assert.ok(state.calls.every(row=>row.method==='GET'));assert.deepEqual(state.errors,[]);
});
test('combined period package staff source currency filters reach list summary cash and export without pagination totals',async t=>{
 const{page,state}=await open(t);await page.getByRole('heading',{name:'Keuangan',exact:true}).waitFor();
 await page.getByLabel('Tanggal mulai',{exact:true}).fill('2026-10-20');await page.getByLabel('Tanggal akhir',{exact:true}).fill('2026-10-21');
 await page.getByRole('button',{name:'Pilih paket',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Paket QA',exact:true}).click();
 await page.getByRole('button',{name:'Pilih petugas',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Staff A',exact:true}).click();
 await page.getByLabel('Sumber transaksi',{exact:true}).selectOption('field_1');await page.getByLabel('Mata uang transaksi',{exact:true}).selectOption('SAR');
 await page.getByRole('button',{name:'Terapkan filter',exact:true}).click();
 await page.getByRole('region',{name:'Saldo kas petugas',exact:true}).getByText('opening_missing',{exact:true}).waitFor();
 const expected={date_from:'2026-10-20',date_to:'2026-10-21',package_id:'12',staff_id:'2',source:'field_1',currency:'SAR'};
 const aggregate=state.calls.filter(row=>row.path.endsWith('/summary/')).at(-1);assert.deepEqual(aggregate.query,expected);
 const list=state.calls.filter(row=>row.path.endsWith('/finance-transactions/')).at(-1);assert.deepEqual(list.query,{...expected,page:'1',page_size:'25'});
 assert.deepEqual(state.calls.findLast(row=>row.path.endsWith('/cash-balance/')).query,{package_id:'12',staff_id:'2',as_of:'2026-10-21'});
 assert.ok(!(await page.getByRole('region',{name:'Saldo kas petugas',exact:true}).innerText()).includes('20 SAR'));
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Unduh Excel transaksi',exact:true}).click();assert.equal((await download).suggestedFilename(),'keuangan-transaksi.xlsx');
 assert.deepEqual(state.calls.findLast(row=>row.path.endsWith('/export/')).query,{...expected,file_type:'xlsx'});
 assert.deepEqual(state.errors,[]);
});
test('errors stay visible and retry never posts; empty differs from error and forbidden source detail has no cached content',async t=>{
 const{page,state}=await open(t);await page.getByRole('heading',{name:'Keuangan',exact:true}).waitFor();
 state.listError=403;state.summaryError=503;
 await page.getByRole('button',{name:'Muat ulang keuangan',exact:true}).click();await page.getByText('Daftar ditolak',{exact:true}).waitFor();await page.getByText('Ringkasan ditolak',{exact:true}).waitFor();
 assert.equal(await page.locator('table:visible').count(),0);
 state.listError=0;state.summaryError=0;state.empty=true;await page.getByRole('button',{name:'Muat ulang keuangan',exact:true}).click();await page.getByText('Tidak ada transaksi sesuai filter.',{exact:true}).waitFor();
 state.empty=false;await page.getByRole('button',{name:'Muat ulang keuangan',exact:true}).click();await page.locator('table:visible').getByText('Air',{exact:true}).waitFor();
 state.detailError=404;await page.locator('table:visible').getByRole('button',{name:'Detail transaksi Air',exact:true}).click();await page.getByRole('dialog').getByText('Sumber tidak ditemukan',{exact:true}).waitFor();
 assert.equal(await page.getByRole('dialog').getByText(fields[0].identity,{exact:true}).count(),0);
 assert.ok(state.calls.every(row=>row.method==='GET'));
});
test('mobile source actions remain inside workspace and invoice payment view retains existing verification',async t=>{
 const{page,state}=await open(t,{width:375});await page.getByRole('heading',{name:'Keuangan',exact:true}).waitFor();
 await page.getByRole('button',{name:'Berikutnya',exact:true}).click();
 await page.getByRole('link',{name:'Payment #21',exact:true}).filter({visible:true}).click();
 const dialog=page.getByRole('dialog');await dialog.getByRole('heading',{name:'Detail Pembayaran',exact:true}).waitFor();await page.keyboard.press('Escape');
 assert.equal(await page.locator('button[title="Verifikasi Transfer"]:visible').count(),1);
 assert.ok(state.calls.some(row=>row.path==='/api/v1/payment/'&&row.query.invoice==='11'));
 assert.equal(state.calls.filter(row=>row.path==='/api/v1/payment/'&&!row.query.invoice).length,0);
 assert.deepEqual(state.errors,[]);
});
test('staff cannot request global finance including after an active admin account changes',async t=>{
 const{page,state}=await open(t);await page.getByRole('heading',{name:'Keuangan',exact:true}).waitFor();
 await page.locator('table:visible').getByText('Air',{exact:true}).waitFor();await page.getByRole('region',{name:'Ringkasan SAR',exact:true}).waitFor();
 const before=state.calls.filter(row=>row.path.includes('/finance-transactions/')).length;
 state.role='staff';state.userId=2;await page.evaluate(async()=>{const token='e30.'+btoa(JSON.stringify({user_id:2,role:'staff',exp:Math.floor(Date.now()/1000)+3600}))+'.fixture';localStorage.setItem('accessToken',token);localStorage.setItem('adminSession',JSON.stringify({accessToken:token,role:'staff'}));const{useAuthStore}=await import('/src/stores/authStore.ts');useAuthStore.setState({accessToken:token,role:'staff',userId:2});});
 await page.getByText(/Akses halaman dibatasi|Akses Keuangan ditolak/).first().waitFor();
 assert.equal(await page.getByRole('region',{name:'Ringkasan SAR',exact:true}).count(),0);
 assert.equal(state.calls.filter(row=>row.path.includes('/finance-transactions/')).length,before);
 const other=await open(t,{role:'staff'});await other.page.getByText(/Akses halaman dibatasi|Akses Keuangan ditolak/).first().waitFor();assert.equal(other.state.calls.filter(row=>row.path.includes('/finance-transactions/')).length,0);
});

test('payment source deep link opens the exact existing payment even outside the visible invoice page',async t=>{
 const{page,state}=await open(t,{suffix:'?invoice=11&payment=21',invoiceEmpty:true});
 await page.getByRole('dialog').getByRole('heading',{name:'Detail Pembayaran',exact:true}).waitFor();
 assert.ok(state.calls.some(row=>row.path==='/api/v1/payment/21/'));
 assert.ok(state.calls.every(row=>row.method==='GET'));
});

test('invoice view preserves two installments with equal invoice type amount and date as separate payments',async t=>{
 const{page,state}=await open(t);await page.getByRole('heading',{name:'Keuangan',exact:true}).waitFor();
 state.twoInstallments=true;await page.goto('http://127.0.0.1:5297/admin/payments?invoice=11');
 const table=page.locator('table:visible');await table.getByText('Cicilan pertama',{exact:true}).waitFor();
 await table.getByText('Cicilan kedua',{exact:true}).waitFor();assert.equal(await table.locator('tbody tr').count(),2);
});

test('reopening source detail clears prior content before a fresh access check finishes',async t=>{
 const{page,state}=await open(t);const button=page.locator('table:visible').getByRole('button',{name:'Detail transaksi Air',exact:true});
 await button.click();await page.getByRole('dialog').getByText(fields[0].identity,{exact:true}).waitFor();await page.keyboard.press('Escape');
 state.detailDelay=true;state.detailError=404;await button.click();await page.getByRole('dialog').waitFor({state:'visible'});
 try {assert.equal(await page.getByRole('dialog').getByText(fields[0].identity,{exact:true}).count(),0);}
 finally {state.detailDelay=false;state.releaseDetail?.();}
 await page.getByRole('dialog').getByText('Sumber tidak ditemukan',{exact:true}).waitFor();
});

test('export rejects JSON errors and drops downloads when its filter scope changed while pending',async t=>{
 const{page,state}=await open(t);await page.locator('table:visible').getByText('Air',{exact:true}).waitFor();const downloads=[];page.on('download',download=>downloads.push(download));
 state.exportError=true;await page.getByRole('button',{name:'Unduh Excel transaksi',exact:true}).click();await page.getByText('Export ditolak',{exact:true}).waitFor();assert.equal(downloads.length,0);
 state.exportError=false;state.exportDelay=true;const pending=page.waitForRequest(request=>request.url().includes('/finance-transactions/export/'));
 await page.getByRole('button',{name:'Unduh Excel transaksi',exact:true}).click();await pending;
 assert.equal(await page.getByRole('button',{name:'Unduh Excel transaksi',exact:true}).isDisabled(),true);
 await page.getByLabel('Mata uang transaksi',{exact:true}).selectOption('IDR');await page.getByRole('button',{name:'Terapkan filter',exact:true}).click();
 await page.waitForResponse(response=>response.url().includes('/finance-transactions/summary/')&&response.url().includes('currency=IDR'));
 state.exportDelay=false;state.releaseExport();
 await page.waitForFunction(()=>[...document.querySelectorAll('button')].find(node=>node.textContent==='Unduh Excel transaksi')?.disabled===false);
 assert.equal(downloads.length,0);assert.ok(state.calls.every(row=>row.method==='GET'));
});
