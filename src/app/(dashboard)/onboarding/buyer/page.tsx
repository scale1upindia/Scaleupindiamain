"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  CheckCircle2,
  Save,
  AlertCircle,
  Loader2,
  Lock,
  ArrowLeft,
  RotateCcw,
} from "lucide-react";
import {
  BuyerDossier,
  BuyerType,
  EntityType,
  TransactionType,
  RegionType,
  FundingSource,
  InvestmentHorizon,
  ControlPreference,
} from "@/types/buyer";
import { OnboardingTypeSwitcher } from "@/components/onboarding/OnboardingTypeSwitcher";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";

const BUYER_TYPE_OPTIONS: { value: BuyerType; label: string }[] = [
  { value: "INDIVIDUAL_INVESTOR", label: "Individual Investor" },
  { value: "CORPORATE_BUYER", label: "Corporate Buyer / Company" },
  { value: "FAMILY_OFFICE", label: "Family Office" },
  { value: "PE_FUND", label: "Private Equity (PE) Fund" },
  { value: "VC_FUND", label: "Venture Capital (VC) Fund" },
  { value: "OTHER", label: "Other" },
];

const BUYER_DEAL_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: "FULL_ACQUISITION", label: "Full Business Acquisition" },
  { value: "MAJORITY_STAKE", label: "Majority Stake (>50%)" },
  { value: "MINORITY_STAKE", label: "Minority Stake (<50%)" },
  { value: "STRATEGIC_INVESTMENT", label: "Strategic Investment" },
  { value: "ASSET_ACQUISITION", label: "Asset Acquisition" },
];

const PARTNERSHIP_DEAL_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: "JOINT_VENTURE", label: "Joint Venture (JV)" },
  { value: "STRATEGIC_PARTNERSHIP", label: "Strategic Partnership / Alliance" },
];

const PARTNERSHIP_OBJECTIVES = [
  "Market Expansion",
  "Technology & IP Collaboration",
  "Distribution & Supply Chain Synergy",
  "Co-Manufacturing / Capacity Expansion",
  "Capital + Operational Partnership",
];

const REGION_OPTIONS: { value: RegionType; label: string }[] = [
  { value: "PAN_INDIA", label: "Pan India" },
  { value: "NORTH_INDIA", label: "North India" },
  { value: "SOUTH_INDIA", label: "South India" },
  { value: "EAST_INDIA", label: "East India" },
  { value: "WEST_INDIA", label: "West India" },
  { value: "GLOBAL", label: "Global / Cross-Border" },
];

const FUNDING_OPTIONS: { value: FundingSource; label: string }[] = [
  { value: "OWN_CAPITAL", label: "Own / Internal Capital" },
  { value: "FUND_CAPITAL", label: "Fund Capital" },
  { value: "BANK_DEBT", label: "Bank Debt" },
  { value: "INSTITUTIONAL_DEBT", label: "Institutional Debt" },
  { value: "CO_INVESTMENT", label: "Co-Investment" },
  { value: "COMBINATION", label: "Combination" },
];

