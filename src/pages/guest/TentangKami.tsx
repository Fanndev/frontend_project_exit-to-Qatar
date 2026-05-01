import React from "react";
import Navigation from "../../components/guest/Navigation";

const TentangKami: React.FC = () => {
  return (
    <div className="min-h-screen bg-white font-sans overflow-x-hidden">
      <Navigation />

      {/* --- HERO SECTION --- */}
      <section className="relative w-full bg-[#8B1E3F] pt-24 pb-0">
        <div className="max-w-[1280px] mx-auto px-8">
          <h1 className="text-white text-[20px] font-bold tracking-tight mb-12">
            ExitByMisykat
          </h1>

          <h2 className="text-white text-[48px] leading-[1.1] font-medium tracking-tight mb-8">
            Exit <span className="font-extrabold">Hemat,</span>
            <br />
            Pengalaman <span className="font-extrabold">Hebat.</span>
          </h2>
        </div>

        {/* Hero Image Collage */}
        <div className="relative w-full h-[400px] lg:h-[600px] overflow-hidden mt-8">
          <img
            src="/assets/qatar_hero.png"
            alt="Qatar Landmarks"
            className="w-full h-full object-cover object-center"
          />
          {/* Subtle gradient overlay to transition to next section */}
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#82C3F8] to-transparent" />
        </div>
      </section>

      {/* --- CONTENT SECTION --- */}
      <section className="relative bg-[#82C3F8] pt-16 lg:pt-32 pb-0">
        <div className="max-w-[1280px] mx-auto px-8 relative z-10">
          <div className="lg:flex lg:gap-24 items-start">
            <div className="lg:w-1/3 mb-12 lg:mb-0">
              <div className="mb-2">
                <span className="text-[10px] lg:text-[12px] font-bold uppercase tracking-widest text-[#8B1E3F]/60">About us</span>
              </div>
              <h3 className="text-[44px] lg:text-[64px] font-bold text-[#8B1E3F] leading-none mb-6">
                Tentang kami
              </h3>
              <p className="text-[#8B1E3F] font-bold italic text-[16px] lg:text-[18px]">
                Tentang Kami – Exit Qatar by Misykat
              </p>
            </div>

            <div className="lg:w-2/3 space-y-8 text-[#8B1E3F] text-[15px] lg:text-[18px] leading-relaxed font-medium">
              <p>
                Exit Qatar by Misykat adalah agen perjalanan yang berfokus pada layanan pembaruan visa bagi teman-teman yang ingin kembali ke Arab Saudi. Kami menyediakan solusi lengkap yang mempermudah proses exit ke Qatar hingga kembali lagi ke Saudi dengan aman dan lancar.
              </p>
              <p>
                Layanan kami mencakup transportasi bus pulang pergi ke Qatar, fasilitas selama berada di Qatar, serta bantuan pengurusan visa agar teman-teman dapat kembali masuk ke Arab Saudi tanpa kendala. Dengan pengalaman dalam perjalanan lintas negara, kami memahami prosedur dan regulasi yang berlaku sehingga setiap proses dapat berjalan lebih efisien.
              </p>
              <p>
                Tim kami siap mendampingi mulai dari persiapan dokumen, perjalanan, hingga proses re-entry ke Saudi, sehingga teman-teman tidak perlu repot mengurus semuanya sendiri.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Skyline Image */}
        <div className="w-full mt-12">
          <img
            src="/assets/doha_bottom.png"
            alt="Doha Skyline"
            className="w-full h-auto object-cover"
          />
        </div>
      </section>
    </div>
  );
};

export default TentangKami;
