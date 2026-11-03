import React from "react";
import Navbar from "../../components/guest/Navbar";
import { company } from "../../config/company";

const TentangKami: React.FC = () => {
  return (
    <div className="min-h-screen bg-white font-sans overflow-x-hidden">
      <Navbar activeKey="beranda" />

      {/* --- HERO SECTION --- */}
      <section className="relative w-full bg-[#8B1E3F] pt-24">
        <div className="max-w-[1280px] mx-auto px-8 mb-12">
          <h1 className="text-white text-[20px] font-bold tracking-tight mb-8">
            {company.brand}
          </h1>

          <h2 className="text-white text-[48px] lg:text-[72px] leading-[1.05] font-medium tracking-tight">
            Exit <span className="font-extrabold">Hemat,</span>
            <br />
            Pengalaman <span className="font-extrabold">Hebat.</span>
          </h2>
        </div>

        {/* Hero Image - Sitting flush at the bottom of the section */}
        <div className="w-full flex justify-center pb-12">
          <img
            src="/images/logo_exit_by_misykat.png"
            alt="Exit By Misykat Logo"
            className="max-h-48 w-auto object-contain brightness-0 invert opacity-90"
          />
        </div>
      </section>

      {/* --- CONTENT SECTION --- */}
      <section className="relative w-full">
        {/* The bottom logo watermark as background */}
        <div className="absolute inset-0 z-0 flex items-center justify-center bg-gradient-to-b from-white to-[#F5EFE6]">
          <img
            src="/images/logo_exit_by_misykat.png"
            alt="Exit By Misykat Logo Background"
            className="w-auto h-[50%] object-contain opacity-5 pointer-events-none"
          />
        </div>

        {/* Content Container - Padded to show the sky background of the image */}
        <div className="relative z-10 max-w-[1280px] mx-auto px-8 py-20 lg:py-40">
          <div className="lg:flex lg:gap-32 items-start">
            <div className="lg:w-[40%] mb-12 lg:mb-0">
              <div className="mb-2">
                <span className="text-[12px] lg:text-[14px] font-bold uppercase tracking-widest text-[#8B1E3F]">About us</span>
              </div>
              <h3 className="text-[48px] lg:text-[84px] font-bold text-[#8B1E3F] leading-none mb-8">
                Tentang kami
              </h3>
              <p className="text-[#8B1E3F] font-bold italic text-[18px] lg:text-[22px]">
                Tentang {company.brand}
              </p>
            </div>

            <div className="lg:w-[60%] space-y-10 text-[#8B1E3F] text-[16px] lg:text-[21px] leading-relaxed font-medium">
              <p>
                {company.brand} adalah brand perjalanan yang dikelola oleh {company.legalName}. Kami berfokus pada layanan perjalanan Exit Qatar dan kebutuhan visa bagi pelanggan yang ingin kembali ke Arab Saudi.
              </p>
              <p>
                Layanan kami mencakup transportasi bus pulang pergi ke Qatar, fasilitas selama berada di Qatar, serta bantuan pengurusan visa agar teman-teman dapat kembali masuk ke Arab Saudi tanpa kendala. Dengan pengalaman dalam perjalanan lintas negara, kami memahami prosedur dan regulasi yang berlaku sehingga setiap proses dapat berjalan lebih efisien.
              </p>
              <p>
                Tim kami siap mendampingi mulai dari persiapan dokumen, perjalanan, hingga proses re-entry ke Saudi, sehingga teman-teman tidak perlu repot mengurus semuanya sendiri.
              </p>
              <div className="rounded-2xl border border-[#8B1E3F]/15 bg-white/80 p-6 text-sm lg:text-base">
                <h4 className="mb-3 text-lg font-bold text-[#8B1E3F]">Informasi Perusahaan</h4>
                <p className="mb-2"><strong>Nama legal:</strong> {company.legalName}</p>
                <p className="mb-2"><strong>Alamat kantor:</strong> {company.address}</p>
                <p className="mb-2"><strong>Email:</strong> <a href={`mailto:${company.email}`} className="break-all underline">{company.email}</a></p>
                <p className="m-0"><strong>WhatsApp:</strong> <a href={company.whatsappUrl} target="_blank" rel="noopener noreferrer" className="underline">{company.whatsappDisplay}</a></p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom spacing to ensure the bottom of about_2.png is visible */}
        <div className="h-[20vh] lg:h-[40vh] pointer-events-none" />
      </section>
    </div>
  );
};

export default TentangKami;
