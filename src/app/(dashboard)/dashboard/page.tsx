"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  ShieldCheck,
  LogOut,
  ArrowRight,
  ClipboardList,
  FileText,
  Target,
  Bell,
  Briefcase,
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

  const isPromoter = Boolean(
    user &&
      (user.roles.includes("PROMOTER") ||
        (!user.roles.some((r) => ["BUYER", "INVESTOR", "PARTNER"].includes(r)) && !isStaff))
  );

  const isBuyer = Boolean(
    user && user.roles.some((r) => ["BUYER", "INVESTOR", "PARTNER"].includes(r))
  );

  useEffect(() => {
    if (!user) return;

    if (isPromoter) {
      fetch("/api/v1/seller/onboarding")
        .then((r) => r.json())
        .then((json) => {
          if (json.success && json.data?.dossier?.profile?.onboardingStatus) {
            setSellerStatus(json.data.dossier.profile.onboardingStatus);
          }
        })
        .catch(() => {});
    }

    if (isBuyer) {
      fetch("/api/v1/buyer/profile")
        .then((r) => r.json())
        .then((json) => {
          if (json.success && json.data?.dossier?.profile?.onboardingStatus) {
            setBuyerStatus(json.data.dossier.profile.onboardingStatus);
          }
        })
        .catch(() => {});
    }
  }, [user, isPromoter, isBuyer]);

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
      <span className={`text-[11px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full border ${color}`}>
        {label}
      </span>
    );
  };

  return (
    <div className="flex-1 py-10 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full space-y-6">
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

      {/* Primary Role Workspace */}
      {isPromoter && (
        <div className="bg-white rounded-xl shadow-xs border border-[#D9E2EC] p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1557A6] uppercase tracking-wider">
                <FileText className="w-4 h-4" />
                <span>Business Onboarding</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Share Your Business Details
              </h2>
              <p className="text-sm text-slate-600">
                Fill out a quick single-step form with your basic business info so our team can review and assist you.
              </p>
            </div>
            {formatStatusBadge(sellerStatus)}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/onboarding/seller"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1557A6] hover:bg-[#104789] text-white text-sm font-semibold rounded-lg shadow-xs transition-colors"
            >
              <span>
                {sellerStatus === "SUBMITTED" || sellerStatus === "UNDER_REVIEW" || sellerStatus === "VERIFIED"
                  ? "View Submitted Form"
                  : "Open Business Form"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/seller/opportunities"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
            >
              <Briefcase className="w-4 h-4 text-slate-500" />
              <span>My Listings</span>
            </Link>
            <Link
              href="/notifications"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
            >
              <Bell className="w-4 h-4 text-slate-500" />
              <span>Notifications</span>
            </Link>
          </div>
        </div>
      )}

      {isBuyer && (
        <div className="bg-white rounded-xl shadow-xs border border-[#D9E2EC] p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1557A6] uppercase tracking-wider">
                <Target className="w-4 h-4" />
                <span>Buyer / Investor Profile</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Share Your Investment Requirement
              </h2>
              <p className="text-sm text-slate-600">
                Complete a quick single-step form with your basic requirements to connect with verified businesses.
              </p>
            </div>
            {formatStatusBadge(buyerStatus)}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/onboarding/buyer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1557A6] hover:bg-[#104789] text-white text-sm font-semibold rounded-lg shadow-xs transition-colors"
            >
              <span>
                {buyerStatus === "SUBMITTED" || buyerStatus === "UNDER_REVIEW" || buyerStatus === "VERIFIED"
                  ? "View Submitted Form"
                  : "Open Requirement Form"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/opportunities"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
            >
              <Search className="w-4 h-4 text-slate-500" />
              <span>Browse Opportunities</span>
            </Link>
            <Link
              href="/notifications"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
            >
              <Bell className="w-4 h-4 text-slate-500" />
              <span>Notifications</span>
            </Link>
          </div>
        </div>
      )}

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
