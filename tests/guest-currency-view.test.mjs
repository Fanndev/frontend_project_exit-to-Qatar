import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const { build }=createRequire(require.resolve('vite/package.json'))('esbuild');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const state={params:{invoice:'INV-70'},booking:{}};
globalThis.__guestCurrencyView=state;
async function component(path) {
  const result=await build({entryPoints:[path],bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',external:['react','react/jsx-runtime','react-dom'],plugins:[{name:'view-boundary',setup(b){
    b.onResolve({filter:/components\/guest\/(Navbar|Footer)$|stores\/|services\/(axios|guestPayment)|react-router-dom/},a=>({path:a.path,namespace:'boundary'}));
    b.onLoad({filter:/.*/,namespace:'boundary'},a=>({contents:/components\/guest\/(Navbar|Footer)$/.test(a.path) ? "export default () => null;" : a.path.includes('bookingStore')
      ? 'export const useBookingStore=()=>globalThis.__guestCurrencyView.booking; useBookingStore.getState=()=>globalThis.__guestCurrencyView.booking;'
      : a.path.includes('router') ? 'export const useParams=()=>globalThis.__guestCurrencyView.params; export const useNavigate=()=>()=>{}; export const useLocation=()=>({state:globalThis.__guestCurrencyView.locationState||{}}); export const useSearchParams=()=>[new URLSearchParams(globalThis.__guestCurrencyView.search||""),()=>{}]; export const Link=({children,...props})=>require("react").createElement("a",props,children);'
      : a.path.includes('useJamaahStore') ? 'export const useJamaahStore=()=>({selectPaymentMethod:async()=>{}});'
      : a.path.includes('settingsStore') ? 'export const useSettingsStore=()=>({settings:{},fetchSettings:()=>{}});'
      : a.path.includes('guestPayment') ? 'export const guestPaymentRequest=async()=>({});'
      : a.path.includes('axios') ? 'export const publicApi={get:async()=>({data:[]})}; export default publicApi;'
      : 'export default ()=>({uploadGenericProof:async()=>{}});',loader:'js'}));
  }}]});
  const wrapper={exports:{}}; new Function('require','module','exports',result.outputFiles[0].text)(require,wrapper,wrapper.exports);
  return wrapper.exports.default;
}
const Payment=await component('src/pages/guest/PackagePaymentPage.tsx');
const Picker=await component('src/components/guest/RegistrationCurrency.tsx');
const LegacyVisa=await component('src/pages/guest/VisaPaymentPage.tsx');
const PaymentStatus=await component('src/pages/guest/PaymentStatusPage.tsx');
const invoice={id:70,invoice_number:'INV-70',currency:'SAR',total_amount:'1500.25',dp_amount:null,remaining_amount:'1000.25',status:'dp_paid'};
function render(currency='SAR',token='owner') {
  state.params={invoice:'INV-70'};
  state.booking={selectedPaket:{id:1,name:'Paket',price:999999,dp:888888},currentJamaah:{id:7,service_type:'full_package'},currentInvoice:{...invoice,currency},registrationToken:token,bookingVersion:1};
  return renderToStaticMarkup(React.createElement(Payment));
}
test('SAR payment shows only locked server amounts and cash, with no converted rupiah or custom DP',()=>{
  const html=render();
  assert.match(html,/SAR 1[.]500,25/); assert.match(html,/SAR 1[.]000,25/);
  assert.match(html,/Tunai/); assert.doesNotMatch(html,/Mata uang tagihan/);
  assert.doesNotMatch(html,/Rp |999[.]999|888[.]888|Kustom|Gateway|Virtual Account/);
});
test('IDR payment uses transfer and QRIS manual only and never presents cash selection',()=>{
  const html=render('IDR');
  assert.match(html,/Transfer/); assert.doesNotMatch(html,/Tunai|Gateway|SAR 1/);
});
test('new invoice confirms the payment choices from registration without asking for them again',()=>{
  render('IDR');
  state.booking.currentInvoice={...invoice,currency:'IDR',status:'pending',total_amount:'6900000.00',remaining_amount:'6900000.00',dp_amount:'1500000.00'};
  state.booking.currentJamaah.package_id=1;
  state.booking.selectedPaket.name='Exit Qatar Uji';
  state.locationState={paymentType:'dp',dpChoice:'custom',customDp:'2000000.00',paymentMethod:'bank_transfer'};
  const html=renderToStaticMarkup(React.createElement(Payment));
  assert.match(html,/Exit Qatar Uji/);
  assert.match(html,/Rp 2[.]000[.]000/);
  assert.match(html,/Transfer Bank/);
  assert.doesNotMatch(html,/Pilih Tipe Pembayaran|Pilihan Nominal DP|Isi Nominal Sendiri|2[.] Metode Pembayaran/);
  assert.match(html,/Rekening Tujuan Transfer/);
  assert.match(html,/Unggah Bukti Pembayaran/);
  assert.doesNotMatch(html,/Kurs 1 SAR|Rp 4[.]750|1060019687964/);
  state.locationState={};
});
test('a later DP-paid invoice offers the next valid payment choices',()=>{
  render('IDR');
  state.booking.currentInvoice={...invoice,currency:'IDR',status:'dp_paid'};
  state.locationState={};
  const html=renderToStaticMarkup(React.createElement(Payment));
  assert.match(html,/Pilih Tipe Pembayaran/);
  assert.match(html,/Cicilan/);
});
test('unresolved currency and missing owner context show operator guidance without a payment form',()=>{
  for(const html of [render(null),render('IDR',null)]) {
    assert.match(html,/operator/i); assert.doesNotMatch(html,/<form/);
  }
});
test('currency picker exposes independent rates, disables absent tariffs, and never uses legacy price',()=>{
  const html=renderToStaticMarkup(React.createElement(Picker,{variant:{price:999999,price_sar:'1500.25',price_idr:null},value:'',onChange:()=>{}}));
  assert.match(html,/SAR 1[.]500,25/); assert.match(html,/disabled=""[^>]*value="IDR"|value="IDR"[^>]*disabled=""/);
  assert.match(html,/Estimasi berdasarkan tarif katalog/); assert.doesNotMatch(html,/999[.]999/);
});
test('a legacy Visa route never borrows the active Jamaah invoice or exposes a fabricated bank account',()=>{
  render(); state.params={id:'70'};
  const html=renderToStaticMarkup(React.createElement(LegacyVisa));
  assert.match(html,/operator/i); assert.doesNotMatch(html,/<form|7123456789|INV-70/);
});
test('cash instructions remain pending with server currency and never claim that cash has been paid',()=>{
  render(); state.search='method=cash&invoice=INV-70';
  const html=renderToStaticMarkup(React.createElement(PaymentStatus));
  assert.match(html,/belum dinyatakan lunas/i); assert.match(html,/SAR 1[.]000,25/);
});
