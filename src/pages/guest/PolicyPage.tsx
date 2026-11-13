import { Link } from "react-router-dom";
import GuestPageHero from "../../components/guest/GuestPageHero";
import Footer from "../../components/guest/Footer";
import { company } from "../../config/company";
import { refundPolicy } from "../../config/refundPolicy";
import { ArrowRight, FileText, Mail, MessageCircle, ShieldCheck } from "lucide-react";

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
      refundPolicy.summary,
      refundPolicy.reschedule,
    ],
  },
] as const;

function TermsPage() {
  return (
    <main className="min-h-dvh bg-[#FFFCF5] font-sans">
      <GuestPageHero title="Syarat & Ketentuan" description={`Panduan umum sebelum mendaftar dan melakukan pembayaran layanan ${company.brand}. Bacalah rincian paket dan invoice yang Anda pilih untuk informasi yang berlaku pada pendaftaran Anda.`} />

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
    intro: "Ketahui data yang Anda berikan saat mendaftar, tujuan penggunaannya, dan cara meminta pemeriksaan data melalui layanan pelanggan kami.",
    label: "Tentang data Anda",
    summary: "Data yang Anda kirim membantu tim memproses layanan perjalanan dan visa yang dipilih. Jika ada informasi yang perlu diperiksa, gunakan kanal resmi kami dengan nomor pendaftaran atau invoice.",
    highlights: ["Data pendaftaran", "Proses layanan", "Bantuan koreksi"],
    sections: [
      { id: "pengelola-data", title: "Pengelola data", text: `${company.legalName} mengelola data untuk layanan brand ${company.brand}. Alamat kantor terdaftar: ${company.address} Pertanyaan dan permintaan mengenai data dapat disampaikan ke ${company.email} atau WhatsApp ${company.whatsappDisplay}.` },
      { id: "data-pendaftaran", title: "Data yang Anda berikan", text: "Saat menggunakan layanan, Anda dapat mengirim nama, NIK, nomor paspor, tanggal dan tempat lahir, jenis kelamin, alamat, informasi kontak dan kontak darurat, foto KTP/paspor, tiket penerbangan sesuai layanan, pilihan paket, serta invoice dan bukti pembayaran melalui formulir yang tersedia. Jenis data yang diminta mengikuti layanan yang dipilih dan petunjuk pada setiap formulir." },
      { id: "tujuan-penggunaan", title: "Tujuan penggunaan data", text: "Data pendaftaran digunakan untuk memproses layanan perjalanan atau visa yang Anda pilih, memeriksa kelengkapan dokumen, memverifikasi pembayaran, dan menyampaikan informasi terkait pendaftaran. Informasi kontak juga membantu tim menanggapi pertanyaan Anda." },
      { id: "dokumen-pembayaran", title: "Dokumen dan pembayaran", text: "Dokumen perjalanan dan bukti pembayaran yang diunggah menjadi bagian dari proses pemeriksaan layanan. Pastikan berkas yang Anda kirim jelas dan sesuai dengan identitas pendaftar agar tim dapat menindaklanjutinya dengan tepat." },
      { id: "penerima-data", title: "Pihak yang memproses data", text: "Tim administrasi, operasional, dan keuangan memproses data yang diperlukan untuk pendaftaran, perjalanan, serta pembayaran. Layanan notifikasi WhatsApp dan email digunakan untuk mengirim informasi pendaftaran; bank atau penyedia pembayaran memproses informasi transaksi sesuai metode yang dipilih pada invoice. Dokumen perjalanan dipakai untuk memproses layanan visa yang Anda pesan. Jangan mengirim dokumen pribadi melalui kanal selain kanal resmi." },
      { id: "penyimpanan", title: "Penyimpanan data", text: "Data pendaftaran, dokumen yang diunggah, invoice, dan riwayat pembayaran disimpan dalam sistem layanan. Permintaan penghapusan dan pertanyaan mengenai penyimpanan dapat diajukan melalui kontak resmi. Tim akan memeriksa data yang dimaksud serta menyampaikan tindak lanjut permintaan Anda." },
      { id: "pemeriksaan-data", title: "Koreksi dan penghapusan data", text: "Untuk meminta akses, koreksi, atau penghapusan data, hubungi email atau WhatsApp resmi di bawah dengan nomor invoice atau pendaftaran dan jelaskan permintaan Anda. Tim akan memverifikasi identitas pemohon sebelum menindaklanjuti. Hindari mengirim foto dokumen tambahan kecuali diminta untuk pemeriksaan melalui kontak resmi." },
    ],
  },
  cancellation: {
    title: "Kebijakan Pembatalan & Pengembalian Dana",
    intro: "Panduan mengajukan pembatalan, memahami proses peninjauan, dan mengikuti tindak lanjut pengembalian dana untuk layanan yang Anda pesan.",
    label: "Panduan permintaan",
    summary: refundPolicy.summary,
    highlights: ["Hubungi tim", "Peninjauan", "Tindak lanjut"],
    sections: [
      { id: "sebelum-mengajukan", title: "Sebelum mengajukan", text: "Periksa kembali rincian paket dan invoice Anda. Catat nomor invoice, layanan yang dipesan, serta status pembayaran saat ini agar permintaan pembatalan dapat ditelusuri tanpa tertukar dengan pendaftaran lain." },
      { id: "pengajuan", title: "Cara mengajukan pembatalan", text: "Hubungi layanan pelanggan melalui WhatsApp atau email resmi yang tercantum di halaman ini. Sampaikan nomor invoice, identitas pendaftar, dan alasan pembatalan. Tim dapat meminta informasi tambahan untuk memverifikasi permintaan Anda." },
      { id: "peninjauan", title: "Peninjauan pengembalian dana", text: `${refundPolicy.summary} ${refundPolicy.components}` },
      { id: "perubahan-jadwal", title: "Perubahan jadwal", text: refundPolicy.reschedule },
      { id: "tindak-lanjut", title: "Tindak lanjut permintaan", text: "Ikuti petunjuk petugas apabila diperlukan dokumen tambahan atau informasi untuk proses pengembalian. Jangan mengirim data rekening atau dokumen pribadi melalui kanal selain kontak resmi yang tercantum di halaman ini." },
    ],
  },
} as const;

