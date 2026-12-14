"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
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
import { OnboardingDossier, BusinessType } from "@/types/seller";
import { OnboardingTypeSwitcher } from "@/components/onboarding/OnboardingTypeSwitcher";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";

const INTENT_OPTIONS = [
  { value: "FULL_SALE", label: "100% Buyout / Full Sale" },
  { value: "PARTIAL_STAKE_SALE", label: "Equity Dilution / Partial Stake" },
  { value: "INVESTMENT", label: "Growth Investment" },
  { value: "ASSET_SALE", label: "Asset Sale" },
];

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: "PRIVATE_LIMITED", label: "Private Limited" },
  { value: "PARTNERSHIP_FIRM", label: "Partnership Firm" },
  { value: "LLP", label: "LLP" },
  { value: "SOLE_PROPRIETORSHIP", label: "Sole Proprietorship" },
  { value: "PUBLIC_LIMITED", label: "Public Limited" },
  { value: "OTHER", label: "Other" },
];

const REGULATORY_OPTIONS = [
  "None",
  "ROC / MCA",
  "DPIIT Startup India",
  "FSSAI",
  "RBI",
  "SEBI",
  "ISO Certified",
  "Other",
];

const ASSET_TYPE_OPTIONS = [
  "Land & Building",
  "Plant & Machinery",
  "Industrial Shed / Warehouse",
  "Complete Running Unit",
  "Commercial Property",
  "Brand / Intellectual Property",
  "Other",
];

