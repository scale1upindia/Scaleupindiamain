import { describe, it, expect, vi, beforeAll } from "vitest";
import { buildXlsxWorkbook } from "@/lib/export/xlsx";
import { generatePlatformExcelExport } from "@/domains/admin/export";
import { GET as exportGet } from "@/app/api/v1/admin/export/route";
import { NextRequest } from "next/server";
import { resetTestDb } from "@/lib/db";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
  }),
}));

describe("Excel (.xlsx) Export", () => {
  beforeAll(async () => {
    await resetTestDb();
  });

  it("generates a valid multi-sheet .xlsx ZIP buffer", () => {
    const buf = buildXlsxWorkbook([
      {
        name: "Sellers (Promoters)",
        headers: ["Company Name", "Turnover", "GST Registered"],
        rows: [
          ["Sharma & Sons Pvt Ltd", 5000000, true],
          ["Patna Agro Foods", 0, false],
        ],
      },
      {
        name: "Buyers & Investors",
        headers: ["Name", "Min Budget", "Notes"],
        rows: [["Apex Capital", 10000000, "Looking for manufacturing units > ₹5Cr"]],
      },
    ]);

    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
    expect(buf[2]).toBe(0x03);
    expect(buf[3]).toBe(0x04);
    expect(buf.length).toBeGreaterThan(500);
  });

  it("rejects unauthenticated requests to /api/v1/admin/export with 401", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/admin/export");
    const res = await exportGet(req);
    expect(res.status).toBe(401);
  });

  it("generates full platform export workbook from DB tables", async () => {
    const { buffer, counts } = await generatePlatformExcelExport();
    expect(buffer[0]).toBe(0x50);
    expect(buffer[1]).toBe(0x4b);
    expect(counts.sellers).toBeGreaterThanOrEqual(0);
    expect(counts.buyers).toBeGreaterThanOrEqual(0);
    expect(counts.partnerships).toBeGreaterThanOrEqual(0);
    expect(counts.users).toBeGreaterThanOrEqual(0);
  });
});
