import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json({
      ok: true,
      db: "up",
    });
  } catch {
    console.error("[api/health] failure status=503 reason=db_check_failed");
    return NextResponse.json(
      {
        ok: false,
        db: "down",
      },
      { status: 503 },
    );
  }
}
