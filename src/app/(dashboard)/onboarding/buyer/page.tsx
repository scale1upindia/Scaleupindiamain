"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { OnboardingTypeSwitcher } from "@/components/onboarding/OnboardingTypeSwitcher";
import {
  Target,
  CheckCircle2,
  Save,
  AlertCircle,
  Loader2,
  Lock,
  ArrowLeft,
} from "lucide-react";
import {
  BuyerDossier,
  BuyerType,
  EntityType,
  TransactionType,
} from "@/types/buyer";

const BUYER_TYPE_OPTIONS: { value: BuyerType; label: string }[] = [
  { value: "INDIVIDUAL_INVESTOR", label: "Individual Investor" },
  { value: "CORPORATE_BUYER", label: "Corporate Buyer / Company" },
  { value: "FAMILY_OFFICE", label: "Family Office" },
  { value: "PE_FUND", label: "Private Equity (PE) Fund" },
  { value: "VC_FUND", label: "Venture Capital (VC) Fund" },
  { value: "STRATEGIC_PARTNER", label: "Strategic Partner" },
  { value: "OTHER", label: "Other" },
];

const TRANSACTION_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: "FULL_ACQUISITION", label: "Full Business Acquisition" },
  { value: "MAJORITY_STAKE", label: "Majority Stake (>50%)" },
  { value: "MINORITY_STAKE", label: "Minority Stake (<50%)" },
  { value: "STRATEGIC_INVESTMENT", label: "Strategic Investment" },
  { value: "JOINT_VENTURE", label: "Joint Venture" },
  { value: "STRATEGIC_PARTNERSHIP", label: "Strategic Partnership" },
  { value: "ASSET_ACQUISITION", label: "Asset Acquisition" },
];

function inferEntityType(buyerType: BuyerType): EntityType {
  switch (buyerType) {
    case "INDIVIDUAL_INVESTOR":
      return "INDIVIDUAL";
    case "PE_FUND":
    case "VC_FUND":
      return "FUND";
    case "FAMILY_OFFICE":
      return "FAMILY_OFFICE";
    default:
      return "COMPANY";
  }
}

