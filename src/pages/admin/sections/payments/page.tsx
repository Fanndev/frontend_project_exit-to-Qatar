import AdminLayout from '../../../../layouts/AdminLayout';
import { useAuthStore } from '../../../../stores/authStore';
import { FinanceTransactionsWorkspace } from '../../../../features/admin-finance/FinanceTransactionsWorkspace';

export default function AdminPaymentPage() {
  const token = useAuthStore(state=>state.accessToken);
  const role = useAuthStore(state=>state.role);
  const userId = useAuthStore(state=>state.userId);
  if (!token || (role !== 'admin' && role !== 'staff')) return <AdminLayout><p role="alert">Akses Pembayaran ditolak.</p></AdminLayout>;
  return <AdminLayout><FinanceTransactionsWorkspace key={`${token}:${role}:${userId}`} token={token} role={role}/></AdminLayout>;
}
