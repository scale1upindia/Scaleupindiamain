"use client";

import Link from "next/link";
import { Briefcase, TrendingUp, Handshake, Check } from "lucide-react";

export type OnboardingMode = "seller" | "buyer" | "partnership";

const OPTIONS: {
  mode: OnboardingMode;
  href: string;
  title: string;
  desc: string;
  icon: typeof Briefcase;
}[] = [
  {
    mode: "seller",
    href: "/onboarding/seller",
    title: "Promoter / Seller",
    desc: "100% buyout, equity dilution, or asset sale.",
    icon: Briefcase,
  },
  {
    mode: "buyer",
    href: "/onboarding/buyer",
    title: "Buyer / Investor",
    desc: "Targeted acquisitions and strategic investments.",
    icon: TrendingUp,
  },
  {
    mode: "partnership",
    href: "/onboarding/buyer?mode=partnership",
    title: "Partnership / JV",
    desc: "Synergy alliances and market expansion.",
    icon: Handshake,
  },
];

/**
 * Allows any authenticated user to switch between Seller, Buyer/Investor,
 * and Partnership/JV forms under one single account.
 */
export function OnboardingTypeSwitcher({
  activeMode,
}: {
  activeMode: OnboardingMode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-xs border border-[#D9E2EC] p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#0B1F3A] uppercase tracking-wider">
          Choose What You Want to Submit
        </p>
        <span className="text-[11px] text-slate-500">
          Use one account for buying, selling, investing, or partnering
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isActive = activeMode === opt.mode;
          return (
            <Link
              key={opt.mode}
              href={opt.href}
              className={`p-3.5 rounded-xl border-2 transition-all flex flex-col justify-between ${
                isActive
                  ? "border-[#1557A6] bg-[#EEF5FB] shadow-xs"
                  : "border-[#D9E2EC] hover:border-[#2878C8]/60 bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Icon className="w-4 h-4 text-[#1557A6]" />
                  {isActive && (
                    <span className="w-4 h-4 rounded-full bg-[#1557A6] text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <h3 className="text-xs font-bold text-[#0B1F3A]">{opt.title}</h3>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {opt.desc}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
