import { publicForm } from './feedback-public.mjs';
export const invitationId = '00000000-0000-4000-8000-000000000001';
export const responseId = '00000000-0000-4000-8000-000000000002';
export const noteId = '00000000-0000-4000-8000-000000000003';
export const invitation = {
  id: invitationId, jamaah: 42, jamaah_name: 'Jamaah Fixture', service_type: 'visa_only', package: 101,
  package_name: 'Paket Halaman Kedua', package_group: 'Gelombang A', departure_date: '2026-10-01', context_key: 'visa-handover:1',
  completed_at: '2026-10-01T08:00:00Z', send_after: '2026-10-02T08:00:00Z', expires_at: '2030-01-01T00:00:00Z',
  consumed_at: null, delivery_status: 'failed', created_at: '2026-10-01T08:00:00Z', response_id: null,
};
export const attempt = { attempt_number: 1, status: 'failed', provider_reference: '', failure_code: 'provider_not_configured', started_at: '2026-10-02T08:00:00Z', finished_at: '2026-10-02T08:00:01Z' };
export const invitationDetail = { ...invitation, delivery_attempts: [attempt] };
export const response = {
  id: responseId, invitation: invitationId, jamaah: 42, jamaah_name: 'Jamaah Fixture', service_type: 'full_package',
  package: 101, package_name: 'Paket Halaman Kedua', package_group: 'Gelombang A', departure_date: '2026-10-01',
  overall_rating: 5, staff_rating: 4, message: '<script>window.feedbackInjected=true</script> Pelayanan membantu.',
  suggestion: 'Informasi jadwal bisa lebih jelas.', allow_follow_up: false, submitted_at: '2026-10-03T08:00:00Z',
  reviewed_at: null, reviewed_by: null, reviewed_by_name: '',
};
export const responseDetail = { ...response, form: publicForm.form, notes: [] };
export const note = { id: noteId, body: '<b>Catatan internal</b>', author: 11, author_name: 'Penulis server', created_at: '2026-10-14T02:00:00Z' };
export const summary = { invitations_count: 26, responses_count: 7, unreviewed_count: 3 };
export function page(items, count = items.length, pages = 1, current = 1) {
  return { status: true, message: 'Get list successfully', data: items,
    pagination: { count, num_pages: pages, next: current < pages ? 'http://fixture.invalid/?page=' + (current + 1) : null, previous: current > 1 ? 'http://fixture.invalid/?page=' + (current - 1) : null } };
}
