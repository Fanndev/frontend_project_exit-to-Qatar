import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url),{build}=createRequire(require.resolve('vite/package.json'))('esbuild');
const code=await build({entryPoints:['src/features/team-notes/report-editor/editorDraft.ts'],bundle:true,write:false,platform:'node',format:'esm',plugins:[{name:'session-boundary',setup(b){
 b.onResolve({filter:/stores\/authStore$/},args=>({path:args.path,namespace:'boundary'}));b.onLoad({filter:/.*/,namespace:'boundary'},()=>({contents:'export const useAuthStore={getState:()=>globalThis.reloadTest.auth,subscribe:fn=>globalThis.reloadTest.listeners.push(fn)}'}));
}}]});
const moduleUrl='data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].text).toString('base64');
const token=(id,jti)=>'e30.'+Buffer.from(JSON.stringify({user_id:id,jti,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.private-signature';
const input=()=>({input_version:2,request_id:'680c184b-f872-4f56-92ea-e463cd86bdbc',package:12,report_type:'field_2',report_date:'2026-10-23',preview_token:'must-not-retain-preview',report_data:{notes:'Manual own input',transactions:[{transaction_id:'1d8c61ab-b151-4365-93f2-3ff7497d6601',kind:'operational_funding',occurred_on:'2026-10-23',currency:'SAR',amount:'100.10',description:'Dana penugasan'}],opening_balances:[],cash_checks:[]}});
async function fresh(){globalThis.reloadTest.listeners=[];return import(moduleUrl+'#reload='+crypto.randomUUID());}
function setup(){const values=new Map();globalThis.window={};globalThis.sessionStorage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};globalThis.reloadTest={auth:{accessToken:token(2,'session-a'),role:'staff',userId:2},listeners:[]};return values;}
function cleanup(){delete globalThis.window;delete globalThis.sessionStorage;}
test('uncertain request survives a complete module reload without copying auth credentials or preview tokens',async()=>{
 const values=setup();try{const before=await fresh(),prepared=input();before.rememberFieldAttempt(prepared);prepared.report_data.transactions[0].amount='999.00';
 assert.equal(values.size,1);const stored=[...values.values()][0];assert.ok(!stored.includes(globalThis.reloadTest.auth.accessToken));assert.ok(!stored.includes('private-signature'));assert.ok(!stored.includes('must-not-retain-preview'));
 const after=await fresh(),recovered=after.pendingFieldAttempt();const expected=input();delete expected.preview_token;assert.deepEqual(recovered,expected);
 after.clearFieldAttempt();assert.equal(values.size,0);assert.equal((await fresh()).pendingFieldAttempt(),undefined);
 }finally{cleanup();}
});
test('logout or a new login clears stored recovery even when no editor is open',async()=>{
 const values=setup();try{let model=await fresh();model.rememberFieldAttempt(input());assert.equal(values.size,1);model=await fresh();
 globalThis.reloadTest.auth={accessToken:token(3,'session-b'),role:'staff',userId:3};globalThis.reloadTest.listeners.forEach(fn=>fn());assert.equal(model.pendingFieldAttempt(),undefined);assert.equal(values.size,0);
 globalThis.reloadTest.auth={accessToken:token(2,'session-a'),role:'staff',userId:2};assert.equal((await fresh()).pendingFieldAttempt(),undefined);
 model=await fresh();model.rememberFieldAttempt(input());globalThis.reloadTest.auth={accessToken:'',role:null,userId:0};globalThis.reloadTest.listeners.forEach(fn=>fn());assert.equal(values.size,0);
 }finally{cleanup();}
});
test('invalid persisted input is discarded rather than offered as an executable financial request',async()=>{
 const values=setup();try{const model=await fresh();model.rememberFieldAttempt(input());assert.equal(values.size,1);const key=[...values.keys()][0],stored=JSON.parse(values.get(key));
 for(const malformed of ['{bad json',JSON.stringify({...stored,version:99}),JSON.stringify({...stored,input:{...stored.input,request_id:'invalid'}}),JSON.stringify({...stored,input:{...stored.input,report_type:'hotel'}})]){values.set(key,malformed);assert.equal((await fresh()).pendingFieldAttempt(),undefined);assert.equal(values.size,0);}
 }finally{cleanup();}
});
test('blocked recovery storage prevents starting a financial attempt',async()=>{
 setup();try{const model=await fresh();globalThis.sessionStorage.setItem=()=>{throw new Error('Quota denied');};assert.throws(()=>model.rememberFieldAttempt(input()),/pemulihan/);assert.equal(model.pendingFieldAttempt(),undefined);}finally{cleanup();}
});

test('a new login for the same user cannot recover the previous login attempt',async()=>{
 const values=setup();try{const first=await fresh();first.rememberFieldAttempt(input());assert.equal(values.size,1);const reloaded=await fresh();
 globalThis.reloadTest.auth={accessToken:token(2,'different-login'),role:'staff',userId:2};globalThis.reloadTest.listeners.forEach(fn=>fn());assert.equal(reloaded.pendingFieldAttempt(),undefined);assert.equal(values.size,0);
 globalThis.reloadTest.auth={accessToken:token(2,'session-a'),role:'staff',userId:2};assert.equal((await fresh()).pendingFieldAttempt(),undefined);
 }finally{cleanup();}
});
