import React, { useEffect, useRef } from "react";
import { Star, Users, Bus, Headset } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

interface StatItem {
  id: string;
  icon: React.ReactNode;
  initialText: string;
  targetValue: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  useLocaleFormat?: boolean;
  label: string;
  showStars?: boolean;
}

const statsData: StatItem[] = [
  {
    id: "rating",
    icon: <Star className="text-brand-primary stroke-[2] w-4 h-4 sm:w-5 sm:h-5 lg:w-[22px] lg:h-[22px]" />,
    initialText: "0.0",
    targetValue: 5.0,
    decimals: 1,
    label: "Rating Pelanggan",
    showStars: true,
  },
  {
    id: "bus",
    icon: <Bus className="text-brand-primary stroke-[2] w-4 h-4 sm:w-5 sm:h-5 lg:w-[22px] lg:h-[22px]" />,
    initialText: "0+",
    targetValue: 100,
    suffix: "+",
    label: "Keberangkatan Bus",
  },
  {
    id: "penumpang",
    icon: <Users className="text-brand-primary stroke-[2] w-4 h-4 sm:w-5 sm:h-5 lg:w-[22px] lg:h-[22px]" />,
    initialText: "0+",
    targetValue: 5500,
    useLocaleFormat: true,
    suffix: "+",
    label: "Penumpang Dilayani",
  },
  {
    id: "support",
    icon: <Headset className="text-brand-primary stroke-[2] w-4 h-4 sm:w-5 sm:h-5 lg:w-[22px] lg:h-[22px]" />,
    initialText: "0/7",
    targetValue: 24,
    suffix: "/7",
    label: "Customer Support",
  },
];

export const FloatingTrust: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const numberRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia(sectionRef);

    // Desktop (>= 768px): Full scroll reveal animations
    mm.add("(min-width: 768px)", () => {
      // 1. SCROLL REVEAL FROM BOTTOM: Card Container Animation
      gsap.fromTo(
        cardRef.current,
        {
          y: 25,
          opacity: 0,
          scale: 0.98,
        },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.65,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 95%",
            once: true,
          },
        }
      );

      // 2. Staggered reveal for individual metric items
      gsap.fromTo(
        itemRefs.current,
        {
          y: 20,
          opacity: 0,
        },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.06,
          ease: "power2.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 93%",
            once: true,
          },
        }
      );

      // 3. ACCOUNTING COUNTER ANIMATION: Rolling Number from 0 to Target
      statsData.forEach((stat, index) => {
        const el = numberRefs.current[index];
        if (!el) return;

        const proxy = { val: 0 };
        gsap.to(proxy, {
          val: stat.targetValue,
          duration: 1.5,
          ease: "power2.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 93%",
            once: true,
          },
          onUpdate: () => {
            let formatted = "";
            if (stat.decimals) {
              formatted = proxy.val.toFixed(stat.decimals);
            } else if (stat.useLocaleFormat) {
              formatted = Math.floor(proxy.val).toLocaleString("id-ID");
            } else {
              formatted = Math.floor(proxy.val).toString();
            }
            el.innerText = `${stat.prefix || ""}${formatted}${stat.suffix || ""}`;
          },
        });
      });
    });

    // Mobile (< 768px): No scroll transition, immediate crisp presentation
    mm.add("(max-width: 767px)", () => {
      gsap.set([cardRef.current, ...itemRefs.current], {
        opacity: 1,
        y: 0,
        scale: 1,
        clearProps: "all",
      });

      statsData.forEach((stat, index) => {
        const el = numberRefs.current[index];
        if (!el) return;
        let formatted = "";
        if (stat.decimals) {
          formatted = stat.targetValue.toFixed(stat.decimals);
        } else if (stat.useLocaleFormat) {
          formatted = Math.floor(stat.targetValue).toLocaleString("id-ID");
        } else {
          formatted = Math.floor(stat.targetValue).toString();
        }
        el.innerText = `${stat.prefix || ""}${formatted}${stat.suffix || ""}`;
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="bg-brand-bg relative z-20 -mt-8 sm:-mt-14 lg:-mt-20 pb-8 lg:pb-10"
    >
      <div className="max-w-[1280px] mx-auto px-3.5 sm:px-6 lg:px-8">
        <div
          ref={cardRef}
          className="bg-white rounded-2xl lg:rounded-3xl shadow-[0_16px_40px_rgba(77,0,33,0.08)] border border-brand-primary/10 p-3.5 sm:p-6 lg:p-8 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-6 lg:gap-0 lg:divide-x divide-gray-100 will-change-transform"
        >
          {statsData.map((stat, idx) => (
            <div
              key={stat.id}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              className="flex items-center justify-start sm:justify-center gap-2 sm:gap-3.5 px-1 sm:px-3 will-change-transform group cursor-default min-w-0"
            >
              <div className="w-9 h-9 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-full border-[1.5px] sm:border-2 border-brand-primary flex items-center justify-center shrink-0 bg-brand-primary/5 group-hover:scale-110 group-hover:bg-brand-primary/10 transition-transform duration-300">
                {stat.icon}
              </div>
              <div className="text-left min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 leading-none">
                  <span
                    ref={(el) => {
                      numberRefs.current[idx] = el;
                    }}
                    className="text-base sm:text-xl lg:text-[26px] font-black text-gray-900 leading-none tabular-nums"
                  >
                    {stat.initialText}
                  </span>
                  {stat.showStars && (
                    <span className="text-amber-400 text-[9px] sm:text-xs tracking-tighter select-none font-sans">
                      ★★★★★
                    </span>
                  )}
                </div>
                <p className="text-[10px] sm:text-[12px] lg:text-[13px] text-gray-600 font-medium sm:font-semibold leading-tight mt-1 truncate sm:whitespace-normal">
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FloatingTrust;
