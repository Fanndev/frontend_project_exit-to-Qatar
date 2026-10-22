import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{build}=createRequire(require.resolve('vite/package.json'))('esbuild');
const code=await build({entryPoints:['src/stores/authStore.ts'],bundle:true,write:false,platform:'node',format:'esm',plugins:[{name:'auth-transport',setup(b){
 b.onResolve({filter:/services\/axios$|react-toastify|utils\/handleError$/},args=>({path:args.path,namespace:'boundary'}));
 b.onLoad({filter:/.*/,namespace:'boundary'},args=>({contents:args.path.includes('axios')?'export const publicApi={get:async()=>({data:globalThis.authReload.account})}; export default publicApi':args.path.includes('react-toastify')?'export const toast={info(){},error(){},success(){}}':'export function handleApiError(){}'}));
}}]});
const url='data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].text).toString('base64');
const token=id=>'e30.'+Buffer.from(JSON.stringify({user_id:id,exp:Math.floor(Date.now()/1000)+3600,jti:'login-'+id})).toString('base64url')+'.fixture';
const key='field-finance-pending:v1';
function setup(){const session=new Map([[key,'original own request']]),local=new Map([['accessToken',token(2)],['adminSession',JSON.stringify({accessToken:token(2),role:'staff'})]]);
 const store=values=>({getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)});
 globalThis.window={addEventListener(){}};globalThis.localStorage=store(local);globalThis.sessionStorage=store(session);return{session,local};
}
async function load(){return(await import(url+'#'+crypto.randomUUID())).useAuthStore;}
function cleanup(){delete globalThis.window;delete globalThis.localStorage;delete globalThis.sessionStorage;}
test('logout removes field recovery even when the report editor was never imported in this document',async()=>{
 const{session}=setup();try{const auth=await load();assert.equal(session.size,1);auth.getState().clearSession();assert.equal(session.size,0);}finally{cleanup();}
});
test('adopting another stored login clears recovery before the new account can open reports',async()=>{
 const{session,local}=setup();try{const auth=await load();local.set('accessToken',token(3));local.set('adminSession',JSON.stringify({accessToken:token(3),role:'staff'}));auth.getState().syncStoredSession();assert.equal(auth.getState().userId,3);assert.equal(session.size,0);}finally{cleanup();}
});

test('ordinary loading updates preserve the recovery capsule for the same account session',async()=>{
 const{session}=setup();try{const auth=await load();auth.setState({isLoading:true});auth.setState({isLoading:false});assert.equal(session.size,1);}finally{cleanup();}
});
test('invalid stored authentication removes recovery before the editor is loaded',async()=>{
 const{session,local}=setup();try{local.delete('adminSession');const auth=await load();assert.equal(auth.getState().accessToken,'');assert.equal(session.size,0);}finally{cleanup();}
});