function BuyerOnboardingForm() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const isPartnershipMode = searchParams.get("mode") === "partnership";

  const [loading, setLoading] = useState(true);
  const [dossier, setDossier] = useState<BuyerDossier | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Simple single-step form fields
  const [legalName, setLegalName] = useState("");
  const [buyerType, setBuyerType] = useState<BuyerType>("CORPORATE_BUYER");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [targetIndustry, setTargetIndustry] = useState("");
  const [transactionType, setTransactionType] = useState<TransactionType>("FULL_ACQUISITION");
  const [minInvestment, setMinInvestment] = useState("");
  const [maxInvestment, setMaxInvestment] = useState("");
  const [description, setDescription] = useState("");

  const loadDossier = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/v1/buyer/profile");
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load requirement profile");
      }

      const d: BuyerDossier = json.data.dossier;
      setDossier(d);

      if (d.profile) {
        setLegalName(
          d.profile.legalName && d.profile.legalName !== "Pending Organization Details"
            ? d.profile.legalName
            : ""
        );
        setBuyerType(
          isPartnershipMode && d.profile.onboardingStatus === "DRAFT" && !d.mandates?.length
            ? "STRATEGIC_PARTNER"
            : d.profile.buyerType || (isPartnershipMode ? "STRATEGIC_PARTNER" : "CORPORATE_BUYER")
        );
        setCity(d.profile.city && d.profile.city !== "Not Specified" ? d.profile.city : "");
        setState(d.profile.state && d.profile.state !== "Not Specified" ? d.profile.state : "");
        const defaultPhone =
          d.profile.phone && d.profile.phone !== "+91 9999999999"
            ? d.profile.phone
            : user?.phone || d.profile.phone || "";
        setPhone(defaultPhone);
        setEmail(d.profile.email || user?.email || "");
        setDescription(d.profile.description || "");
      } else {
        setPhone(user?.phone || "");
        setEmail(user?.email || "");
      }

      if (d.mandates && d.mandates.length > 0) {
        const primary = d.mandates[0];
        if (primary.targetIndustries && primary.targetIndustries.length > 0) {
          setTargetIndustry(primary.targetIndustries[0].industry || "");
        }
        if (primary.transactionTypes && primary.transactionTypes.length > 0) {
          setTransactionType(primary.transactionTypes[0]);
        }
        if (primary.minInvestment !== undefined && primary.minInvestment !== null) {
          setMinInvestment(String(primary.minInvestment));
        }
        if (primary.maxInvestment !== undefined && primary.maxInvestment !== null) {
          setMaxInvestment(String(primary.maxInvestment));
        }
        if (!d.profile?.description && primary.description) {
          setDescription(primary.description);
        }
      } else if (isPartnershipMode) {
        setTransactionType("JOINT_VENTURE");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to load requirement profile");
    } finally {
      setLoading(false);
    }
  }, [user, isPartnershipMode]);

  useEffect(() => {
    loadDossier();
  }, [loadDossier]);

  const status = dossier?.profile?.onboardingStatus || "DRAFT";
  const isLocked =
    status === "SUBMITTED" || status === "UNDER_REVIEW" || status === "VERIFIED";

  const saveAllSections = async () => {
    const contactName =
      dossier?.profile?.contactName ||
      `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
      legalName.trim();

    // 1. Save Buyer Profile
    const profileRes = await fetch("/api/v1/buyer/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        buyerType,
        legalName: legalName.trim(),
        tradeName: dossier?.profile?.tradeName || null,
        entityType: dossier?.profile?.entityType || inferEntityType(buyerType),
        registrationNumber: dossier?.profile?.registrationNumber || null,
        country: dossier?.profile?.country || "India",
        state: state.trim(),
        city: city.trim(),
        website: dossier?.profile?.website || null,
        yearEstablished: dossier?.profile?.yearEstablished || null,
        industry: targetIndustry.trim() || dossier?.profile?.industry || null,
        description: description.trim() || null,
        fundSize: dossier?.profile?.fundSize ?? null,
        aum: dossier?.profile?.aum ?? null,
        currentVintage: dossier?.profile?.currentVintage ?? null,
        typicalTicketSize: dossier?.profile?.typicalTicketSize ?? null,
        contactName,
        designation: dossier?.profile?.designation || "Investor / Buyer",
        email: email.trim(),
        phone: phone.trim(),
        preferredCommMethod: dossier?.profile?.preferredCommMethod || "IN_APP",
      }),
    });
    const profileJson = await profileRes.json();
    if (!profileJson.success) {
      throw new Error(profileJson.error?.message || "Please check your contact & profile details.");
    }

    // 2. Create or update primary Mandate
    const minVal = Math.max(0, Number(minInvestment) || 0);
    const rawMax = Number(maxInvestment) || 0;
    const maxVal = rawMax >= minVal ? rawMax : minVal;

    const existingMandate = dossier?.mandates?.[0];
    const mandatePayload = {
      name: existingMandate?.name || `${legalName.trim()} Requirement`,
      description: description.trim() || existingMandate?.description || undefined,
      minInvestment: minVal,
      maxInvestment: maxVal,
      revenueMin: existingMandate?.revenueMin ?? 0,
      employeeMin: existingMandate?.employeeMin ?? 0,
      businessAgeMin: existingMandate?.businessAgeMin ?? 0,
      transactionTypes: [transactionType],
      controlPreference: existingMandate?.controlPreference || "MAJORITY_CONTROL",
      strategicObjectives:
        existingMandate?.strategicObjectives?.length
          ? existingMandate.strategicObjectives
          : ["Business Expansion"],
      investmentHorizon: existingMandate?.investmentHorizon || "MEDIUM_TERM",
      fundingSource: existingMandate?.fundingSource || "OWN_CAPITAL",
      targetIndustries: [
        {
          industry: targetIndustry.trim() || "All Industries",
          subSectors: [],
        },
      ],
      targetGeographies:
        existingMandate?.targetGeographies?.length
          ? existingMandate.targetGeographies.map((g) => ({
              region: g.region,
              countries: g.countries || ["India"],
              states: g.states || [],
              cities: g.cities || [],
            }))
          : [
              {
                region: "PAN_INDIA",
                countries: ["India"],
                states: [],
                cities: [],
              },
            ],
    };

    const mandateUrl = existingMandate
      ? `/api/v1/buyer/mandates/${existingMandate.id}`
      : "/api/v1/buyer/mandates";
    const mandateMethod = existingMandate ? "PATCH" : "POST";

    const mandateRes = await fetch(mandateUrl, {
      method: mandateMethod,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mandatePayload),
    });
    const mandateJson = await mandateRes.json();
    if (!mandateJson.success) {
      throw new Error(mandateJson.error?.message || "Unable to save requirement preferences.");
    }
  };

  const validateForm = (): string | null => {
    if (legalName.trim().length < 2) return "Please enter your name or organization name.";
    if (city.trim().length < 2) return "Please enter your city.";
    if (state.trim().length < 2) return "Please enter your state.";
    if (phone.trim().length < 7) return "Please enter a valid contact mobile number.";
    if (!email.trim()) return "Please enter a valid email address.";
    if (targetIndustry.trim().length < 2) return "Please enter your preferred industry / sector.";
    return null;
  };

  const handleSaveDraft = async () => {
    const err = validateForm();
    if (err) {
      setErrorMessage(err);
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await saveAllSections();
      setSuccessMessage("Draft saved successfully.");
      await loadDossier();
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to save draft.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateForm();
    if (err) {
      setErrorMessage(err);
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await saveAllSections();

      const submitRes = await fetch("/api/v1/buyer/onboarding/submit", {
        method: "POST",
      });
      const submitJson = await submitRes.json();
      if (!submitJson.success) {
        throw new Error(submitJson.error?.message || "Submission failed.");
      }

      setSuccessMessage(
        "Thank you! Your investment requirement has been submitted for review."
      );
      await loadDossier();
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to submit details.");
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

        <OnboardingTypeSwitcher activeMode={isPartnershipMode ? "partnership" : "buyer"} />

        {/* Header */}
        <div className="bg-white rounded-xl shadow-xs border border-[#D9E2EC] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EEF5FB] text-[#1557A6] flex items-center justify-center shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-[#0B1F3A]">
                  {isPartnershipMode
                    ? "Partnership / JV Form"
                    : "Buyer / Investor Requirement Form"}
                </h1>
                <p className="text-xs text-slate-600">
                  {isPartnershipMode
                    ? "Share basic details about the partnership or joint venture you are looking for."
                    : "Share basic details about what kind of business you are looking for."}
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

        {isLocked && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3 text-sm text-blue-900">
            <Lock className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Your requirement profile is currently{" "}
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
                Your Name / Organization Name *
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="e.g. Rajesh Kulkarni / Apex Capital"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Buyer / Investor Type *
              </label>
              <select
                disabled={isLocked}
                value={buyerType}
                onChange={(e) => setBuyerType(e.target.value as BuyerType)}
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              >
                {BUYER_TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Preferred Industry / Sector *
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={targetIndustry}
                onChange={(e) => setTargetIndustry(e.target.value)}
                placeholder="e.g. Manufacturing, Healthcare, Retail"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Deal Type *
              </label>
              <select
                disabled={isLocked}
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value as TransactionType)}
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              >
                {TRANSACTION_OPTIONS.map((opt) => (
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
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Mumbai"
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
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Maharashtra"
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
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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
                Min Budget (₹)
              </label>
              <input
                type="number"
                min={0}
                disabled={isLocked}
                value={minInvestment}
                onChange={(e) => setMinInvestment(e.target.value)}
                placeholder="e.g. 5000000"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Max Budget (₹)
              </label>
              <input
                type="number"
                min={0}
                disabled={isLocked}
                value={maxInvestment}
                onChange={(e) => setMaxInvestment(e.target.value)}
                placeholder="e.g. 50000000"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Brief Notes (Optional)
            </label>
            <textarea
              rows={3}
              disabled={isLocked}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Any specific preference, location, or business size you are looking for."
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

export default function BuyerOnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 text-[#1557A6] animate-spin" />
        </div>
      }
    >
      <BuyerOnboardingForm />
    </Suspense>
  );
}
