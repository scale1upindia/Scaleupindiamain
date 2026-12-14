import { NextRequest, NextResponse } from "next/server";
import { getSessionToken } from "@/lib/security/cookies";
import { validateSession } from "@/domains/auth/service";
import { assertAuthenticated, assertPermission } from "@/lib/security/authorization";
import { generatePlatformExcelExport } from "@/domains/admin/export";
import { auditLog } from "@/domains/audit/logger";
import { apiError } from "@/lib/api/response";

export async function GET(req: NextRequest) {
  try {
    const rawToken = await getSessionToken();
    const user = rawToken ? await validateSession(rawToken) : null;
    assertAuthenticated(user);

    // Require admin read access
    if (!user.permissions.includes("buyers.read")) {
      assertPermission(user, "sellers.read");
    }

    const { buffer, counts } = await generatePlatformExcelExport();

    const ip =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || undefined;

    await auditLog({
      actorId: user.id,
      action: "ADMIN_DATA_EXPORTED",
      resourceType: "admin_export",
      resourceId: user.id,
      ip,
      userAgent,
      metadata: counts,
    });

    const dateTag = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="scaleup-india-data-${dateTag}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
