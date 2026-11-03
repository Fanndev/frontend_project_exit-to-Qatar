import { Link } from "react-router-dom";
import Navbar from "../../components/guest/Navbar";
import { company } from "../../config/company";

type PolicyKind = "terms" | "privacy" | "cancellation";

const termsSections = [
  {
    id: "layanan",
    title: "Pilihan layanan dan paket",
    points: [
      "Pilih layanan, jadwal, dan paket yang tersedia sebelum mengisi pendaftaran. Fasilitas serta persyaratan dapat berbeda untuk setiap pilihan.",
      "Periksa kembali rincian paket dan mata uang yang ditampilkan pada halaman pendaftaran. Informasi tersebut menjadi dasar pilihan Anda sebelum invoice dibuat.",
    ],
  },
  {
    id: "pendaftaran",
    title: "Pendaftaran dan data jamaah",
    points: [
      "Isi nama, nomor paspor, tanggal lahir, kontak, dan data lain sesuai dokumen yang masih berlaku. Kelengkapan formulir mengikuti layanan yang dipilih.",
      "Periksa seluruh isian sebelum mengirim. Jika data yang sudah terkirim perlu diperbaiki, hubungi layanan pelanggan melalui kanal resmi agar dapat diverifikasi.",
    ],
  },
  {
    id: "dokumen",
    title: "Dokumen perjalanan",
    points: [
      "Unggah dokumen yang diminta pada formulir dengan gambar atau berkas yang jelas. Jenis dan batas ukuran berkas mengikuti petunjuk pada masing-masing kolom unggah.",
      "Pastikan masa berlaku paspor dan dokumen perjalanan memenuhi persyaratan yang ditampilkan untuk layanan yang Anda pilih.",
    ],
  },
  {
    id: "jadwal",
    title: "Jadwal dan tahapan layanan",
    points: [
      "Tanggal dan rincian keberangkatan mengikuti paket yang dipilih serta informasi pendaftaran yang dikonfirmasi oleh sistem.",
      "Untuk Visa Only, isi tanggal pengajuan dan informasi penerbangan sesuai tiket. Formulir akan memeriksa kelengkapan dan aturan jadwal sebelum pendaftaran dikirim.",
    ],
  },
  {
    id: "pembayaran",
    title: "Harga, invoice, dan pembayaran",
    points: [
      "Total akhir, mata uang, nominal uang muka bila tersedia, dan sisa tagihan mengikuti invoice yang diterbitkan setelah pendaftaran berhasil. Estimasi pada katalog bukan pengganti invoice.",
      "Gunakan metode pembayaran yang tersedia pada halaman invoice. Jika memilih transfer manual, unggah bukti pembayaran agar transaksi dapat diverifikasi.",
      "Simpan nomor invoice untuk melihat status dan saat menghubungi layanan pelanggan.",
    ],
  },
  {
    id: "perubahan",
    title: "Perubahan dan pembatalan",
    points: [
      "Sampaikan permintaan perubahan atau pembatalan melalui kontak resmi dengan menyebutkan nomor invoice atau pendaftaran.",
      "Permintaan pengembalian dana ditinjau berdasarkan ketentuan paket, status pembayaran, dan layanan yang telah diproses. Rincian pengajuannya tersedia pada halaman Kebijakan Pembatalan & Pengembalian Dana.",
    ],
  },
] as const;