export default function SellerOnboardingPage() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [dossier, setDossier] = useState<OnboardingDossier | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Core Promoter & Business Fields
  const [selectedIntent, setSelectedIntent] = useState("");
  const [legalName, setLegalName] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType>("PRIVATE_LIMITED");
  const [industry, setIndustry] = useState("");
  const [cin, setCin] = useState("");
  const [yearEstablished, setYearEstablished] = useState("");
  const [registeredCity, setRegisteredCity] = useState("");
  const [registeredState, setRegisteredState] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [regulatoryRegistration, setRegulatoryRegistration] = useState("");
  const [netWorth, setNetWorth] = useState("");
  const [turnover, setTurnover] = useState("");
  const [employeeCount, setEmployeeCount] = useState("");
  const [expectedPrice, setExpectedPrice] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");

  // Registration Toggles
  const [gstRegistered, setGstRegistered] = useState(false);
  const [msmeRegistered, setMsmeRegistered] = useState(false);
  const [epfRegistered, setEpfRegistered] = useState(false);
  const [esicRegistered, setEsicRegistered] = useState(false);

  // Asset Details
  const [assetType, setAssetType] = useState("");
  const [assetPurchaseYear, setAssetPurchaseYear] = useState("");
  const [assetExpectedPrice, setAssetExpectedPrice] = useState("");
  const [assetLocation, setAssetLocation] = useState("");
  const [assetState, setAssetState] = useState("");
  const [assetDistrict, setAssetDistrict] = useState("");

  // Confirmation
  const [confirmedTrue, setConfirmedTrue] = useState(false);

  const loadDossier = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/v1/seller/onboarding");
      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error?.message || "Failed to load promoter profile");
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

      let regFromBiz = "";
      if (d.business) {
        setLegalName(d.business.legalName || "");
        setBusinessType(d.business.businessType || "PRIVATE_LIMITED");
        setIndustry(d.business.industry || "");
        setCin(d.business.cin || "");
        setYearEstablished(d.business.yearEstablished ? String(d.business.yearEstablished) : "");
        setRegisteredCity(d.business.registeredCity || "");
        setRegisteredState(d.business.registeredState || "");
        setBusinessDescription(d.business.businessDescription || "");
        setEmployeeCount(
          d.business.employeeCount !== undefined && d.business.employeeCount !== null
            ? String(d.business.employeeCount)
            : ""
        );
        setMsmeRegistered(d.business.msmeStatus !== "NONE");

        const regs = d.business.otherRegistrations || [];
        setGstRegistered(regs.includes("GST_REGISTERED"));
        setEpfRegistered(regs.includes("EPF_REGISTERED"));
        setEsicRegistered(regs.includes("ESIC_REGISTERED"));
        const regEntry = regs.find((r) => r.startsWith("REGULATORY:"));
        if (regEntry) {
          regFromBiz = regEntry.replace("REGULATORY:", "");
          setRegulatoryRegistration(regFromBiz);
        }
      }

      if (d.financials && d.financials.length > 0) {
        setTurnover(d.financials[0].revenue ? String(d.financials[0].revenue) : "");
        setNetWorth(d.financials[0].netWorth ? String(d.financials[0].netWorth) : "");
      }

      if (d.transactionPreferences) {
        if (d.transactionPreferences.intents?.length > 0) {
          setSelectedIntent(d.transactionPreferences.intents[0]);
        }
        if (d.transactionPreferences.expectedValuation) {
          setExpectedPrice(String(d.transactionPreferences.expectedValuation));
        }
      }

      const draft = (d.draftPayload || {}) as Record<string, any>;
      if (draft.regulatoryRegistration && !regFromBiz) {
        setRegulatoryRegistration(draft.regulatoryRegistration);
      }
      if (typeof draft.gstRegistered === "boolean") setGstRegistered(draft.gstRegistered);
      if (typeof draft.msmeRegistered === "boolean") setMsmeRegistered(draft.msmeRegistered);
      if (typeof draft.epfRegistered === "boolean") setEpfRegistered(draft.epfRegistered);
      if (typeof draft.esicRegistered === "boolean") setEsicRegistered(draft.esicRegistered);
      if (draft.assetType) setAssetType(draft.assetType);
      if (draft.assetPurchaseYear) setAssetPurchaseYear(String(draft.assetPurchaseYear));
      if (draft.assetExpectedPrice) setAssetExpectedPrice(String(draft.assetExpectedPrice));
      if (draft.assetLocation) setAssetLocation(draft.assetLocation);
      if (draft.assetState) setAssetState(draft.assetState);
      if (draft.assetDistrict) setAssetDistrict(draft.assetDistrict);
      if (typeof draft.confirmedTrue === "boolean") setConfirmedTrue(draft.confirmedTrue);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to load promoter profile");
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

  const handleClear = () => {
    if (isLocked) return;
    setSelectedIntent("");
    setLegalName("");
    setBusinessType("PRIVATE_LIMITED");
    setIndustry("");
    setCin("");
    setYearEstablished("");
    setRegisteredCity("");
    setRegisteredState("");
    setBusinessDescription("");
    setRegulatoryRegistration("");
    setNetWorth("");
    setTurnover("");
    setEmployeeCount("");
    setExpectedPrice("");
    setGstRegistered(false);
    setMsmeRegistered(false);
    setEpfRegistered(false);
    setEsicRegistered(false);
    setAssetType("");
    setAssetPurchaseYear("");
    setAssetExpectedPrice("");
    setAssetLocation("");
    setAssetState("");
    setAssetDistrict("");
    setConfirmedTrue(false);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const saveAllSections = async () => {
    const intentToSave = selectedIntent || "FULL_SALE";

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

    // 2. Build registration tags
    const otherRegs: string[] = [];
    if (gstRegistered) otherRegs.push("GST_REGISTERED");
    if (epfRegistered) otherRegs.push("EPF_REGISTERED");
    if (esicRegistered) otherRegs.push("ESIC_REGISTERED");
    if (regulatoryRegistration && regulatoryRegistration !== "None") {
      otherRegs.push(`REGULATORY:${regulatoryRegistration}`);
    }

    const parsedYear = Number(yearEstablished);
    const currentYear = new Date().getFullYear();
    const safeYear =
      parsedYear >= 1800 && parsedYear <= currentYear
        ? Math.floor(parsedYear)
        : dossier?.business?.yearEstablished || 2020;

    // 3. Save Business Profile
    const bizRes = await fetch("/api/v1/seller/business", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        legalName: legalName.trim(),
        tradeName: dossier?.business?.tradeName || "",
        businessType,
        cin: cin.trim().toUpperCase(),
        gstin: dossier?.business?.gstin || "",
        pan: dossier?.business?.pan || "",
        industry: industry.trim(),
        subSector: dossier?.business?.subSector || "",
        yearEstablished: safeYear,
        registeredState: registeredState.trim(),
        registeredCity: registeredCity.trim(),
        operatingLocations: dossier?.business?.operatingLocations || [],
        employeeCount: Math.max(0, Math.floor(Number(employeeCount) || 0)),
        businessDescription: businessDescription.trim(),
        website: dossier?.business?.website || "",
        msmeStatus: msmeRegistered
          ? dossier?.business?.msmeStatus && dossier.business.msmeStatus !== "NONE"
            ? dossier.business.msmeStatus
            : "MICRO"
          : "NONE",
        otherRegistrations: otherRegs,
      }),
    });
    const bizJson = await bizRes.json();
    if (!bizJson.success) {
      throw new Error(bizJson.error?.message || "Please check your business details.");
    }

    // 4. Save Turnover & Net Worth
    const revNum = Math.max(0, Number(turnover) || 0);
    const nwNum = Number(netWorth) || 0;
    const financialsPayload =
      dossier?.financials && dossier.financials.length > 0
        ? dossier.financials.map((f, idx) => ({
            financialYear: f.financialYear,
            revenue: idx === 0 ? revNum : Number(f.revenue) || 0,
            ebitda: Number(f.ebitda) || 0,
            pat: Number(f.pat) || 0,
            netWorth: idx === 0 ? nwNum : Number(f.netWorth) || 0,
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
              netWorth: nwNum,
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
      throw new Error(finJson.error?.message || "Unable to save financial figures.");
    }

    // 5. Ensure Ownership record exists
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
        throw new Error(ownJson.error?.message || "Unable to save promoter ownership details.");
      }
    }

    // 6. Save Transaction Intent & Expected Price
    const priceNum = Math.max(0, Number(expectedPrice) || 0);
    const intentRes = await fetch("/api/v1/seller/transaction-preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        intents: [intentToSave],
        stakeOfferedPercentage:
          intentToSave === "FULL_SALE"
            ? 100
            : dossier?.transactionPreferences?.stakeOfferedPercentage ?? 50,
        expectedValuation: priceNum,
        expectedTransactionValue: priceNum,
        minAcceptableTerms: dossier?.transactionPreferences?.minAcceptableTerms || "",
        preferredTimeline: dossier?.transactionPreferences?.preferredTimeline || "3-6 Months",
        preferredBuyerType: dossier?.transactionPreferences?.preferredBuyerType || [],
        strategicObjectives: dossier?.transactionPreferences?.strategicObjectives || "",
        reasonForTransaction: dossier?.transactionPreferences?.reasonForTransaction || "",
      }),
    });
    const intentJson = await intentRes.json();
    if (!intentJson.success) {
      throw new Error(intentJson.error?.message || "Unable to save transaction intent.");
    }

    // 7. Save extra fields (Asset details, toggles, confirmation) to draftPayload
    await fetch("/api/v1/seller/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lastActiveSection: "intent",
        draftPayload: {
          regulatoryRegistration,
          gstRegistered,
          msmeRegistered,
          epfRegistered,
          esicRegistered,
          assetType,
          assetPurchaseYear,
          assetExpectedPrice,
          assetLocation,
          assetState,
          assetDistrict,
          confirmedTrue,
        },
      }),
    });
  };

  const validateClientForm = (requireConfirm: boolean): string | null => {
    if (!selectedIntent) return "Please select an Intent.";
    if (legalName.trim().length < 2) return "Please enter your Company / Business Name.";
    if (industry.trim().length < 2) return "Please enter your Industry / Sector.";
    if (registeredCity.trim().length < 2) return "Please enter your City.";
    if (registeredState.trim().length < 2) return "Please enter your State.";
    if (!mobile.trim()) return "Please enter your Contact Mobile.";
    if (!email.trim()) return "Please enter your Contact Email.";
    if (businessDescription.trim().length < 20) {
      return "Please describe your Business Objective (at least 20 characters).";
    }
    if (requireConfirm && !confirmedTrue) {
      return "Please confirm that the above details are true.";
    }
    return null;
  };

  const handleSaveDraft = async () => {
    const err = validateClientForm(false);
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
    const err = validateClientForm(true);
    if (err) {
      setErrorMessage(err);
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

      setSuccessMessage("Your Promoter Profile has been submitted for verification.");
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

        <OnboardingTypeSwitcher activeMode="seller" />

        {isLocked && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3 text-sm text-blue-900">
            <Lock className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Your promoter profile is currently{" "}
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

        {/* Promoter Profile Form */}
        <form
          onSubmit={handleSubmitForm}
          className="bg-white rounded-xl shadow-xs border border-[#D9E2EC] p-6 sm:p-8 space-y-6"
        >
          {/* Centered Title with Horizontal Lines */}
          <div className="flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <h1 className="text-lg sm:text-xl font-extrabold tracking-wide text-[#0B1F3A] uppercase">
              Promoter Profile
            </h1>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Intent <span className="text-red-500">*</span>
              </label>
              <select
                required
                disabled={isLocked}
                value={selectedIntent}
                onChange={(e) => setSelectedIntent(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              >
                <option value="">-Select-</option>
                {INTENT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Company Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="Enter company name"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Business Type <span className="text-red-500">*</span>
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
                Industry / Sector <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Manufacturing, IT, Retail"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                CIN Number
              </label>
              <input
                type="text"
                disabled={isLocked}
                value={cin}
                onChange={(e) => setCin(e.target.value)}
                placeholder="Enter CIN number (optional)"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50 uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Year of Incorporation
              </label>
              <input
                type="number"
                min={1800}
                max={new Date().getFullYear()}
                disabled={isLocked}
                value={yearEstablished}
                onChange={(e) => setYearEstablished(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                City <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={isLocked}
                value={registeredCity}
                onChange={(e) => setRegisteredCity(e.target.value)}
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
                value={registeredState}
                onChange={(e) => setRegisteredState(e.target.value)}
                placeholder="Enter state"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Regulatory Registration
              </label>
              <select
                disabled={isLocked}
                value={regulatoryRegistration}
                onChange={(e) => setRegulatoryRegistration(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              >
                <option value="">-Select-</option>
                {REGULATORY_OPTIONS.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Business Objective <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                minLength={20}
                disabled={isLocked}
                value={businessDescription}
                onChange={(e) => setBusinessDescription(e.target.value)}
                placeholder="Describe business objective (min 20 chars)"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Net Worth (₹)
              </label>
              <input
                type="number"
                disabled={isLocked}
                value={netWorth}
                onChange={(e) => setNetWorth(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Turnover (₹)
              </label>
              <input
                type="number"
                min={0}
                disabled={isLocked}
                value={turnover}
                onChange={(e) => setTurnover(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Employee Count
              </label>
              <input
                type="number"
                min={0}
                disabled={isLocked}
                value={employeeCount}
                onChange={(e) => setEmployeeCount(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Expected Price (₹)
              </label>
              <input
                type="number"
                min={0}
                disabled={isLocked}
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Contact Mobile <span className="text-red-500">*</span>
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
          </div>

          {/* Registration Toggles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
            <ToggleSwitch
              label="GST Registered"
              checked={gstRegistered}
              onChange={setGstRegistered}
              disabled={isLocked}
            />
            <ToggleSwitch
              label="MSME Registered"
              checked={msmeRegistered}
              onChange={setMsmeRegistered}
              disabled={isLocked}
            />
            <ToggleSwitch
              label="EPF Registered"
              checked={epfRegistered}
              onChange={setEpfRegistered}
              disabled={isLocked}
            />
            <ToggleSwitch
              label="ESIC Registered"
              checked={esicRegistered}
              onChange={setEsicRegistered}
              disabled={isLocked}
            />
          </div>

          {/* Asset Details (Optional / For Asset Sale) */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Asset Details (If Applicable)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Asset Type
                </label>
                <select
                  disabled={isLocked}
                  value={assetType}
                  onChange={(e) => setAssetType(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                >
                  <option value="">-Select-</option>
                  {ASSET_TYPE_OPTIONS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Asset Purchase Year
                </label>
                <input
                  type="number"
                  min={1900}
                  max={new Date().getFullYear()}
                  disabled={isLocked}
                  value={assetPurchaseYear}
                  onChange={(e) => setAssetPurchaseYear(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Asset Expected Price (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={isLocked}
                  value={assetExpectedPrice}
                  onChange={(e) => setAssetExpectedPrice(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Asset Location
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={assetLocation}
                  onChange={(e) => setAssetLocation(e.target.value)}
                  placeholder="Location"
                  className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Asset State
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={assetState}
                  onChange={(e) => setAssetState(e.target.value)}
                  placeholder="State"
                  className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Asset District
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={assetDistrict}
                  onChange={(e) => setAssetDistrict(e.target.value)}
                  placeholder="District"
                  className="w-full px-3.5 py-2 text-sm border border-[#D9E2EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1557A6]/20 focus:border-[#1557A6] disabled:bg-slate-50"
                />
              </div>
            </div>
          </div>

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
