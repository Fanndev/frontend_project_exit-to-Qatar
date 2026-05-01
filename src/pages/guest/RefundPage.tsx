import React, { useState } from "react";
import { 
  Menu, Search, Upload, CreditCard, 
  Wallet, Building2 
} from "lucide-react";
import Navigation from "../../components/guest/Navigation";

const PROFILE_IMAGE = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100&h=100";

const RefundPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [selectedMethod, setSelectedMethod] = useState<string>("original");

  const refundMethods = [
    {
      id: "original",
      title: "Original Payment Method",
      description: "Refund to original payment method",
      icon: <CreditCard size={20} />,
    },
    {
      id: "credit",
      title: "Store Credit",
      description: "Refund as store credit balance",
      icon: <Wallet size={20} />,
    },
    {
      id: "bank",
      title: "Bank Transfer",
      description: "Refund to your bank account",
      icon: <Building2 size={20} />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#8B1E3F] font-sans overflow-x-hidden pb-20">
      <Navigation />

      {/* ── MOBILE HEADER ── */}
      <header className="flex lg:hidden items-center justify-between px-6 py-8 pt-14 text-white">
        <button className="p-2 -ml-2 text-white/90"><Menu size={32} /></button>
        <h1 className="text-2xl font-bold tracking-tight">ExitByMisykat</h1>
        <div className="w-10 h-10 rounded-full border-2 border-white/20 overflow-hidden bg-white/10 shadow-lg">
          <img src={PROFILE_IMAGE} alt="Profile" className="w-full h-full object-cover" />
        </div>
      </header>

      {/* ── TITLE ── */}
      <div className="px-6 mb-4 max-w-[1280px] w-full mx-auto lg:px-8 lg:pt-32">
        <h2 className="text-3xl lg:text-5xl font-bold text-white tracking-tight">Pusat refund</h2>
      </div>

      {/* ── SEARCH BAR ── */}
      <div className="px-6 mb-8 max-w-[1280px] w-full mx-auto lg:px-8">
        <div className="relative group w-full lg:max-w-3xl">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <Search size={24} className="text-white/60 group-focus-within:text-white transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#A32E52]/40 backdrop-blur-sm border border-white/10 rounded-[18px] py-4.5 pl-14 pr-4 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/10 transition-all text-lg"
          />
        </div>
      </div>

      {/* ── FORM CONTAINER ── */}
      <div className="px-6 max-w-[1280px] w-full mx-auto lg:px-8">
        <div className="bg-[#FAF7F2] rounded-[32px] overflow-hidden shadow-2xl">
          {/* Form Header */}
          <div className="bg-[#C1395C] px-6 py-4">
            <h3 className="text-white font-bold text-lg">Isi Form Refund berikut</h3>
          </div>

          <div className="p-6 lg:p-10 space-y-10">
            {/* Section 3: Additional Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-[#333] font-bold text-sm">3. Additional Details</span>
              </div>
              <div className="relative">
                <textarea
                  placeholder="Please provide more details about your issue..."
                  value={additionalDetails}
                  onChange={(e) => setAdditionalDetails(e.target.value.slice(0, 500))}
                  className="w-full h-32 p-4 bg-white border border-gray-200 rounded-[16px] text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#C1395C]/20 transition-all resize-none"
                />
                <div className="absolute bottom-4 right-4 text-[10px] font-bold text-gray-400">
                  {additionalDetails.length}/500
                </div>
              </div>
            </div>

            {/* Section 4: Upload Evidence */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-[#333] font-bold text-sm">4. Upload Evidence (Optional)</span>
              </div>
              <div className="w-full h-32 border-2 border-dashed border-gray-200 rounded-[16px] bg-white flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-gray-50 transition-all">
                <Upload size={24} className="text-gray-400" />
                <div className="text-center">
                  <p className="text-[12px] font-bold text-gray-600">Upload photos or videos</p>
                  <p className="text-[10px] text-gray-400">JPG, PNG, MP4 up to 10MB each</p>
                </div>
              </div>
            </div>

            {/* Section 5: Refund Method */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-[#333] font-bold text-sm">5. Refund Method</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {refundMethods.map((method) => (
                  <div
                    key={method.id}
                    onClick={() => setSelectedMethod(method.id)}
                    className={`p-4 rounded-[16px] border-2 cursor-pointer transition-all ${
                      selectedMethod === method.id
                        ? "bg-[#F3F0FF] border-[#6366F1]"
                        : "bg-white border-gray-100 hover:border-gray-200"
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-[10px] flex items-center justify-center mb-3 ${
                      selectedMethod === method.id ? "bg-[#6366F1] text-white" : "bg-gray-100 text-gray-500"
                    }`}>
                      {method.icon}
                    </div>
                    <h4 className="text-[13px] font-bold text-[#111] mb-1">{method.title}</h4>
                    <p className="text-[10px] text-gray-400 leading-tight">{method.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-gray-100">
              <button className="flex-1 py-4 px-6 bg-gray-100 text-gray-600 font-bold rounded-[16px] hover:bg-gray-200 transition-all active:scale-[0.98]">
                Cancel
              </button>
              <button className="flex-1 py-4 px-6 bg-[#6366F1] text-white font-bold rounded-[16px] hover:bg-[#5558e6] transition-all active:scale-[0.98] shadow-lg shadow-[#6366F1]/20">
                Submit Refund Request
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RefundPage;
