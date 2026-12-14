"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  ShieldCheck,
  LogOut,
  ArrowRight,
  ClipboardList,
  Briefcase,
  TrendingUp,
  Handshake,
  Bell,
  Search,
} from "lucide-react";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [sellerStatus, setSellerStatus] = useState<string | null>(null);
  const [buyerStatus, setBuyerStatus] = useState<string | null>(null);

  const isStaff = Boolean(
    user &&
      (user.permissions.includes("sellers.read") ||
        user.permissions.includes("buyers.read") ||
        user.roles.some((r) => ["SUPER_ADMIN", "ADMIN", "VERIFICATION_MANAGER"].includes(r)))
  );

  useEffect(() => {
    if (!user) return;

    fetch("/api/v1/seller/onboarding")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data?.dossier?.profile?.onboardingStatus) {
          setSellerStatus(json.data.dossier.profile.onboardingStatus);
        }
      })
      .catch(() => {});

    fetch("/api/v1/buyer/profile")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data?.dossier?.profile?.onboardingStatus) {
          setBuyerStatus(json.data.dossier.profile.onboardingStatus);
        }
      })
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1557A6]" />
      </div>
    );
  }

  const formatStatusBadge = (status: string | null) => {
    const label = status ? status.replace(/_/g, " ") : "NOT STARTED";
    const color =
      status === "VERIFIED"
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : status === "SUBMITTED" || status === "UNDER_REVIEW"
        ? "bg-blue-50 text-blue-700 border-blue-200"
        : status === "CHANGES_REQUESTED"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-slate-100 text-slate-700 border-slate-200";
    return (
      <span
        className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border ${color}`}
      >
        {label}
      </span>
    );
  };

  return (
    <div className="flex-1 py-10 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full space-y-6">
      {/* Welcome Header */}
      <div className="bg-white rounded-xl shadow-xs border border-[#D9E2EC] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center font-bold text-lg shrink-0">
              {user.firstName?.[0] || "U"}
              {user.lastName?.[0] || ""}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">
                  Welcome, {user.firstName} {user.lastName}
                </h1>
                {user.isEmailVerified && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    Verified
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isStaff && (
              <Link
                href="/admin/sellers"
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1557A6] bg-[#EEF5FB] hover:bg-[#DCEBF8] rounded-lg transition-colors border border-[#1557A6]/20"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Admin Console</span>
              </Link>
            )}
            <button
              onClick={() => logout()}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Unified Intent Selection — One Account for All Actions */}
      <div className="bg-white rounded-xl shadow-xs border border-[#D9E2EC] p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#0B1F3A]">
            What would you like to do?
          </h2>
          <p className="text-xs text-slate-600">
            Use this single account to sell a business, buy or invest, or explore a partnership — fill any form below.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Option 1: Promoter / Seller */}
          <div className="p-5 rounded-xl border border-[#D9E2EC] bg-[#F7F9FC] flex flex-col justify-between gap-4 hover:border-[#1557A6] transition-colors">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-lg bg-[#EEF5FB] text-[#1557A6] flex items-center justify-center">
                  <Briefcase className="w-4 h-4" />
                </div>
                {formatStatusBadge(sellerStatus)}
              </div>
              <h3 className="text-sm font-bold text-[#0B1F3A]">Promoter / Seller</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                100% buyout, equity dilution, or asset sale.
              </p>
            </div>
            <Link
              href="/onboarding/seller"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1557A6] hover:bg-[#104789] text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <span>Open Seller Form</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Option 2: Buyer / Investor */}
          <div className="p-5 rounded-xl border border-[#D9E2EC] bg-[#F7F9FC] flex flex-col justify-between gap-4 hover:border-[#1557A6] transition-colors">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-lg bg-[#EEF5FB] text-[#1557A6] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                {formatStatusBadge(buyerStatus)}
              </div>
              <h3 className="text-sm font-bold text-[#0B1F3A]">Buyer / Investor</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Targeted acquisitions and strategic investments.
              </p>
            </div>
            <Link
              href="/onboarding/buyer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1557A6] hover:bg-[#104789] text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <span>Open Buyer Form</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Option 3: Partnership / JV */}
          <div className="p-5 rounded-xl border border-[#D9E2EC] bg-[#F7F9FC] flex flex-col justify-between gap-4 hover:border-[#1557A6] transition-colors">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-lg bg-[#EEF5FB] text-[#1557A6] flex items-center justify-center">
                  <Handshake className="w-4 h-4" />
                </div>
                {formatStatusBadge(buyerStatus)}
              </div>
              <h3 className="text-sm font-bold text-[#0B1F3A]">Partnership / JV</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Synergy alliances and market expansion.
              </p>
            </div>
            <Link
              href="/onboarding/buyer?mode=partnership"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1557A6] hover:bg-[#104789] text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <span>Open Partnership Form</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Simple Quick Links */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
          >
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <span>Browse Opportunities</span>
          </Link>
          <Link
            href="/seller/opportunities"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
          >
            <Briefcase className="w-3.5 h-3.5 text-slate-500" />
            <span>My Listings</span>
          </Link>
          <Link
            href="/notifications"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
          >
            <Bell className="w-3.5 h-3.5 text-slate-500" />
            <span>Notifications</span>
          </Link>
        </div>
      </div>

      {/* Staff Console (Admins & Reviewers only) */}
      {isStaff && (
        <div className="bg-white rounded-xl shadow-xs border border-emerald-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wider">
              <ClipboardList className="w-4 h-4 text-emerald-600" />
              <span>Staff Verification Console</span>
            </div>
            <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              Internal Staff
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link
              href="/admin/sellers"
              className="flex items-center justify-between px-4 py-2.5 bg-[#1557A6] hover:bg-[#104789] text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <span>Review Sellers</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/admin/buyers"
              className="flex items-center justify-between px-4 py-2.5 bg-[#0B1F3A] hover:bg-[#102B4E] text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <span>Review Buyers</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/admin/opportunities"
              className="flex items-center justify-between px-4 py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <span>Opportunities</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
