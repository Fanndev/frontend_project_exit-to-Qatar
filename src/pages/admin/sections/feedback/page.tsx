import AdminLayout from "../../../../layouts/AdminLayout";
import { FeedbackInbox } from '../../../../features/feedback/FeedbackInbox';

export default function AdminFeedbackPage() {
  return (
    <AdminLayout>
      <FeedbackInbox />
    </AdminLayout>
  );
}
