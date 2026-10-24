import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source=await readFile(new URL('../src/features/admin-navigation/navigation.ts',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});
const navigation=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputText).toString('base64'));
test('unified payments keeps staff invoice operations while retaining global finance restrictions',()=>{
 for(const role of ['super_admin','staff']) {
  const items=navigation.getNavigationGroups(role).flatMap(group=>group.items);
  assert.equal(items.find(item=>item.label==='Kwitansi'),undefined);
  assert.equal(items.find(item=>item.label==='Pembayaran').href,'/admin/payments');
  assert.equal(items.find(item=>item.label==='Refund').href,'/admin/refunds');
  for(const pathname of ['/admin/payments','/admin/invoices','/admin/invoices/42'])assert.equal(navigation.isAdminRouteAllowed(role,{pathname,search:'?page=2&currency=SAR'}),true);
  assert.equal(navigation.isNavigationItemActive(items.find(item=>item.label==='Pembayaran'),{pathname:'/admin/payments',search:'?invoice=42&currency=SAR'}),true);
  assert.equal(navigation.isAdminRouteAllowed(role,{pathname:'/admin/reports',search:'?view=receipts'}),role==='super_admin');
  assert.equal(Boolean(items.find(item=>item.label==='Laporan Kwitansi')),role==='super_admin');
 }
});
