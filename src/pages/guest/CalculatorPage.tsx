import React, { useState, useEffect } from "react";
import Navigation from "../../components/guest/Navigation";
import { 
  Calculator, 
  Calendar as CalendarIcon, 
  ArrowRight, 
  Info,
  Clock,
  RotateCcw,
  CalendarDays,
  Plus,
  ArrowLeftRight
} from "lucide-react";

type CalcMode = 'diff' | 'add';

const CalculatorPage: React.FC = () => {
  const [activeMode, setActiveMode] = useState<CalcMode>('diff');

  // Helper to get today's date in YYYY-MM-DD
  const getTodayStr = () => new Date().toISOString().split('T')[0];

  // Mode 1: Date to Date -> Days
  const [startDate1, setStartDate1] = useState<string>("");
  const [endDate1, setEndDate1] = useState<string>("");
  const [daysDiff, setDaysDiff] = useState<number | null>(null);

  // Mode 2: Date + Days -> Date
  const [startDate2, setStartDate2] = useState<string>(getTodayStr());
  const [addDays, setAddDays] = useState<string>("");
  const [resultDate, setResultDate] = useState<string | null>(null);

  // Effect Mode 1
  useEffect(() => {
    if (startDate1 && endDate1) {
      const start = new Date(startDate1);
      const end = new Date(endDate1);
      const diffTime = end.getTime() - start.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setDaysDiff(diffDays >= 0 ? diffDays : null);
    } else {
      setDaysDiff(null);
    }
  }, [startDate1, endDate1]);

  // Effect Mode 2
  useEffect(() => {
    if (startDate2 && addDays) {
      const start = new Date(startDate2);
      const res = new Date(start);
      res.setDate(start.getDate() + parseInt(addDays));
      
      if (!isNaN(res.getTime())) {
        const options: Intl.DateTimeFormatOptions = { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        };
        setResultDate(res.toLocaleDateString('id-ID', options));
      } else {
        setResultDate(null);
      }
    } else {
      setResultDate(null);
    }
  }, [startDate2, addDays]);

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-32 lg:pb-20">
      <Navigation />
      
      {/* HEADER HERO */}
      <div className="bg-[#8B1E3F] px-6 pt-24 pb-12 lg:pt-40 lg:pb-32 rounded-b-[40px] lg:rounded-b-[0px] relative overflow-hidden text-center">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
        <div className="max-w-[1280px] mx-auto w-full lg:px-8 relative z-10">
          <div className="flex items-center justify-center gap-3 mb-4">
             <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white backdrop-blur-md">
                <Calculator size={20} />
             </div>
             <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.3em]">Smart Toolkit</span>
          </div>
          <h1 className="text-4xl lg:text-6xl font-extrabold tracking-tight text-white mb-4">Hitung Hari</h1>
          <p className="text-white/60 text-sm max-w-md mx-auto leading-relaxed font-medium">
            Pilih jenis perhitungan yang Anda butuhkan untuk merencanakan perjalanan.
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 relative z-20 -mt-8 lg:-mt-12">
        
        {/* MODE SWITCHER (TABS) */}
        <div className="bg-white/80 backdrop-blur-xl p-2 rounded-[28px] shadow-xl shadow-black/5 border border-white flex gap-3 mb-8">
           <button 
             onClick={() => setActiveMode('diff')}
             className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-[22px] text-[11px] font-black uppercase tracking-widest transition-all duration-300 ${
               activeMode === 'diff' 
               ? "bg-[#8B1E3F] text-white shadow-lg shadow-rose-900/20" 
               : "bg-gray-50 text-gray-400 hover:text-gray-600"
             }`}
           >
             <ArrowLeftRight size={14} /> Selisih Hari
           </button>
           <button 
             onClick={() => setActiveMode('add')}
             className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-[22px] text-[11px] font-black uppercase tracking-widest transition-all duration-300 ${
               activeMode === 'add' 
               ? "bg-[#8B1E3F] text-white shadow-lg shadow-rose-900/20" 
               : "bg-gray-50 text-gray-400 hover:text-gray-600"
             }`}
           >
             <Clock size={14} /> Kalkulator Waktu
           </button>
        </div>

        {/* CALCULATOR CARD */}
        <div className="bg-white rounded-[48px] p-8 lg:p-12 shadow-2xl shadow-gray-200/50 border border-gray-50 min-h-[500px] flex flex-col">
           
           {activeMode === 'diff' ? (
             /* MODE 1: HITUNG SELISIH HARI */
             <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8 flex-1 flex flex-col">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-[#8B1E3F]">
                    <CalendarDays size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-gray-900 leading-none">Hitung Selisih Hari</h3>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">Date to Date</p>
                  </div>
                </div>

                <div className="space-y-6 flex-1">
                   <div className="space-y-2">
                      <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Tanggal Mulai</label>
                      <input 
                        type="date" 
                        value={startDate1}
                        onChange={(e) => setStartDate1(e.target.value)}
                        className="w-full bg-gray-50 border-none rounded-[24px] py-5 px-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900"
                      />
                   </div>

                   <div className="flex justify-center text-gray-200 py-2">
                      <ArrowRight size={20} className="rotate-90" />
                   </div>

                   <div className="space-y-2">
                      <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Tanggal Selesai</label>
                      <input 
                        type="date" 
                        value={endDate1}
                        onChange={(e) => setEndDate1(e.target.value)}
                        className="w-full bg-gray-50 border-none rounded-[24px] py-5 px-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900"
                      />
                   </div>
                </div>

                <div className="mt-10 pt-10 border-t border-dashed border-gray-100 flex flex-col items-center">
                   {daysDiff !== null ? (
                     <div className="text-center animate-in zoom-in duration-500">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Durasi</p>
                        <div className="flex items-baseline gap-2">
                           <span className="text-7xl font-black text-[#8B1E3F] tracking-tighter">{daysDiff}</span>
                           <span className="text-xl font-black text-gray-900">Hari</span>
                        </div>
                     </div>
                   ) : (
                     <div className="py-8 text-center">
                        <Clock size={32} className="text-gray-200 mx-auto mb-2" />
                        <p className="text-[11px] font-bold text-gray-300 uppercase tracking-widest italic">Pilih kedua tanggal</p>
                     </div>
                   )}
                   <button 
                     onClick={() => {setStartDate1(""); setEndDate1("");}}
                     className="mt-6 flex items-center gap-2 text-[9px] font-black text-gray-300 uppercase tracking-[0.2em] hover:text-rose-500 transition-colors"
                   >
                     <RotateCcw size={12} /> Reset
                   </button>
                </div>
             </div>
           ) : (
             /* MODE 2: KALKULATOR WAKTU (DATE + DAYS) */
             <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8 flex-1 flex flex-col">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                    <Clock size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-gray-900 leading-none">Kalkulator Waktu</h3>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">Date + Duration</p>
                  </div>
                </div>

                <div className="space-y-6 flex-1">
                   <div className="space-y-2">
                      <div className="flex justify-between items-center px-1">
                        <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Tanggal Mulai</label>
                        <button 
                          onClick={() => setStartDate2(getTodayStr())}
                          className="text-[9px] font-black text-emerald-600 uppercase tracking-widest hover:underline"
                        >
                          Hari Ini
                        </button>
                      </div>
                      <input 
                        type="date" 
                        value={startDate2}
                        onChange={(e) => setStartDate2(e.target.value)}
                        className="w-full bg-gray-50 border-none rounded-[24px] py-5 px-6 outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all font-bold text-gray-900"
                      />
                   </div>

                   <div className="flex justify-center text-gray-200 py-2">
                      <Plus size={20} />
                   </div>

                   <div className="space-y-2">
                      <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Jumlah Hari</label>
                      <input 
                        type="number" 
                        placeholder="Contoh: 30"
                        value={addDays}
                        onChange={(e) => setAddDays(e.target.value)}
                        className="w-full bg-gray-50 border-none rounded-[24px] py-5 px-6 outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      />
                   </div>
                </div>

                <div className="mt-10 pt-10 border-t border-dashed border-gray-100 flex flex-col items-center">
                   {resultDate ? (
                     <div className="text-center animate-in zoom-in duration-500">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Tanggal Berakhir</p>
                        <p className="text-2xl lg:text-3xl font-black text-emerald-600 leading-tight max-w-[280px] mx-auto">
                           {resultDate}
                        </p>
                     </div>
                   ) : (
                     <div className="py-8 text-center">
                        <Clock size={32} className="text-gray-200 mx-auto mb-2" />
                        <p className="text-[11px] font-bold text-gray-300 uppercase tracking-widest italic">Masukkan jumlah hari</p>
                     </div>
                   )}
                   <button 
                     onClick={() => {setStartDate2(getTodayStr()); setAddDays("");}}
                     className="mt-6 flex items-center gap-2 text-[9px] font-black text-gray-300 uppercase tracking-[0.2em] hover:text-emerald-500 transition-colors"
                   >
                     <RotateCcw size={12} /> Reset
                   </button>
                </div>
             </div>
           )}
        </div>

        {/* FOOTER INFO */}
        <div className="mt-8 bg-gray-50 rounded-[32px] p-6 lg:p-8 flex gap-5 items-start border border-gray-100">
           <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-blue-500 shrink-0">
              <Info size={24} />
           </div>
           <div className="space-y-1">
              <h4 className="text-sm font-black text-gray-900 uppercase tracking-tight">Penting untuk Diketahui</h4>
              <p className="text-[11px] text-gray-400 font-medium leading-relaxed">
                Beberapa jenis visa menghitung hari pertama sebagai Hari ke-1 secara penuh. Kalkulator ini menggunakan perhitungan standar selisih hari. Pastikan Anda melakukan verifikasi ulang dengan aturan resmi imigrasi terkait.
              </p>
           </div>
        </div>
      </div>

    </div>
  );
};

export default CalculatorPage;