const HORIZON_OPTIONS: { value: InvestmentHorizon; label: string }[] = [
  { value: "SHORT_TERM", label: "Short Term (1–3 Years)" },
  { value: "MEDIUM_TERM", label: "Medium Term (3–5 Years)" },
  { value: "LONG_TERM", label: "Long Term (5+ Years)" },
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

function isPartnershipMandate(types: TransactionType[]): boolean {
  return types.includes("JOINT_VENTURE") || types.includes("STRATEGIC_PARTNERSHIP");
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

  // Common Profile Fields
  const [legalName, setLegalName] = useState("");
  const [buyerType, setBuyerType] = useState<BuyerType>(
    isPartnershipMode ? "STRATEGIC_PARTNER" : "CORPORATE_BUYER"
  );
  const [ownIndustry, setOwnIndustry] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  // Mandate / Requirement Fields
  const [targetIndustry, setTargetIndustry] = useState("");
  const [transactionType, setTransactionType] = useState<TransactionType>(
    isPartnershipMode ? "JOINT_VENTURE" : "FULL_ACQUISITION"
  );
  const [preferredRegion, setPreferredRegion] = useState<RegionType>("PAN_INDIA");
  const [minInvestment, setMinInvestment] = useState("");
  const [maxInvestment, setMaxInvestment] = useState("");
  const [fundingSource, setFundingSource] = useState<FundingSource>("OWN_CAPITAL");
  const [investmentHorizon, setInvestmentHorizon] = useState<InvestmentHorizon>("MEDIUM_TERM");
  const [partnershipObjective, setPartnershipObjective] = useState("Market Expansion");
  const [description, setDescription] = useState("");

  // Toggles (Buyer / Investor)
  const [profitableOnly, setProfitableOnly] = useState(true);
  const [growthStage, setGrowthStage] = useState(true);
  const [turnaroundOpen, setTurnaroundOpen] = useState(false);
  const [keepManagement, setKeepManagement] = useState(true);

  // Toggles (Partnership / JV)
  const [equitySharingOpen, setEquitySharingOpen] = useState(true);
  const [coManagement, setCoManagement] = useState(true);

  // Confirmation Toggle
  const [confirmedTrue, setConfirmedTrue] = useState(false);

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
          isPartnershipMode
            ? "STRATEGIC_PARTNER"
            : d.profile.buyerType === "STRATEGIC_PARTNER"
            ? "CORPORATE_BUYER"
            : d.profile.buyerType || "CORPORATE_BUYER"
        );
        setOwnIndustry(d.profile.industry || "");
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
        setBuyerType(isPartnershipMode ? "STRATEGIC_PARTNER" : "CORPORATE_BUYER");
        setPhone(user?.phone || "");
        setEmail(user?.email || "");
      }

      const matchingMandate = d.mandates?.find((m) =>
        isPartnershipMode
          ? isPartnershipMandate(m.transactionTypes || [])
          : !isPartnershipMandate(m.transactionTypes || [])
      );

      if (matchingMandate) {
        if (matchingMandate.targetIndustries && matchingMandate.targetIndustries.length > 0) {
          setTargetIndustry(matchingMandate.targetIndustries[0].industry || "");
        }
        if (matchingMandate.transactionTypes && matchingMandate.transactionTypes.length > 0) {
          setTransactionType(matchingMandate.transactionTypes[0]);
        }
        if (matchingMandate.targetGeographies && matchingMandate.targetGeographies.length > 0) {
          setPreferredRegion(matchingMandate.targetGeographies[0].region || "PAN_INDIA");
        }
        setMinInvestment(
          matchingMandate.minInvestment !== undefined && matchingMandate.minInvestment !== null
            ? String(matchingMandate.minInvestment)
            : ""
        );
        setMaxInvestment(
          matchingMandate.maxInvestment !== undefined && matchingMandate.maxInvestment !== null
            ? String(matchingMandate.maxInvestment)
            : ""
        );
        setFundingSource(matchingMandate.fundingSource || "OWN_CAPITAL");
        setInvestmentHorizon(matchingMandate.investmentHorizon || "MEDIUM_TERM");
        setProfitableOnly(Boolean(matchingMandate.profitableBusinessesOnly));
        setGrowthStage(Boolean(matchingMandate.growthStage));
        setTurnaroundOpen(Boolean(matchingMandate.turnaroundOpportunities));
        setKeepManagement(matchingMandate.existingManagementRetention !== "EXIT");
        if (matchingMandate.strategicObjectives?.length > 0) {
          setPartnershipObjective(matchingMandate.strategicObjectives[0]);
        }
        if (matchingMandate.description) {
          setDescription(matchingMandate.description);
        }
        setEquitySharingOpen(matchingMandate.controlPreference !== "NO_CONTROL_FINANCIAL");
        setCoManagement(matchingMandate.controlPreference === "JOINT_CONTROL");
      } else {
        setTargetIndustry("");
        setTransactionType(isPartnershipMode ? "JOINT_VENTURE" : "FULL_ACQUISITION");
        setMinInvestment("");
        setMaxInvestment("");
        setPreferredRegion("PAN_INDIA");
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

  const handleClear = () => {
    if (isLocked) return;
    setLegalName("");
    setBuyerType(isPartnershipMode ? "STRATEGIC_PARTNER" : "CORPORATE_BUYER");
    setOwnIndustry("");
    setCity("");
    setState("");
    setTargetIndustry("");
    setTransactionType(isPartnershipMode ? "JOINT_VENTURE" : "FULL_ACQUISITION");
    setPreferredRegion("PAN_INDIA");
    setMinInvestment("");
    setMaxInvestment("");
    setFundingSource("OWN_CAPITAL");
    setInvestmentHorizon("MEDIUM_TERM");
    setPartnershipObjective("Market Expansion");
    setDescription("");
    setProfitableOnly(true);
    setGrowthStage(true);
    setTurnaroundOpen(false);
    setKeepManagement(true);
    setEquitySharingOpen(true);
    setCoManagement(true);
    setConfirmedTrue(false);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const saveAllSections = async () => {
    const contactName =
      dossier?.profile?.contactName ||
      `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
      legalName.trim();

    // 1. Save Buyer / Partner Profile
    const profileRes = await fetch("/api/v1/buyer/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        buyerType: isPartnershipMode ? "STRATEGIC_PARTNER" : buyerType,
        legalName: legalName.trim(),
        tradeName: dossier?.profile?.tradeName || null,
        entityType: dossier?.profile?.entityType || inferEntityType(buyerType),
        registrationNumber: dossier?.profile?.registrationNumber || null,
        country: dossier?.profile?.country || "India",
        state: state.trim(),
        city: city.trim(),
        website: dossier?.profile?.website || null,
        yearEstablished: dossier?.profile?.yearEstablished || null,
        industry: ownIndustry.trim() || targetIndustry.trim() || dossier?.profile?.industry || null,
        description: description.trim() || null,
        fundSize: dossier?.profile?.fundSize ?? null,
        aum: dossier?.profile?.aum ?? null,
        currentVintage: dossier?.profile?.currentVintage ?? null,
        typicalTicketSize: dossier?.profile?.typicalTicketSize ?? null,
        contactName,
        designation:
          dossier?.profile?.designation ||
          (isPartnershipMode ? "Partnership Lead" : "Investor / Buyer"),
        email: email.trim(),
        phone: phone.trim(),
        preferredCommMethod: dossier?.profile?.preferredCommMethod || "IN_APP",
      }),
    });
    const profileJson = await profileRes.json();
    if (!profileJson.success) {
      throw new Error(profileJson.error?.message || "Please check your profile details.");
    }

    // 2. Create or update the mode-specific Mandate (keeps Buyer & Partnership separate on one account)
    const minVal = Math.max(0, Number(minInvestment) || 0);
    const rawMax = Number(maxInvestment) || 0;
    const maxVal = rawMax >= minVal ? rawMax : minVal;

    const existingMandate = dossier?.mandates?.find((m) =>
      isPartnershipMode
        ? isPartnershipMandate(m.transactionTypes || [])
        : !isPartnershipMandate(m.transactionTypes || [])
    );

    const controlPref: ControlPreference = isPartnershipMode
      ? coManagement
        ? "JOINT_CONTROL"
        : equitySharingOpen
        ? "MINORITY"
        : "NO_CONTROL_FINANCIAL"
      : transactionType === "FULL_ACQUISITION"
      ? "FULL_CONTROL"
      : transactionType === "MINORITY_STAKE" || transactionType === "STRATEGIC_INVESTMENT"
      ? "MINORITY"
      : "MAJORITY_CONTROL";

    const mandatePayload = {
      name:
        existingMandate?.name ||
        `${legalName.trim()} — ${isPartnershipMode ? "Partnership / JV" : "Acquisition Mandate"}`,
      description: description.trim() || existingMandate?.description || undefined,
      minInvestment: minVal,
      maxInvestment: maxVal,
      revenueMin: existingMandate?.revenueMin ?? 0,
      employeeMin: existingMandate?.employeeMin ?? 0,
      businessAgeMin: existingMandate?.businessAgeMin ?? 0,
      transactionTypes: [transactionType],
      controlPreference: controlPref,
      strategicObjectives: isPartnershipMode
        ? [partnershipObjective]
        : existingMandate?.strategicObjectives?.length
        ? existingMandate.strategicObjectives
        : ["Business Expansion"],
      profitableBusinessesOnly: isPartnershipMode ? true : profitableOnly,
      growthStage: isPartnershipMode ? true : growthStage,
      turnaroundOpportunities: isPartnershipMode ? false : turnaroundOpen,
      existingManagementRetention: isPartnershipMode
        ? "CO_MANAGE"
        : keepManagement
        ? "RETAIN"
        : "TRANSITION",
      investmentHorizon,
      fundingSource,
      targetIndustries: [
        {
          industry: targetIndustry.trim() || "All Industries",
          subSectors: [],
        },
      ],
      targetGeographies: [
        {
          region: preferredRegion,
          countries: ["India"],
          states: preferredRegion === "SPECIFIC_STATES" && state.trim() ? [state.trim()] : [],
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

  const validateForm = (requireConfirm: boolean): string | null => {
    if (legalName.trim().length < 2) return "Please enter your Name or Organization Name.";
    if (targetIndustry.trim().length < 2) return "Please enter your Target Industry / Sector.";
    if (city.trim().length < 2) return "Please enter your City.";
    if (state.trim().length < 2) return "Please enter your State.";
    if (phone.trim().length < 7) return "Please enter a valid Contact Mobile.";
    if (!email.trim()) return "Please enter a valid Contact Email.";
    if (requireConfirm && !confirmedTrue) {
      return "Please confirm that the above details are true.";
    }
    return null;
  };

  const handleSaveDraft = async () => {
    const err = validateForm(false);
    if (err) {
      setErrorMessage(err);
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await saveAllSections();
      setSuccessMessage("Changes saved successfully.");
      await loadDossier();
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateForm(true);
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
        isPartnershipMode
          ? "Your Partnership / JV Profile has been submitted for verification."
          : "Your Buyer / Investor Profile has been submitted for verification."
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
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1557A6] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>

          <span
            className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
              status === "VERIFIED"
                ? "bg-emerald-100 text-emerald-800"
                : status === "SUBMITTED" || status === "UNDER_REVIEW"
                ? "bg-blue-100 text-blue-800"
                : status === "CHANGES_REQUESTED"
                ? "bg-amber-100 text-amber-800"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {status.replace(/_/g, " ")}
          </span>
        </div>

        <OnboardingTypeSwitcher activeMode={isPartnershipMode ? "partnership" : "buyer"} />

        {isLocked && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3 text-sm text-blue-900">
            <Lock className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Your profile is currently <strong>{status.replace(/_/g, " ")}</strong> and locked for review.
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

        {/* Buyer / Investor OR Partnership / JV Personal Form */}
        <form
          onSubmit={handleSubmitForm}
          className="bg-white rounded-xl shadow-xs border border-[#D9E2EC] p-6 sm:p-8 space-y-6"
        >
          {/* Centered Title with Horizontal Lines */}
          <div className="flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <h1 className="text-lg sm:text-xl font-extrabold tracking-wide text-[#0B1F3A] uppercase">
              {isPartnershipMode ? "Partnership / JV Profile" : "Buyer / Investor Profile"}
            </h1>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            {isPartnershipMode ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Partnership Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    disabled={isLocked}
                    value={transactionType}
                    onChange={(e) => setTransactionType(e.target.value as TransactionType)}
                    className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                  >
                    {PARTNERSHIP_DEAL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Your Name / Company Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    placeholder="Enter company or your name"
                    className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Your Current Industry
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={ownIndustry}
                    onChange={(e) => setOwnIndustry(e.target.value)}
                    placeholder="e.g. FMCG, Manufacturing, Tech"
                    className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Target Partner Industry <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={targetIndustry}
                    onChange={(e) => setTargetIndustry(e.target.value)}
                    placeholder="e.g. Logistics, Distribution, Retail"
                    className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Partnership Objective <span className="text-red-500">*</span>
                  </label>
                  <select
                    disabled={isLocked}
                    value={partnershipObjective}
                    onChange={(e) => setPartnershipObjective(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                  >
                    {PARTNERSHIP_OBJECTIVES.map((obj) => (
                      <option key={obj} value={obj}>
                        {obj}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Preferred Geography
                  </label>
                  <select
                    disabled={isLocked}
                    value={preferredRegion}
                    onChange={(e) => setPreferredRegion(e.target.value as RegionType)}
                    className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                  >
                    {REGION_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Buyer / Investor Type <span className="text-red-500">*</span>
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
                    Organization / Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isLocked}
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    placeholder="Enter name or organization"
                    className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Preferred Deal Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    disabled={isLocked}
                    value={transactionType}
                    onChange={(e) => setTransactionType(e.target.value as TransactionType)}
                    className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                  >
                    {BUYER_DEAL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Target Industry / Sector <span className="text-red-500">*</span>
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
                    Preferred Region
                  </label>
                  <select
                    disabled={isLocked}
                    value={preferredRegion}
                    onChange={(e) => setPreferredRegion(e.target.value as RegionType)}
                    className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                  >
                    {REGION_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Funding Source
                  </label>
                  <select
                    disabled={isLocked}
                    value={fundingSource}
                    onChange={(e) => setFundingSource(e.target.value as FundingSource)}
                    className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                  >
                    {FUNDING_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                City <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Enter city"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                State <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Enter state"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isPartnershipMode ? "Planned Capital Min (₹)" : "Min Budget (₹)"}
              </label>
              <input
                type="number"
                min={0}
                disabled={isLocked}
                value={minInvestment}
                onChange={(e) => setMinInvestment(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isPartnershipMode ? "Planned Capital Max (₹)" : "Max Budget (₹)"}
              </label>
              <input
                type="number"
                min={0}
                disabled={isLocked}
                value={maxInvestment}
                onChange={(e) => setMaxInvestment(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            {!isPartnershipMode && (
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Investment Horizon
                </label>
                <select
                  disabled={isLocked}
                  value={investmentHorizon}
                  onChange={(e) => setInvestmentHorizon(e.target.value as InvestmentHorizon)}
                  className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                >
                  {HORIZON_OPTIONS.map((h) => (
                    <option key={h.value} value={h.value}>
                      {h.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Contact Mobile <span className="text-red-500">*</span>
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
                Contact Email <span className="text-red-500">*</span>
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

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isPartnershipMode
                  ? "Partnership Proposal / Synergy Notes"
                  : "Requirement Details / Notes"}
              </label>
              <textarea
                rows={2}
                disabled={isLocked}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isPartnershipMode
                    ? "Describe what kind of partner or joint venture synergy you are looking for."
                    : "Any specific business size, profitability, or location preference."
                }
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>
          </div>

          {/* Mode-Specific Toggles */}
          {isPartnershipMode ? (
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <ToggleSwitch
                label="Open to Equity Sharing"
                checked={equitySharingOpen}
                onChange={setEquitySharingOpen}
                disabled={isLocked}
              />
              <ToggleSwitch
                label="Joint Management / Co-Control"
                checked={coManagement}
                onChange={setCoManagement}
                disabled={isLocked}
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
              <ToggleSwitch
                label="Profitable Only"
                checked={profitableOnly}
                onChange={setProfitableOnly}
                disabled={isLocked}
              />
              <ToggleSwitch
                label="Growth Stage"
                checked={growthStage}
                onChange={setGrowthStage}
                disabled={isLocked}
              />
              <ToggleSwitch
                label="Turnaround Deals"
                checked={turnaroundOpen}
                onChange={setTurnaroundOpen}
                disabled={isLocked}
              />
              <ToggleSwitch
                label="Retain Management"
                checked={keepManagement}
                onChange={setKeepManagement}
                disabled={isLocked}
              />
            </div>
          )}

          {/* Declaration Toggle */}
          <div className="pt-3 border-t border-slate-100">
            <ToggleSwitch
              label="I confirm that the above details are true"
              required
              checked={confirmedTrue}
              onChange={setConfirmedTrue}
              disabled={isLocked}
            />
          </div>

          {!isLocked && (
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#1557A6] hover:bg-[#104789] rounded-full shadow-xs transition-colors disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>Submit for Verification</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#1557A6] bg-[#EEF5FB] hover:bg-[#DCEBF8] rounded-full transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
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
