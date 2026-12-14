"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  Building2,
  CheckCircle2,
  Save,
  AlertCircle,
  Loader2,
  Lock,
  ArrowLeft,
} from "lucide-react";
import { OnboardingDossier, BusinessType } from "@/types/seller";
import { OnboardingTypeSwitcher } from "@/components/onboarding/OnboardingTypeSwitcher";

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: "PRIVATE_LIMITED", label: "Private Limited" },
  { value: "PARTNERSHIP_FIRM", label: "Partnership Firm" },
  { value: "LLP", label: "LLP" },
  { value: "SOLE_PROPRIETORSHIP", label: "Sole Proprietorship" },
  { value: "PUBLIC_LIMITED", label: "Public Limited" },
  { value: "OTHER", label: "Other" },
];

const INTENT_OPTIONS = [
  { value: "FULL_SALE", label: "Full Business Sale" },
  { value: "PARTIAL_STAKE_SALE", label: "Partial Stake Sale" },
  { value: "INVESTMENT", label: "Investment / Funding" },
  { value: "JOINT_VENTURE", label: "Joint Venture" },
  { value: "STRATEGIC_PARTNERSHIP", label: "Strategic Partnership" },
  { value: "ASSET_SALE", label: "Asset Sale" },
];

export default function SellerOnboardingPage() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [dossier, setDossier] = useState<OnboardingDossier | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Simple single-step form fields
  const [legalName, setLegalName] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType>("PRIVATE_LIMITED");
  const [industry, setIndustry] = useState("");
  const [registeredCity, setRegisteredCity] = useState("");
  const [registeredState, setRegisteredState] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [selectedIntent, setSelectedIntent] = useState("FULL_SALE");
  const [annualRevenue, setAnnualRevenue] = useState("");
  const [expectedValuation, setExpectedValuation] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");

  const loadDossier = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/v1/seller/onboarding");
      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error?.message || "Failed to load business profile");
      }

      const d: OnboardingDossier = json.data.dossier;
      setDossier(d);

      if (d.profile) {
        const defaultMobile =
          d.profile.mobile && d.profile.mobile !== "+919999999999"
            ? d.profile.mobile
            : user?.phone || d.profile.mobile || "";
        setMobile(defaultMobile);
        setEmail(d.profile.email || user?.email || "");
      } else {
        setMobile(user?.phone || "");
        setEmail(user?.email || "");
      }

      if (d.business) {
        setLegalName(d.business.legalName || "");
        setBusinessType(d.business.businessType || "PRIVATE_LIMITED");
        setIndustry(d.business.industry || "");
        setRegisteredCity(d.business.registeredCity || "");
        setRegisteredState(d.business.registeredState || "");
        setBusinessDescription(d.business.businessDescription || "");
      }

      if (d.financials && d.financials.length > 0) {
        setAnnualRevenue(d.financials[0].revenue ? String(d.financials[0].revenue) : "");
      }

      if (d.transactionPreferences) {
        if (d.transactionPreferences.intents?.length > 0) {
          setSelectedIntent(d.transactionPreferences.intents[0]);
        }
        if (d.transactionPreferences.expectedValuation) {
          setExpectedValuation(String(d.transactionPreferences.expectedValuation));
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to load business profile");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDossier();
  }, [loadDossier]);

  const status = dossier?.profile?.onboardingStatus || "DRAFT";
  const isLocked =
    status === "SUBMITTED" || status === "UNDER_REVIEW" || status === "VERIFIED";

  const saveAllSections = async () => {
    // 1. Save Promoter Contact Info
    const profileRes = await fetch("/api/v1/seller/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        designation: dossier?.profile?.designation || "Promoter / Owner",
        mobile: mobile.trim(),
        email: email.trim(),
        preferredCommMethod: dossier?.profile?.preferredCommMethod || "IN_APP",
      }),
    });
    const profileJson = await profileRes.json();
    if (!profileJson.success) {
      throw new Error(profileJson.error?.message || "Please enter a valid mobile number and email.");
    }

    // 2. Save Business Basic Info (preserving any advanced fields if already set)
    const bizRes = await fetch("/api/v1/seller/business", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        legalName: legalName.trim(),
        tradeName: dossier?.business?.tradeName || "",
        businessType,
        cin: dossier?.business?.cin || "",
        gstin: dossier?.business?.gstin || "",
        pan: dossier?.business?.pan || "",
        industry: industry.trim(),
        subSector: dossier?.business?.subSector || "",
        yearEstablished: dossier?.business?.yearEstablished || 2020,
        registeredState: registeredState.trim(),
        registeredCity: registeredCity.trim(),
        operatingLocations: dossier?.business?.operatingLocations || [],
        employeeCount: dossier?.business?.employeeCount ?? 10,
        businessDescription: businessDescription.trim(),
        website: dossier?.business?.website || "",
        msmeStatus: dossier?.business?.msmeStatus || "NONE",
        otherRegistrations: dossier?.business?.otherRegistrations || [],
      }),
    });
    const bizJson = await bizRes.json();
    if (!bizJson.success) {
      throw new Error(bizJson.error?.message || "Please check your business details.");
    }

    // 3. Save Revenue (keeps backend financial requirement satisfied without complex tables)
    const revNum = Number(annualRevenue) || 0;
    const financialsPayload =
      dossier?.financials && dossier.financials.length > 0
        ? dossier.financials.map((f, idx) => ({
            financialYear: f.financialYear,
            revenue: idx === 0 ? revNum : Number(f.revenue) || 0,
            ebitda: Number(f.ebitda) || 0,
            pat: Number(f.pat) || 0,
            netWorth: Number(f.netWorth) || 0,
            debt: Number(f.debt) || 0,
            assets: Number(f.assets) || 0,
            liabilities: Number(f.liabilities) || 0,
            isAudited: Boolean(f.isAudited),
          }))
        : [
            {
              financialYear: "2024-25",
              revenue: revNum,
              ebitda: 0,
              pat: 0,
              netWorth: 0,
              debt: 0,
              assets: 0,
              liabilities: 0,
              isAudited: false,
            },
          ];

    const finRes = await fetch("/api/v1/seller/financials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ financials: financialsPayload }),
    });
    const finJson = await finRes.json();
    if (!finJson.success) {
      throw new Error(finJson.error?.message || "Unable to save revenue figure.");
    }

    // 4. Ensure Ownership record exists (without overwriting if already populated)
    if (!dossier?.ownership || dossier.ownership.length === 0) {
      const ownerName =
        `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || "Business Promoter";
      const ownRes = await fetch("/api/v1/seller/ownership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerships: [
            {
              ownerType: "INDIVIDUAL_PROMOTER",
              ownerName,
              ownershipPercentage: 100,
              role: "Promoter",
            },
          ],
        }),
      });
      const ownJson = await ownRes.json();
      if (!ownJson.success) {
        throw new Error(ownJson.error?.message || "Unable to save promoter details.");
      }
    }

    // 5. Save Transaction Intent & Expected Valuation
    const valNum = Number(expectedValuation) || 0;
    const intentRes = await fetch("/api/v1/seller/transaction-preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        intents: [selectedIntent],
        stakeOfferedPercentage:
          selectedIntent === "FULL_SALE"
            ? 100
            : dossier?.transactionPreferences?.stakeOfferedPercentage ?? 50,
        expectedValuation: valNum,
        expectedTransactionValue: valNum,
        minAcceptableTerms: dossier?.transactionPreferences?.minAcceptableTerms || "",
        preferredTimeline: dossier?.transactionPreferences?.preferredTimeline || "3-6 Months",
        preferredBuyerType: dossier?.transactionPreferences?.preferredBuyerType || [],
        strategicObjectives: dossier?.transactionPreferences?.strategicObjectives || "",
        reasonForTransaction: dossier?.transactionPreferences?.reasonForTransaction || "",
      }),
    });
    const intentJson = await intentRes.json();
    if (!intentJson.success) {
      throw new Error(intentJson.error?.message || "Unable to save transaction preference.");
    }
  };

  const validateClientForm = (): string | null => {
    if (legalName.trim().length < 2) return "Please enter your business / company name.";
    if (industry.trim().length < 2) return "Please enter your industry or sector.";
    if (registeredCity.trim().length < 2) return "Please enter your city.";
    if (registeredState.trim().length < 2) return "Please enter your state.";
    if (!mobile.trim()) return "Please enter your contact mobile number.";
    if (!email.trim()) return "Please enter your email address.";
    if (businessDescription.trim().length < 20) {
      return "Please write a brief description of your business (at least 20 characters).";
    }
    return null;
  };

  const handleSaveDraft = async () => {
    const validationError = validateClientForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await saveAllSections();
      setSuccessMessage("Draft saved successfully.");
      await loadDossier();
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to save draft.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateClientForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await saveAllSections();

      const submitRes = await fetch("/api/v1/seller/onboarding/submit", {
        method: "POST",
      });
      const submitJson = await submitRes.json();
      if (!submitJson.success) {
        throw new Error(submitJson.error?.message || "Submission failed.");
      }

      setSuccessMessage(
        "Thank you! Your business details have been submitted for review."
      );
      await loadDossier();
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to submit details.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 text-[#1557A6] animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 bg-[#F7F9FC] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-5">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1557A6] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>
        </div>

        <OnboardingTypeSwitcher activeMode="seller" />

        {/* Header */}
        <div className="bg-white rounded-xl shadow-xs border border-[#D9E2EC] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EEF5FB] text-[#1557A6] flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-[#0B1F3A]">
                  Business Onboarding Form
                </h1>
                <p className="text-xs text-slate-600">
                  Share basic details about your business in one quick step.
                </p>
              </div>
            </div>

            <span
              className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                status === "VERIFIED"
                  ? "bg-emerald-100 text-emerald-800"
                  : status === "SUBMITTED" || status === "UNDER_REVIEW"
                  ? "bg-blue-100 text-blue-800"
                  : status === "CHANGES_REQUESTED"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {status.replace(/_/g, " ")}
            </span>
          </div>
        </div>

        {/* Status Banners */}
        {isLocked && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3 text-sm text-blue-900">
            <Lock className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Your business details are currently{" "}
              <strong>{status.replace(/_/g, " ")}</strong> and locked for review.
            </span>
          </div>
        )}

        {status === "CHANGES_REQUESTED" && dossier?.profile?.changesRequestedNotes && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
            <p className="font-bold">Changes Requested:</p>
            <p className="text-xs mt-1">{dossier.profile.changesRequestedNotes}</p>
          </div>
        )}

        {errorMessage && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 text-sm text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3 text-sm text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Single-Step Form */}
        <form
          onSubmit={handleSubmitForm}
          className="bg-white rounded-xl shadow-xs border border-[#D9E2EC] p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Business / Company Name *
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="e.g. Sharma Foods Pvt Ltd"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Business Type *
              </label>
              <select
                disabled={isLocked}
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              >
                {BUSINESS_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Industry / Sector *
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Manufacturing, Retail, IT"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                What are you looking for? *
              </label>
              <select
                disabled={isLocked}
                value={selectedIntent}
                onChange={(e) => setSelectedIntent(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              >
                {INTENT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                City *
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={registeredCity}
                onChange={(e) => setRegisteredCity(e.target.value)}
                placeholder="e.g. Patna"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                State *
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={registeredState}
                onChange={(e) => setRegisteredState(e.target.value)}
                placeholder="e.g. Bihar"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Contact Mobile *
              </label>
              <input
                type="tel"
                required
                disabled={isLocked}
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Contact Email *
              </label>
              <input
                type="email"
                required
                disabled={isLocked}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Approx. Annual Revenue (₹)
              </label>
              <input
                type="number"
                min={0}
                disabled={isLocked}
                value={annualRevenue}
                onChange={(e) => setAnnualRevenue(e.target.value)}
                placeholder="e.g. 5000000"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Expected Price / Valuation (₹)
              </label>
              <input
                type="number"
                min={0}
                disabled={isLocked}
                value={expectedValuation}
                onChange={(e) => setExpectedValuation(e.target.value)}
                placeholder="e.g. 10000000"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Brief About Your Business *
            </label>
            <textarea
              rows={3}
              required
              minLength={20}
              disabled={isLocked}
              value={businessDescription}
              onChange={(e) => setBusinessDescription(e.target.value)}
              placeholder="Briefly describe what your business does, products/services, and key highlights (min 20 characters)."
              className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
            />
          </div>

          {!isLocked && (
            <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>Save Draft</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1557A6] hover:bg-[#104789] rounded-lg shadow-xs transition-colors disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>Submit for Verification</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
