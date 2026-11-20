import { Navigate, useLocation, useParams } from 'react-router-dom';

export function LegacyInvoiceRedirect() {
  const {id} = useParams(), location = useLocation();
  const params = new URLSearchParams(location.search);
  if (id) params.set('invoice',id);
  return <Navigate replace to={{pathname:'/admin/payments',search:params.toString(),hash:location.hash}}/>;
}
