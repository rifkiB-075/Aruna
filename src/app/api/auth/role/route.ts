import { getCurrentUser } from "@/modules/auth";
import { NextResponse } from "next/server";

/**
 * GET /api/auth/role - Returns current user's role for client-side UI decisions.
 */
export async function GET() {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    return NextResponse.json({ 
      role: user.role,
      userId: user.id,
    });
  } catch (error) {
    console.error("Role check error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}