function PolicyContent({ kind }: { kind: PolicyKind }) {
  if (kind === "terms") return <TermsPage />;
  const policy = policies[kind];
  return (
    <main className="min-h-dvh bg-brand-bg pb-20 font-sans">
      <GuestPageHero title={policy.title} description={policy.intro} eyebrow="Informasi layanan" />
      <div className="relative mx-auto max-w-[1160px] px-5 sm:px-8 lg:px-10">
        <section aria-label="Ringkasan kebijakan" className="relative -mt-10 overflow-hidden rounded-[24px] border border-brand-primary/10 bg-white p-6 shadow-[0_20px_55px_rgba(77,0,33,0.10)] sm:-mt-14 sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-12 -top-20 size-56 rounded-full border-[34px] border-brand-gold/10" aria-hidden="true" />
          <div className="relative grid gap-7 md:grid-cols-[auto_1fr] md:gap-6">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary" aria-hidden="true">
              {kind === "privacy" ? <ShieldCheck size={28} strokeWidth={1.7} /> : <FileText size={28} strokeWidth={1.7} />}
            </span>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-gold">{policy.label}</p>
              <h2 className="font-serif text-2xl font-bold text-brand-primary sm:text-[28px]">Yang perlu Anda ketahui</h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">{policy.summary}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {policy.highlights.map((highlight, index) => <span key={highlight} className="rounded-full border border-brand-primary/10 bg-brand-bg px-3.5 py-2 text-xs font-semibold text-brand-primary"><span className="mr-2 text-brand-gold">0{index + 1}</span>{highlight}</span>)}
              </div>
            </div>
          </div>
        </section>

        <div className="mt-10 grid items-start gap-7 lg:mt-14 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
          <nav aria-label={`Daftar isi ${policy.title}`} className="rounded-[22px] border border-brand-primary/10 bg-white p-5 shadow-sm lg:sticky lg:top-28 lg:p-6">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.15em] text-brand-gold">Dalam halaman ini</p>
            <ol className="m-0 list-none space-y-1 p-0">
              {policy.sections.map((section, index) => <li key={section.id}><a href={`#${section.id}`} className="flex items-start gap-3 rounded-lg px-2 py-2.5 text-sm leading-snug text-slate-600 transition-colors hover:bg-brand-bg hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-brand-gold"><span className="font-bold text-brand-primary">0{index + 1}</span>{section.title}</a></li>)}
            </ol>
            <div className="mt-5 border-t border-brand-primary/10 pt-5"><Link to="/kontak" className="inline-flex items-center gap-2 text-sm font-bold text-brand-primary hover:underline">Butuh bantuan? <ArrowRight size={16} aria-hidden="true" /></Link></div>
          </nav>

          <div className="space-y-5">
            {policy.sections.map((section, index) => <section id={section.id} key={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-28 rounded-[22px] border border-brand-primary/10 bg-white p-6 shadow-[0_8px_24px_rgba(77,0,33,0.04)] sm:p-8">
              <div className="mb-4 flex items-center gap-4 border-b border-brand-primary/10 pb-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-sm font-bold text-white">0{index + 1}</span>
                <h2 id={`${section.id}-title`} className="font-serif text-xl font-bold leading-snug text-brand-primary sm:text-2xl">{section.title}</h2>
              </div>
              <p className="m-0 text-sm leading-7 text-slate-700 sm:text-[15px]">{section.text}</p>
              {kind === "cancellation" && section.id === "pengajuan" && <Link to="/refund" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-primary hover:underline">Lihat alur pengajuan pengembalian dana <ArrowRight size={16} aria-hidden="true" /></Link>}
            </section>)}
          </div>
        </div>

        <section aria-labelledby="policy-contact-title" className="mt-10 overflow-hidden rounded-[24px] bg-brand-primary p-6 text-white sm:p-8 lg:mt-14 lg:p-10">
          <div className="grid gap-7 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.15em] text-brand-gold">Layanan pelanggan</p>
              <h2 id="policy-contact-title" className="font-serif text-2xl font-bold text-white sm:text-3xl">Perlu penjelasan lebih lanjut?</h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85">Tim {company.brand} siap membantu pertanyaan Anda. Siapkan nomor invoice atau pendaftaran jika pertanyaan terkait pesanan yang sudah dibuat.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
              <a href={company.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-primary transition-colors hover:bg-brand-bg"><MessageCircle size={18} aria-hidden="true" /> WhatsApp kami</a>
              <a href={`mailto:${company.email}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/35 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white/10"><Mail size={18} aria-hidden="true" /> Kirim email</a>
            </div>
          </div>
          <p className="mb-0 mt-7 border-t border-white/20 pt-5 text-xs leading-relaxed text-white/70">{company.brand} dikelola oleh {company.legalName}. Alamat kantor: {company.address}</p>
        </section>
      </div>
    </main>
  );
}

export default function PolicyPage({ kind }: { kind: PolicyKind }) {
  return <><PolicyContent kind={kind} /><Footer /></>;
}
