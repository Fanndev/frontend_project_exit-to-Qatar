import { Link } from "react-router-dom";
import Navbar from "../../components/guest/Navbar";
import { company } from "../../config/company";

type PolicyKind = "terms" | "privacy" | "cancellation";

const policies = {
  terms: {
    title: "Syarat & Ketentuan",
    intro: "Ketentuan umum penggunaan layanan dan pendaftaran perjalanan Exit By Misykat.",
    sections: [
      { title: "Pendaftaran", text: "Pilih paket dan jadwal yang tersedia, lalu isi data sesuai dokumen identitas yang sah. Ketentuan khusus setiap paket ditampilkan saat pendaftaran dan menjadi acuan untuk paket yang dipilih." },
      { title: "Dokumen", text: "Dokumen yang diminta pada formulir harus jelas, sesuai identitas pendaftar, dan masih berlaku sesuai persyaratan layanan yang dipilih." },
      { title: "Pembayaran", text: "Nominal, mata uang, pilihan uang muka, dan batas pembayaran mengikuti invoice yang diterbitkan setelah pendaftaran. Simpan nomor invoice dan bukti pembayaran untuk verifikasi." },
      { title: "Pembatalan", text: "Permintaan pembatalan dan pengembalian dana diperiksa sesuai ketentuan paket serta status layanan yang telah diproses." },
    ],
  },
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
