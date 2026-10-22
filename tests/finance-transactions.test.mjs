import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const bundle = await build({ entryPoints:['src/features/admin-finance/financeTransactions.ts'], bundle:true, write:false, platform:'node', format:'esm', plugins:[{
  name:'http-auth-boundary', setup(b) {
    b.onResolve({filter:/services\/axios$|stores\/authStore$/},args=>({path:args.path,namespace:'boundary'}));
    b.onLoad({filter:/.*/,namespace:'boundary'},args=>({contents:args.path.includes('axios')
      ? 'export default {request: config => globalThis.financeTest.http(config)}'
      : 'export const useAuthStore={getState:()=>globalThis.financeTest.auth}'}));
  }
}] });
const finance = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const row = {identity:'field:680c184b-f872-4f56-92ea-e463cd86bdbc',source:'field_1',kind:'operational_expense',direction:'out',occurred_on:'2026-10-20',description:'Air',amount:'50.20',currency:'SAR',status:'recorded',inclusion_status:'included',exclusion_reasons:[],staff:{id:2,name:'Staff A'},package:{id:12,name:'Paket QA'},origin_reports:[{id:'report-a',report_type:'field_1',report_date:'2026-10-20'}],invoice_id:null,payment_history_id:null};
const summary = {date_basis:'occurred_on',payment_timezone:'UTC',by_currency:Object.fromEntries(['SAR','IDR'].map(currency=>[currency,{payment_receipts:currency==='SAR'?'100.10':'250000.00',payment_refunds:'0.00',operational_expenses:currency==='SAR'?'80.30':'1000.00',internal_transfer_in:'500.00',internal_transfer_out:'20.00',net_flow:currency==='SAR'?'19.80':'249000.00'}])),coverage:{status:'partial',unresolved_transactions_count:1,legacy_reports_excluded_count:3}};
const envelope = data=>({status:true,data});
test('ledger parser retains source identity, exact money, nullable staff and unresolved original currency',()=>{
  assert.deepEqual(finance.readFinanceRow(row),row);
  const payment={...row,identity:'payment:21',source:'payment',kind:'full',direction:'in',currency:null,status:'pending',inclusion_status:'unresolved',exclusion_reasons:['source_incomplete'],staff:null,package:null,origin_reports:[],invoice_id:11,payment_history_id:21};
  assert.deepEqual(finance.readFinanceRow(payment),payment);
  for(const patch of [{identity:'payment:22'},{currency:'USD'},{amount:'1e3'},{occurred_on:'2026-02-31'},{inclusion_status:'paid'}]) assert.throws(()=>finance.readFinanceRow({...row,...patch}));
  const result=finance.readFinanceSummary(envelope(summary));
  assert.equal(result.by_currency.SAR.operational_expenses,'80.30');
  assert.equal(result.by_currency.IDR.payment_receipts,'250000.00');
  assert.equal(result.coverage.legacy_reports_excluded_count,3);
  assert.throws(()=>finance.readFinanceSummary(envelope({...summary,by_currency:{SAR:summary.by_currency.SAR}})));
});
test('finance filters whitelist server parameters and validate periods without accepting forbidden staff scope',()=>{
  assert.deepEqual(finance.financeQuery({page:2,date_from:'2026-10-20',date_to:'2026-10-21',package_id:'12',staff_id:'2',source:'field_1',currency:'SAR',invoice:11}),{page:2,page_size:25,date_from:'2026-10-20',date_to:'2026-10-21',package_id:12,staff_id:2,source:'field_1',currency:'SAR'});
  for(const input of [{page:0},{page:1,date_from:'2026-10-22',date_to:'2026-10-21'},{page:1,source:'field_3'},{page:1,staff_id:'2abc'},{page:1,currency:'USD'}]) assert.throws(()=>finance.financeQuery(input));
});
test('finance API uses aggregate endpoints and rejects staff and stale sessions before any transport',async()=>{
  const calls=[];
  globalThis.financeTest={auth:{accessToken:'admin-a',role:'admin',userId:1},http:async config=>{
    calls.push(config);
    return {data:config.url.endsWith('/summary/')?envelope(summary):config.url.endsWith('/'+row.identity+'/')?envelope(row):{...envelope([row]),pagination:{count:30,num_pages:2,next:'?page=2',previous:null}}};
  }};
  const api=finance.createFinanceApi('admin-a','admin',new AbortController().signal);
  assert.equal((await api.list({page:2})).count,30);
  assert.equal((await api.summary({page:2})).by_currency.SAR.operational_expenses,'80.30');
  assert.equal((await api.detail(row.identity)).description,'Air');
  assert.equal(calls[0].url,'/v1/admin/reports/finance-transactions/');
  assert.deepEqual(calls[0].params,{page:2,page_size:25});
  assert.deepEqual(calls[1].params,{});
  assert.equal(calls[2].url,'/v1/admin/reports/finance-transactions/'+row.identity+'/');
  assert.equal(calls[0].headers.Authorization,'Bearer admin-a');
  globalThis.financeTest.auth={accessToken:'staff-b',role:'staff',userId:2};
  for(const target of [api,finance.createFinanceApi('staff-b','staff',new AbortController().signal)]) {
    await assert.rejects(target.list({page:1}));
    await assert.rejects(target.summary({page:1}));
    await assert.rejects(target.export({page:1}));
    await assert.rejects(target.detail(row.identity));
  }
  assert.equal(calls.length,3);
});
test('late aggregate response cannot be returned to a changed account',async()=>{
  let resolve;
  globalThis.financeTest={auth:{accessToken:'admin-a',role:'admin',userId:1},http:()=>new Promise(done=>{resolve=done;})};
  const api=finance.createFinanceApi('admin-a','admin',new AbortController().signal);
  const pending=api.summary({page:1});
  globalThis.financeTest.auth={accessToken:'admin-b',role:'admin',userId:7};
  resolve({data:envelope(summary)});
  await assert.rejects(pending,/Sesi/);
});
