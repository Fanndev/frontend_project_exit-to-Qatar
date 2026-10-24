import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const bundle = await build({ entryPoints: ['src/features/admin-finance/paymentRecords.ts'], bundle: true, write: false, platform: 'node', format: 'esm', plugins: [{ name: 'boundary', setup(b) {
  b.onResolve({filter:/services\/axios$|stores\/authStore$/},a=>({path:a.path,namespace:'boundary'}));
  b.onLoad({filter:/.*/,namespace:'boundary'},a=>({contents:a.path.includes('axios')?'export default {request:c=>globalThis.paymentTest.http(c)}':'export const useAuthStore={getState:()=>globalThis.paymentTest.auth}'}));
}}] });
const records = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const invoice = {id:11,invoice_number:'INV-SYNTHETIC',currency:'SAR',currency_status:'known',total_amount:'1500.25',remaining_amount:'1500.25',status:'pending',due_date:null,created_at:'2026-10-24T00:00:00Z',updated_at:'2026-10-24T00:00:00Z',package:{id:12,name:'Paket QA'}};
const row = {identity:'invoice:11',record_type:'invoice',source:'invoice',kind:'invoice',direction:null,occurred_on:'2026-10-24',date_basis:'invoice_created_at',date_timezone:'UTC',description:'INV-SYNTHETIC',amount:null,currency:'SAR',transaction_status:null,inclusion_status:'not_applicable',exclusion_reasons:['not_a_transaction'],staff:null,package:invoice.package,origin_reports:[],invoice_id:11,payment_history_id:null,jamaah:{id:5,full_name:'Jamaah sintetis'},invoice};
const env = data=>({status:true,data});
test('record/summary money stays an exact decimal string even for large all-page totals',()=>{
 assert.equal(records.paymentMoney({currency:'SAR'},'999999999999999.99'),'SAR 999.999.999.999.999,99');
 assert.equal(records.paymentMoney({currency:'IDR'},'50.10'),'Rp 50,10');
 assert.equal(records.paymentMoney({currency:null},'20.00'),'20 (Mata uang belum terverifikasi)');
 assert.equal(records.paymentMoney({currency:'SAR'},null),'—');
});
test('unpaid invoice retains null transaction and exact invoice metadata',()=>{
 assert.deepEqual(records.readPaymentRecord(row),row);
 for(const changes of [{amount:'0.00'},{direction:'in'},{identity:'invoice:12'},{transaction_status:'success'},{invoice:null}]) assert.throws(()=>records.readPaymentRecord({...row,...changes}));
});
test('installments preserve identity, invoice status never replaces failed transaction, field rows have no invoice',()=>{
 const payment={...row,record_type:'payment',identity:'payment:21',source:'payment',kind:'installment',direction:'in',amount:'50.10',transaction_status:'failed',inclusion_status:'excluded',exclusion_reasons:['payment_not_success'],payment_history_id:21,date_basis:'occurred_on',invoice:{...invoice,status:'fully_paid',remaining_amount:'0.00'}};
 assert.equal(records.readPaymentRecord(payment).transaction_status,'failed');
 assert.equal(records.readPaymentRecord({...payment,identity:'payment:22',payment_history_id:22}).identity,'payment:22');
 const field={...payment,identity:'field:680c184b-f872-4f56-92ea-e463cd86bdb1',record_type:'field',source:'field_1',kind:'operational_expense',direction:'out',transaction_status:'recorded',invoice:null,jamaah:null,invoice_id:null,payment_history_id:null,date_timezone:null};
 assert.equal(records.readPaymentRecord(field).invoice,null);
 assert.equal(records.readPaymentRecord({...payment,currency:null,inclusion_status:'unresolved'}).currency,null);
});
test('server query uses ten rows and separate invoice/transaction status; staff scope fails closed',()=>{
 assert.deepEqual(records.paymentRecordsQuery({page:2,search:'Jamaah',source:'invoice',currency:'unresolved',invoice_status:'pending',transaction_status:'failed'},'admin'),{page:2,page_size:10,search:'Jamaah',source:'invoice',currency:'unresolved',invoice_status:'pending',transaction_status:'failed'});
 for(const input of [{page:0},{page:1,source:'other'},{page:1,date_from:'2026-02-31'},{page:1,invoice_status:'success'},{page:1,staff_id:'2'}]) assert.throws(()=>records.paymentRecordsQuery(input,'staff'));
 assert.deepEqual(records.summaryFilters({page:2,search:'x',source:'invoice',currency:'unresolved',invoice_status:'pending',date_from:'2026-10-01'}),{page:1,date_from:'2026-10-01'});
});
test('staff list and PDF allowed, stale role/account blocks all transport',async()=>{
 const calls=[];globalThis.paymentTest={auth:{accessToken:'staff',role:'staff',userId:2},http:async c=>{calls.push(c);return {data:env([row]),pagination:{}};}};
 const client=records.createPaymentRecordsApi('staff','staff',new AbortController().signal);
 globalThis.paymentTest.http=async c=>{calls.push(c);return {data:{...env([row]),pagination:{count:1,num_pages:1,next:null,previous:null}}};};
 assert.equal((await client.list({page:1})).items[0].identity,'invoice:11');
 assert.equal(calls[0].url,'/v1/admin/reports/payment-records/');
 assert.deepEqual(calls[0].params,{page:1,page_size:10});
 globalThis.paymentTest.http=async c=>{calls.push(c);return {status:200,data:new Blob(['%PDF-fixture']),headers:{'content-type':'application/pdf','content-disposition':'attachment; filename="invoice-server.pdf"'}};};
 assert.equal((await client.pdf(11)).filename,'invoice-server.pdf');
 assert.equal(calls.at(-1).url,'/v1/invoice/11/download-pdf/');
 globalThis.paymentTest.auth={accessToken:'staff',role:'admin',userId:2};
 await assert.rejects(client.list({page:1}));await assert.rejects(client.pdf(11));assert.equal(calls.length,2);
});
test('PDF rejects JSON, HTML, wrong signature, missing filename, and HTTP errors even with a PDF body',async()=>{
 globalThis.paymentTest={auth:{accessToken:'a',role:'admin',userId:1}};const client=records.createPaymentRecordsApi('a','admin',new AbortController().signal);
 for(const response of [{status:403,data:new Blob(['%PDF-x']),headers:{'content-type':'application/pdf','content-disposition':'attachment; filename="x.pdf"'}},{status:200,data:new Blob(['{"detail":"denied"}']),headers:{'content-type':'application/json'}},{status:200,data:new Blob(['<html>']),headers:{'content-type':'text/html'}},{status:200,data:new Blob(['broken']),headers:{'content-type':'application/pdf','content-disposition':'attachment; filename="x.pdf"'}},{status:200,data:new Blob(['%PDF-x']),headers:{'content-type':'application/pdf'}}]) {
  globalThis.paymentTest.http=async()=>response;await assert.rejects(client.pdf(11));
 }
 globalThis.paymentTest.http=async()=>{throw {response:{data:new Blob(['{"detail":"Tidak diizinkan"}'])}};};await assert.rejects(client.pdf(11),/Tidak diizinkan/);
});
test('late invoice, detail, and PDF responses are discarded after logout/account switch',async()=>{
 for(const method of [a=>a.pdf(11),a=>a.detail('invoice:11'),a=>a.invoice(11)]) {
  let resolve;globalThis.paymentTest={auth:{accessToken:'a',role:'admin',userId:1},http:()=>new Promise(done=>resolve=done)};
  const client=records.createPaymentRecordsApi('a','admin',new AbortController().signal),pending=method(client);
  globalThis.paymentTest.auth={accessToken:'b',role:'admin',userId:7};resolve({data:env(row)});await assert.rejects(pending,/Sesi/);
 }
});
