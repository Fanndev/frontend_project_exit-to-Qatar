import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const runtime = { calls: [], successes: [], post: async () => ({ data: { status: true, data: {} } }) };
globalThis.__guestCurrency = runtime;
const bundle = await build({ stdin: { contents: `export {useBookingStore} from './src/stores/bookingStore'; export {useJamaahStore} from './src/stores/useJamaahStore'; export {default as paymentStore} from './src/stores/paymentStore'; export {guestPaymentRequest} from './src/services/guestPayment'; export * from './src/utils/guestPayment';`, resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm',
  plugins: [{ name: 'http-boundary', setup(b) {
    b.onResolve({ filter: /(?:services\/|\.\/)axios|utils\/handleError|react-toastify/ }, a => ({ path: a.path, namespace: 'boundary' }));
    b.onLoad({ filter: /.*/, namespace: 'boundary' }, a => ({ contents: a.path.includes('axios')
      ? `const api = {post: (...args) => {globalThis.__guestCurrency.calls.push(args); return globalThis.__guestCurrency.post(...args)}}; export const publicApi=api; export default api;`
      : a.path.includes('handleError') ? 'export const handleApiError=()=>{};'
      : 'export const toast={success:message=>globalThis.__guestCurrency.successes.push(message)};', loader: 'js' }));
  }}],
});
const { useBookingStore: booking, useJamaahStore: jamaah, paymentStore: payment, guestPaymentRequest, moneyDifference } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const invoice = { id: 70, invoice_number: 'INV-70', currency: 'IDR', total_amount: '7500000.25', dp_amount: '1000000.25', remaining_amount: '7500000.25', status: 'pending' };
const response = (currency='IDR', token='owner-one') => ({ registration_token: token, data: {id: 7, service_type:'full_package', package: {id:1}, invoice: {...invoice,currency} } });
const bind = (currency='IDR') => booking.getState().setRegistration(response(currency));
beforeEach(() => { booking.getState().resetBooking(); booking.getState().setSelectedPaket({id:1}); runtime.calls=[]; runtime.successes=[]; runtime.post=async()=>({data:{status:true,data:{}}}); });

test('registration sends the explicitly chosen currency and retains the server invoice and owner token', async () => {
  runtime.post=async()=>({data:response('SAR')});
  await jamaah.getState().createData({package_id:1,variant_id:2,currency:'SAR',passport_photo:new File(['p'],'passport.png'),payment_type:'full'});
  assert.equal(runtime.calls[0][1].get('currency'),'SAR');
  assert.equal(booking.getState().currentInvoice.currency,'SAR');
  assert.equal(booking.getState().registrationToken,'owner-one');
});
test('registration requires a currency before making a request', async () => {
  await assert.rejects(jamaah.getState().createData({package_id:1,passport_photo:new File(['p'],'p.png')}), /mata uang/i);
  assert.equal(runtime.calls.length,0);
});
test('late registration cannot replace a newly selected package or permit duplicate submission', async () => {
  let finish; runtime.post=()=>new Promise(resolve=>{finish=resolve});
  const payload={package_id:1,currency:'IDR',passport_photo:new File(['p'],'p.png'),payment_type:'full'};
  const saving=jamaah.getState().createData(payload);
  await assert.rejects(jamaah.getState().createData(payload), /diproses/i);
  booking.getState().setSelectedPaket({id:2});
  finish({data:response()});
  assert.equal(await saving,null);
  assert.equal(booking.getState().currentInvoice,null);
  assert.equal(booking.getState().registrationToken,null);
});
test('selection uses an invoice-bound header, locks currency, and omits client full/DP amounts', async () => {
  bind('SAR');
  await jamaah.getState().selectPaymentMethod({invoice_number:'INV-70',payment_method:'cash',payment_type:'full',amount:999});
  const [,body,config]=runtime.calls[0];
  assert.equal(body.currency,'SAR'); assert.equal('amount' in body,false);
  assert.equal(config.headers['X-Registration-Token'],'owner-one');
  assert.equal(body.payment_method,'cash');
});
test('custom Full Package DP keeps the exact invoice-currency amount for transfer proof', async () => {
  bind();
  await payment.getState().uploadGenericProof({invoice_number:'INV-70',payment_method:'bank_transfer',payment_type:'dp',amount:'2000000.25',photo:new File(['p'],'proof.png')});
  const [,body,config]=runtime.calls[0];
  assert.equal(body.get('amount'),'2000000.25');
  assert.equal(body.get('currency'),'IDR');
  assert.equal(config.headers['X-Registration-Token'],'owner-one');
});
test('custom DP below invoice minimum or above remaining is rejected before payment HTTP', async () => {
  bind();
  for (const amount of ['999999.99','7500000.26'])
    await assert.rejects(payment.getState().uploadGenericProof({invoice_number:'INV-70',payment_method:'bank_transfer',payment_type:'dp',amount,photo:new File(['p'],'proof.png')}));
  assert.equal(runtime.calls.length,0);
});
test('cash IDR, transfer SAR, gateway and unresolved currency never reach payment endpoints', async () => {
  for(const [currency,method] of [['IDR','cash'],['SAR','manual_transfer'],['IDR','payment_gateway'],[null,'cash']]) {
    booking.getState().setRegistration(response(currency));
    await assert.rejects(jamaah.getState().selectPaymentMethod({invoice_number:'INV-70',payment_method:method,payment_type:'full'}));
  }
  assert.equal(runtime.calls.length,0);
});
test('a lookup or different invoice cannot borrow the registration token', async () => {
  bind();
  await assert.rejects(payment.getState().uploadGenericProof({invoice_number:'INV-OTHER',payment_method:'bank_transfer',payment_type:'full',photo:new File(['p'],'p.png')}));
  booking.getState().setCurrentInvoice({...invoice,id:71,invoice_number:'INV-71'});
  await assert.rejects(jamaah.getState().selectPaymentMethod({invoice_number:'INV-71',payment_method:'manual_transfer',payment_type:'full'}));
  assert.equal(booking.getState().registrationToken,null); assert.equal(runtime.calls.length,0);
});
test('proof upload keeps decimal installments intact and returns the raw pending response', async () => {
  bind(); booking.getState().setCurrentInvoice({...invoice,status:'dp_paid',remaining_amount:'6500000.00'});
  const pending={message:'Menunggu verifikasi',payment_history_id:8,status:'pending',currency:'IDR',amount:'500000.25'};
  runtime.post=async()=>({data:pending});
  assert.deepEqual(await payment.getState().uploadGenericProof({invoice_number:'INV-70',payment_method:'bank_transfer',payment_type:'installment',amount:'500000.25',photo:new File(['p'],'p.png')}),pending);
  const [,body,config]=runtime.calls[0];
  assert.equal(body.get('currency'),'IDR'); assert.equal(body.get('amount'),'500000.25');
  assert.equal(config.headers['X-Registration-Token'],'owner-one');
});
test('proof failures are thrown with the server validation, never treated as success', async () => {
  bind(); const failure={response:{status:400,data:{detail:'Masih ada pembayaran pending'}}};
  runtime.post=async()=>{throw failure};
  await assert.rejects(payment.getState().uploadBankTransfer({invoice_id:70,payment_type:'full',transfer_proof:new File(['p'],'p.png')}),e=>e===failure);
  assert.deepEqual(runtime.successes,[]);
});
test('late proof upload and double clicks cannot show success under a changed booking', async () => {
  bind(); let finish; runtime.post=()=>new Promise(resolve=>{finish=resolve});
  const payload={invoice_number:'INV-70',payment_method:'bank_transfer',payment_type:'full',photo:new File(['p'],'p.png')};
  const saving=payment.getState().uploadGenericProof(payload);
  await assert.rejects(payment.getState().uploadGenericProof(payload),/diproses/i);
  booking.getState().resetBooking(); finish({data:{status:'pending'}});
  assert.equal(await saving,null); assert.deepEqual(runtime.successes,[]);
});
test('Visa only rejects DP/installments and invalid amounts never reach the server', async () => {
  bind(); booking.getState().setCurrentJamaah({...response().data,service_type:'visa_only'});
  await assert.rejects(jamaah.getState().selectPaymentMethod({invoice_number:'INV-70',payment_method:'manual_transfer',payment_type:'dp'}));
  for(const amount of ['1e5','1.001','0','-1','7500000.26']) {
    await assert.rejects(payment.getState().uploadGenericProof({invoice_number:'INV-70',payment_method:'bank_transfer',payment_type:'installment',amount,photo:new File(['p'],'p.png')}));
  }
  assert.equal(runtime.calls.length,0);
});
test('selection and QR creation cannot use installments even on a DP-paid invoice', async () => {
  bind(); booking.getState().setCurrentInvoice({...invoice,status:'dp_paid',remaining_amount:'6500000.00'});
  for(const path of ['/v1/jamaah/payment/select/','/v1/payment/qris-manual/']) {
    const payload={invoice_number:'INV-70',payment_method:path.includes('select')?'manual_transfer':'manual_qris',payment_type:'installment',amount:'500000.25'};
    await assert.rejects(guestPaymentRequest(payload,path,{...payload}));
  }
  assert.equal(runtime.calls.length,0);
});
test('late registration failures are ignored when the booking context changes', async () => {
  let reject; runtime.post=()=>new Promise((_,fail)=>{reject=fail});
  const saving=jamaah.getState().createData({package_id:1,currency:'IDR',passport_photo:new File(['p'],'p.png'),payment_type:'full'});
  booking.getState().setSelectedPaket({id:2}); reject({response:{status:400,data:{currency:['Tarif berubah']}}});
  assert.equal(await saving,null); assert.equal(booking.getState().currentInvoice,null);
});
test('tracker paid amount subtracts only valid decimal snapshots without float tails or false zeros', () => {
  assert.equal(moneyDifference('1000000.30','1000000.10'),'0.20');
  assert.equal(moneyDifference('9999999999999.99','0.01'),'9999999999999.98');
  assert.equal(moneyDifference('20.25','20.25'),'0.00');
  for(const [total,left] of [[null,'5'],['25',null],['20','25'],['bad','1'],['1.001','1']]) assert.equal(moneyDifference(total,left),null);
});
