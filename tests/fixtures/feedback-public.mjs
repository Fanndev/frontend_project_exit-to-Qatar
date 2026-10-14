export const feedbackToken = 'a'.repeat(64);
export const publicForm = {
  service_type: 'full_package',
  context: { package_name: 'Paket Fixture', package_group: 'Gelombang A', departure_date: '2026-10-01' },
  expires_at: '2030-01-31T12:00:00Z',
  form: { version: 1, fields: [
    { name: 'overall_rating', type: 'integer', required: true, label: 'Pengalaman layanan', min: 1, max: 5 },
    { name: 'staff_rating', type: 'integer', required: true, label: 'Komunikasi tim', min: 1, max: 5 },
    { name: 'message', type: 'text', required: true, label: 'Pesan dan kesan', max_length: 2000 },
    { name: 'suggestion', type: 'text', required: false, label: 'Saran perbaikan', max_length: 2000 },
    { name: 'allow_follow_up', type: 'boolean', required: true, label: 'Izin dihubungi' },
  ] },
};
export const answers = { overall_rating: 5, staff_rating: 4, message: 'Terima kasih', suggestion: '', allow_follow_up: false };
