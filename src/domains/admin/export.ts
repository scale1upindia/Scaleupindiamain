import { query } from "@/lib/db";
import { buildXlsxWorkbook, XlsxSheet } from "@/lib/export/xlsx";

function parseJsonField<T>(val: any, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

function formatDate(val: any): string {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 19).replace("T", " ");
}

/**
 * Queries all Sellers, Buyers/Investors, Partnerships/JV, and Users from the DB
 * and returns a multi-sheet .xlsx Buffer.
 */
export async function generatePlatformExcelExport(): Promise<{
  buffer: Buffer;
  counts: {
    sellers: number;
    buyers: number;
    partnerships: number;
    users: number;
  };
}> {
  // 1. Sellers / Promoters
  const sellersRes = await query<any>(
    `SELECT sp.id, sp.onboarding_status, sp.mobile, sp.email, sp.submitted_at, sp.created_at,
            u.first_name, u.last_name,
            bp.legal_name, bp.business_type, bp.industry, bp.cin, bp.year_established,
            bp.registered_city, bp.registered_state, bp.employee_count, bp.business_description,
            bp.msme_status, bp.other_registrations,
            stp.intents, stp.expected_valuation,
            op.draft_payload,
            (
              SELECT json_build_object('revenue', bfp.revenue, 'netWorth', bfp.net_worth, 'year', bfp.financial_year)
              FROM business_financial_profiles bfp
              WHERE bfp.seller_profile_id = sp.id
              ORDER BY bfp.financial_year DESC
              LIMIT 1
            ) AS latest_fin
     FROM seller_profiles sp
     JOIN users u ON sp.user_id = u.id
     LEFT JOIN business_profiles bp ON bp.seller_profile_id = sp.id
     LEFT JOIN seller_transaction_preferences stp ON stp.seller_profile_id = sp.id
     LEFT JOIN onboarding_progress op ON op.seller_profile_id = sp.id
     WHERE sp.deleted_at IS NULL
     ORDER BY sp.updated_at DESC`
  );

  const sellerRows = sellersRes.rows.map((r) => {
    const otherRegs = parseJsonField<string[]>(r.other_registrations, []);
    const intents = parseJsonField<string[]>(r.intents, []);
    const draft = parseJsonField<Record<string, any>>(r.draft_payload, {});
    const fin = parseJsonField<{ revenue?: number; netWorth?: number } | null>(r.latest_fin, null);
    const regEntry = otherRegs.find((x) => x.startsWith("REGULATORY:"));

    return [
      `${r.first_name || ""} ${r.last_name || ""}`.trim(),
      r.email || "",
      r.mobile || "",
      r.onboarding_status || "",
      intents.join(", "),
      r.legal_name || "",
      r.business_type || "",
      r.industry || "",
      r.cin || "",
      r.year_established ?? "",
      r.registered_city || "",
      r.registered_state || "",
      draft.regulatoryRegistration || (regEntry ? regEntry.replace("REGULATORY:", "") : ""),
      r.business_description || "",
      fin?.netWorth !== undefined && fin?.netWorth !== null ? Number(fin.netWorth) : "",
      fin?.revenue !== undefined && fin?.revenue !== null ? Number(fin.revenue) : "",
      r.employee_count ?? "",
      r.expected_valuation !== undefined && r.expected_valuation !== null
        ? Number(r.expected_valuation)
        : "",
      otherRegs.includes("GST_REGISTERED") || Boolean(draft.gstRegistered),
      (r.msme_status && r.msme_status !== "NONE") || Boolean(draft.msmeRegistered),
      otherRegs.includes("EPF_REGISTERED") || Boolean(draft.epfRegistered),
      otherRegs.includes("ESIC_REGISTERED") || Boolean(draft.esicRegistered),
      draft.assetType || "",
      draft.assetPurchaseYear || "",
      draft.assetExpectedPrice !== undefined && draft.assetExpectedPrice !== ""
        ? Number(draft.assetExpectedPrice) || 0
        : "",
      draft.assetLocation || "",
      draft.assetState || "",
      draft.assetDistrict || "",
      formatDate(r.submitted_at),
      formatDate(r.created_at),
    ];
  });

  // 2 & 3. Buyers / Investors & Partnerships / JV
  const buyersRes = await query<any>(
    `SELECT bp.id, bp.buyer_type, bp.legal_name, bp.industry AS own_industry,
            bp.city, bp.state, bp.email, bp.phone, bp.onboarding_status,
            bp.description AS profile_desc, bp.submitted_at, bp.created_at,
            u.first_name, u.last_name,
            am.id AS mandate_id, am.name AS mandate_name, am.description AS mandate_desc,
            am.min_investment, am.max_investment, am.transaction_types,
            am.control_preference, am.strategic_objectives, am.funding_source,
            am.investment_horizon, am.profitable_businesses_only, am.growth_stage,
            am.turnaround_opportunities, am.existing_management_retention,
            (
              SELECT string_agg(mti.industry, ', ')
              FROM mandate_target_industries mti
              WHERE mti.mandate_id = am.id
            ) AS target_industries,
            (
              SELECT string_agg(mtg.region, ', ')
              FROM mandate_target_geographies mtg
              WHERE mtg.mandate_id = am.id
            ) AS target_regions
     FROM buyer_profiles bp
     JOIN users u ON bp.user_id = u.id
     LEFT JOIN acquisition_mandates am ON am.buyer_profile_id = bp.id AND am.deleted_at IS NULL
     WHERE bp.deleted_at IS NULL
     ORDER BY bp.updated_at DESC`
  );

  const buyerRows: XlsxSheet["rows"] = [];
  const partnershipRows: XlsxSheet["rows"] = [];

  for (const r of buyersRes.rows) {
    const txTypes = parseJsonField<string[]>(r.transaction_types, []);
    const objectives = parseJsonField<string[]>(r.strategic_objectives, []);
    const isPartnership =
      txTypes.includes("JOINT_VENTURE") ||
      txTypes.includes("STRATEGIC_PARTNERSHIP") ||
      (r.buyer_type === "STRATEGIC_PARTNER" && txTypes.length === 0);

    const accountName = `${r.first_name || ""} ${r.last_name || ""}`.trim();
    const cleanOrg =
      r.legal_name && r.legal_name !== "Pending Organization Details" ? r.legal_name : "";

    if (isPartnership) {
      partnershipRows.push([
        accountName,
        r.email || "",
        r.phone || "",
        r.onboarding_status || "",
        cleanOrg,
        txTypes.join(", "),
        r.own_industry || "",
        r.target_industries || "",
        objectives.join(", "),
        r.target_regions || "",
        r.city === "Not Specified" ? "" : r.city || "",
        r.state === "Not Specified" ? "" : r.state || "",
        r.min_investment !== null && r.min_investment !== undefined ? Number(r.min_investment) : "",
        r.max_investment !== null && r.max_investment !== undefined ? Number(r.max_investment) : "",
        r.control_preference !== "NO_CONTROL_FINANCIAL",
        r.control_preference === "JOINT_CONTROL",
        r.mandate_desc || r.profile_desc || "",
        formatDate(r.submitted_at),
        formatDate(r.created_at),
      ]);
    } else {
      buyerRows.push([
        accountName,
        r.email || "",
        r.phone || "",
        r.onboarding_status || "",
        cleanOrg,
        r.buyer_type || "",
        txTypes.join(", "),
        r.target_industries || "",
        r.target_regions || "",
        r.funding_source || "",
        r.investment_horizon || "",
        r.city === "Not Specified" ? "" : r.city || "",
        r.state === "Not Specified" ? "" : r.state || "",
        r.min_investment !== null && r.min_investment !== undefined ? Number(r.min_investment) : "",
        r.max_investment !== null && r.max_investment !== undefined ? Number(r.max_investment) : "",
        Boolean(r.profitable_businesses_only),
        Boolean(r.growth_stage),
        Boolean(r.turnaround_opportunities),
        r.existing_management_retention !== "EXIT",
        r.mandate_desc || r.profile_desc || "",
        formatDate(r.submitted_at),
        formatDate(r.created_at),
      ]);
    }
  }

  // 4. Registered Users
  const usersRes = await query<any>(
    `SELECT u.id, u.first_name, u.last_name, u.email, u.phone,
            u.auth_provider, u.is_email_verified, u.created_at,
            COALESCE(string_agg(r.code, ', ' ORDER BY r.code), '') AS roles
     FROM users u
     LEFT JOIN user_roles ur ON ur.user_id = u.id
     LEFT JOIN roles r ON r.id = ur.role_id
     WHERE u.deleted_at IS NULL
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  );

  const userRows = usersRes.rows.map((u) => [
    `${u.first_name || ""} ${u.last_name || ""}`.trim(),
    u.email || "",
    u.phone || "",
    u.auth_provider || "LOCAL",
    Boolean(u.is_email_verified),
    u.roles || "",
    formatDate(u.created_at),
  ]);

  const sheets: XlsxSheet[] = [
    {
      name: "Sellers (Promoters)",
      headers: [
        "Account Name",
        "Email",
        "Mobile",
        "Status",
        "Intent",
        "Company Name",
        "Business Type",
        "Industry",
        "CIN",
        "Year of Incorporation",
        "City",
        "State",
        "Regulatory Registration",
        "Business Objective",
        "Net Worth (INR)",
        "Turnover (INR)",
        "Employee Count",
        "Expected Price (INR)",
        "GST Registered",
        "MSME Registered",
        "EPF Registered",
        "ESIC Registered",
        "Asset Type",
        "Asset Purchase Year",
        "Asset Expected Price (INR)",
        "Asset Location",
        "Asset State",
        "Asset District",
        "Submitted At",
        "Created At",
      ],
      rows: sellerRows,
    },
    {
      name: "Buyers & Investors",
      headers: [
        "Account Name",
        "Email",
        "Mobile",
        "Status",
        "Organization / Name",
        "Buyer Type",
        "Deal Type",
        "Target Industry",
        "Preferred Region",
        "Funding Source",
        "Investment Horizon",
        "City",
        "State",
        "Min Budget (INR)",
        "Max Budget (INR)",
        "Profitable Only",
        "Growth Stage",
        "Turnaround Deals",
        "Retain Management",
        "Notes",
        "Submitted At",
        "Created At",
      ],
      rows: buyerRows,
    },
    {
      name: "Partnerships & JV",
      headers: [
        "Account Name",
        "Email",
        "Mobile",
        "Status",
        "Organization / Name",
        "Partnership Type",
        "Own Industry",
        "Target Partner Industry",
        "Partnership Objective",
        "Preferred Geography",
        "City",
        "State",
        "Planned Capital Min (INR)",
        "Planned Capital Max (INR)",
        "Open to Equity Sharing",
        "Joint Management",
        "Proposal Notes",
        "Submitted At",
        "Created At",
      ],
      rows: partnershipRows,
    },
    {
      name: "Registered Users",
      headers: [
        "Name",
        "Email",
        "Mobile",
        "Auth Provider",
        "Email Verified",
        "Roles",
        "Registered At",
      ],
      rows: userRows,
    },
  ];

  return {
    buffer: buildXlsxWorkbook(sheets),
    counts: {
      sellers: sellerRows.length,
      buyers: buyerRows.length,
      partnerships: partnershipRows.length,
      users: userRows.length,
    },
  };
}
