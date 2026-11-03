import { Bus, Headset, Star, Users } from "lucide-react";

const stats = [
  { label: "Rating Pelanggan", value: "4.8", icon: Star, stars: true },
  { label: "Keberangkatan Bus", value: "80+", icon: Bus },
  { label: "Penumpang Dilayani", value: "4.000+", icon: Users },
  { label: "Customer Support", value: "24/7", icon: Headset },
];

export default function FloatingTrust() {
  return (
    <section className="relative z-20 -mt-8 bg-brand-bg pb-8 sm:-mt-14 lg:-mt-20 lg:pb-10" aria-label="Ringkasan layanan">
      <div className="mx-auto max-w-[1280px] px-3.5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-brand-primary/10 bg-white p-3.5 shadow-[0_16px_40px_rgba(77,0,33,0.08)] sm:gap-6 sm:p-6 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:rounded-3xl lg:p-8">
          {stats.map(({ label, value, icon: Icon, stars }) => (
            <div key={label} className="flex min-w-0 items-center gap-2 px-1 sm:justify-center sm:gap-3.5 sm:px-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-brand-primary bg-brand-primary/5 sm:size-11 lg:size-12">
                <Icon className="size-4 text-brand-primary sm:size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 text-left">
                <span className="flex flex-wrap items-center gap-1 leading-none"><strong className="text-base font-black tabular-nums text-gray-900 sm:text-xl lg:text-[26px]">{value}</strong>{stars && <span className="text-[9px] text-amber-400 sm:text-xs" aria-label="Lima bintang">★★★★★</span>}</span>
                <span className="mt-1 block text-[10px] font-medium leading-tight text-gray-600 sm:text-xs">{label}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
