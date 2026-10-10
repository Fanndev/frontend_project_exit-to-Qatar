import AdminLayout from "../../../../layouts/AdminLayout";

export default function AdminFeedbackPage() {
  return (
    <AdminLayout>
      <main className="min-h-[calc(100dvh-8rem)]" aria-labelledby="feedback-page-title">
        <h1 id="feedback-page-title" className="sr-only">Pesan dan Kesan Page</h1>
      </main>
    </AdminLayout>
  );
}