function TermsPage() {
  return (
    <main className="min-h-dvh bg-[#FFFCF5] font-sans">
      <Navbar activeKey="beranda" />
      <header className="relative overflow-hidden bg-gradient-to-br from-[#4D0021] to-[#8B1E3F] px-6 pb-20 pt-32 text-white lg:pb-24 lg:pt-40">
        <div className="mx-auto max-w-[1120px]">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#D4AF37]">Informasi layanan</p>
          <h1 className="max-w-3xl font-serif text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">Syarat &amp; Ketentuan</h1>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">Panduan umum sebelum mendaftar dan melakukan pembayaran layanan {company.brand}. Bacalah rincian paket dan invoice yang Anda pilih untuk informasi yang berlaku pada pendaftaran Anda.</p>
        </div>
      </header>

      <div className="mx-auto max-w-[1120px] px-6 pb-20 lg:px-8">
        <section aria-label="Hal penting sebelum mendaftar" className="relative -mt-9 grid gap-4 rounded-2xl border border-[#4D0021]/10 bg-white p-5 shadow-[0_16px_40px_rgba(77,0,33,0.08)] sm:grid-cols-3 sm:p-7">
          <p className="text-sm leading-relaxed text-slate-700"><strong className="mb-1 block text-[#4D0021]">01 · Periksa pilihan</strong>Pastikan layanan, jadwal, dan fasilitas sesuai kebutuhan Anda.</p>
          <p className="text-sm leading-relaxed text-slate-700"><strong className="mb-1 block text-[#4D0021]">02 · Isi data sesuai dokumen</strong>Periksa identitas, kontak, dan berkas sebelum dikirim.</p>
          <p className="text-sm leading-relaxed text-slate-700"><strong className="mb-1 block text-[#4D0021]">03 · Ikuti invoice</strong>Gunakan nominal, mata uang, dan metode yang tertera pada invoice.</p>
        </section>

        <div className="mt-12 grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
          <nav aria-label="Daftar isi syarat dan ketentuan" className="self-start rounded-2xl border border-[#4D0021]/10 bg-white p-5 lg:sticky lg:top-28">
            <h2 className="mb-4 font-serif text-lg font-bold text-[#4D0021]">Daftar isi</h2>
            <ol className="m-0 list-none space-y-3 p-0">
              {termsSections.map((section, index) => (
                <li key={section.id}><a href={`#${section.id}`} className="flex gap-3 text-sm leading-snug text-slate-600 transition-colors hover:text-[#4D0021]"><span className="font-bold text-[#8B1E3F]">{String(index + 1).padStart(2, "0")}</span>{section.title}</a></li>
              ))}
            </ol>
          </nav>

          <div className="space-y-5">
            {termsSections.map((section, index) => (
              <section id={section.id} key={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-28 rounded-2xl border border-[#4D0021]/10 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-4 flex items-start gap-4 border-b border-[#4D0021]/10 pb-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#4D0021] text-sm font-bold text-white">{index + 1}</span>
                  <h2 id={`${section.id}-title`} className="font-serif text-xl font-bold leading-tight text-[#4D0021] sm:text-2xl">{section.title}</h2>
                </div>
                <ul className="m-0 list-disc space-y-3 pl-5 text-sm leading-relaxed text-slate-700 sm:text-base">
                  {section.points.map((point) => <li key={point}>{point}</li>)}
                </ul>
                {section.id === "perubahan" && <Link to="/kebijakan-pembatalan" className="mt-5 inline-flex text-sm font-bold text-[#8B1E3F] underline underline-offset-4">Baca kebijakan pembatalan dan pengembalian dana</Link>}
              </section>
            ))}
          </div>
        </div>

        <section aria-labelledby="terms-contact-title" className="mt-10 rounded-2xl bg-[#4D0021] p-6 text-white sm:p-8">
          <h2 id="terms-contact-title" className="font-serif text-2xl font-bold text-white">Perlu penjelasan?</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">Hubungi {company.brand}, brand perjalanan yang dikelola oleh {company.legalName}. Siapkan nomor invoice atau pendaftaran jika pertanyaan Anda terkait transaksi yang sudah dibuat.</p>
          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <a href={`mailto:${company.email}`} className="rounded-full border border-white/30 px-5 py-2.5 font-semibold text-white hover:bg-white/10">Email layanan pelanggan</a>
            <a href={company.whatsappUrl} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/30 px-5 py-2.5 font-semibold text-white hover:bg-white/10">WhatsApp {company.whatsappDisplay}</a>
            <Link to="/kebijakan-privasi" className="rounded-full border border-white/30 px-5 py-2.5 font-semibold text-white hover:bg-white/10">Kebijakan Privasi</Link>
          </div>
        </section>
      </div>
    </main>
  );
}

const policies = {
  privacy: {
    title: "Kebijakan Privasi",
    intro: "Informasi tentang data yang diperlukan untuk pendaftaran dan layanan pelanggan.",
    sections: [
      { title: "Data yang diberikan", text: "Saat menggunakan layanan, Anda dapat memberikan identitas, informasi kontak, dokumen perjalanan, pilihan paket, dan bukti pembayaran melalui formulir yang tersedia." },
      { title: "Penggunaan data", text: "Data tersebut digunakan untuk memproses pendaftaran, mengurus perjalanan atau visa yang dipilih, memverifikasi pembayaran, dan menanggapi pertanyaan pelanggan." },
      { title: "Pertanyaan tentang data", text: "Jika data pendaftaran perlu diperiksa atau diperbaiki, hubungi layanan pelanggan dengan menyebutkan nomor invoice atau pendaftaran agar permintaan dapat diverifikasi." },
    ],
  },
  cancellation: {
    title: "Kebijakan Pembatalan & Pengembalian Dana",
    intro: "Cara mengajukan pembatalan dan meminta peninjauan pengembalian dana.",
    sections: [
      { title: "Pengajuan", text: "Hubungi layanan pelanggan melalui WhatsApp atau email resmi. Siapkan nomor invoice dan identitas pendaftar untuk verifikasi." },
      { title: "Peninjauan", text: "Tim akan meninjau status pembayaran, ketentuan paket yang dipilih, serta layanan yang sudah diproses sebelum menyampaikan hasil dan nilai pengembalian yang berlaku." },
      { title: "Tindak lanjut", text: "Ikuti petunjuk petugas untuk dokumen tambahan dan proses pengembalian. Jangan mengirim data rekening atau dokumen pribadi melalui kanal selain kontak resmi yang tercantum di halaman ini." },
    ],
  },
} as const;

export default function PolicyPage({ kind }: { kind: PolicyKind }) {
  if (kind === "terms") return <TermsPage />;
  const policy = policies[kind];
  return (
    <main className="min-h-dvh bg-[#FAFAFA] pb-12 font-sans">
      <Navbar activeKey="beranda" />
      <header className="bg-[#8A1538] px-6 pb-16 pt-32 text-center text-white lg:pt-40">
        <h1 className="mx-auto max-w-3xl text-3xl font-bold text-white lg:text-5xl">{policy.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-white/85 lg:text-base">{policy.intro}</p>
      </header>
      <div className="mx-auto max-w-4xl px-6 py-10 lg:py-14">
        <div className="space-y-5">
          {policy.sections.map((section) => (
            <section key={section.title} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h2 className="mb-2 text-lg font-bold text-[#8A1538]">{section.title}</h2>
              <p className="m-0 text-sm leading-relaxed text-gray-700">{section.text}</p>
            </section>
          ))}
        </div>
        <section className="mt-8 rounded-2xl border border-[#8A1538]/15 bg-white p-6" aria-labelledby="policy-contact-title">
          <h2 id="policy-contact-title" className="mb-3 text-lg font-bold text-[#8A1538]">Hubungi {company.brand}</h2>
          <p className="mb-2 text-sm text-gray-700">{company.brand} dikelola oleh {company.legalName}.</p>
          <p className="mb-2 text-sm text-gray-700"><strong>Alamat Kantor:</strong> {company.address}</p>
          <p className="mb-2 text-sm text-gray-700"><strong>Email:</strong> <a href={`mailto:${company.email}`} className="break-all text-[#8A1538] underline">{company.email}</a></p>
          <p className="mb-4 text-sm text-gray-700"><strong>WhatsApp:</strong> <a href={company.whatsappUrl} target="_blank" rel="noopener noreferrer" className="text-[#8A1538] underline">{company.whatsappDisplay}</a></p>
          {kind === "cancellation" && <Link to="/refund" className="text-sm font-bold text-[#8A1538] underline">Lihat alur pengajuan pengembalian dana</Link>}
        </section>
      </div>
    </main>
  );
}
