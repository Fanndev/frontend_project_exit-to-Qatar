import React from "react";
import { useNavigate } from "react-router-dom";

const Home: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#fdfdfd] font-sans">
      {/* Background Ornament - Qatar Flag Style */}
      <div className="absolute top-0 left-0 w-full h-2 bg-[#8A1538]"></div>

      <div className="text-center px-4 z-10">
        {/* Logo / Brand Name */}
        <h1 className="text-5xl md:text-7xl font-bold text-[#8A1538] mb-4 tracking-tighter">
          EXIT TO QATAR
        </h1>

        {/* Divider with Zig-zag Pattern Style */}
        <div className="flex justify-center mb-8">
          <div className="h-1 w-24 bg-[#8A1538] rounded-full"></div>
        </div>

        {/* Status Message */}
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100 max-w-lg mx-auto">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            Mohon Maaf, Kami Sedang Bersiap!
          </h2>
          <p className="text-gray-600 mb-8 leading-relaxed">
            Situs web{" "}
            <span className="font-bold text-[#8A1538]">exittoqatar.com</span>{" "}
            saat ini sedang dalam tahap pengerjaan. Kami akan segera hadir untuk
            memberikan pengalaman terbaik bagi Anda.
          </p>

          {/* Progress Bar Animation */}
          <div className="w-full bg-gray-100 h-2 rounded-full mb-8 overflow-hidden">
            <div className="bg-[#8A1538] h-full w-2/3 animate-pulse"></div>
          </div>

          {/* Admin Login Button */}
          <button
            onClick={() => navigate("/admin/login")}
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-[#8A1538] hover:bg-[#6a102b] transition-colors duration-200 shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#8A1538]"
          >
            Masuk ke Admin
          </button>
        </div>
      </div>

      {/* Footer Decoration */}
      <footer className="absolute bottom-8 text-gray-400 text-sm">
        &copy; {new Date().getFullYear()} Exit To Qatar. Semua Hak Dilindungi.
      </footer>
    </div>
  );
};

export default Home;
