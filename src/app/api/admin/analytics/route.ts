import { requireRole } from "@/modules/auth";
import { createClient } from "@/lib/db";
import { NextResponse } from "next/server";

/**
 * GET /api/admin/analytics - Dashboard analytics data
 * Requires reviewer or super_admin role
 */
export async function GET() {
  try {
    await requireRole(["reviewer", "super_admin"]);
    const supabase = await createClient();

    // Get chat events stats (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: chatEvents } = await supabase
      .from("chat_events")
      .select("status, category, created_at")
      .gte("created_at", thirtyDaysAgo.toISOString());

    const totalChats = chatEvents?.length || 0;
    const answeredCount = chatEvents?.filter(e => e.status === "answered").length || 0;
    const unansweredCount = chatEvents?.filter(e => e.status === "fallback").length || 0;
    const answeredRate = totalChats > 0 ? Math.round((answeredCount / totalChats) * 100) : 0;

    // Get top topics (category counts)
    const categoryCounts: Record<string, number> = {};
    chatEvents?.forEach(e => {
      if (e.category) {
        categoryCounts[e.category] = (categoryCounts[e.category] || 0) + 1;
      }
    });

    const topTopics = Object.entries(categoryCounts)
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Get unanswered questions (fallback questions stored separately)
    const { data: unansweredQuestions } = await supabase
      .from("unanswered_questions")
      .select("id, question, count, created_at, status")
      .order("count", { ascending: false })
      .limit(20);

    // Get answer reports
    const { data: reports } = await supabase
      .from("answer_reports")
      .select("id, reason, status, created_at")
      .order("created_at", { ascending: false })
      .limit(20);

    return NextResponse.json({
      totalChats,
      answeredCount,
      unansweredCount,
      answeredRate,
      topTopics,
      unansweredQuestions: unansweredQuestions || [],
      reports: reports || [],
    });
  } catch (error) {
    console.error("Analytics error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}