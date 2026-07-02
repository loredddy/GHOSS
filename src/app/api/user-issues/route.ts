import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { IssueStatus } from "@/types";

const VALID_STATUSES: IssueStatus[] = ["bookmarked", "claimed", "solved"];

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("user_issues")
    .select("*, issue:issues(*, repo:repos(*))")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("fetching user issues failed:", error);
    return NextResponse.json(
      { error: "Failed to load your issues." },
      { status: 500 }
    );
  }

  return NextResponse.json({ userIssues: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const body = await request.json();
  const { issueId, status } = body as { issueId?: string; status?: string };

  if (!issueId || !status || !VALID_STATUSES.includes(status as IssueStatus)) {
    return NextResponse.json(
      { error: "issueId and a valid status ('bookmarked' | 'claimed' | 'solved') are required." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const upsertPayload: Record<string, unknown> = {
    user_id: user.id,
    issue_id: issueId,
    status,
    updated_at: now,
  };
  if (status === "claimed") upsertPayload.claimed_at = now;
  if (status === "solved") upsertPayload.solved_at = now;

  const { data, error } = await supabase
    .from("user_issues")
    .upsert(upsertPayload, { onConflict: "user_id,issue_id" })
    .select()
    .single();

  if (error) {
    console.error("upserting user issue status failed:", error);
    return NextResponse.json(
      { error: "Failed to update issue status." },
      { status: 500 }
    );
  }

  return NextResponse.json({ userIssue: data });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const issueId = searchParams.get("issueId");

  if (!issueId) {
    return NextResponse.json({ error: "issueId is required." }, { status: 400 });
  }

  const { error } = await supabase
    .from("user_issues")
    .delete()
    .eq("user_id", user.id)
    .eq("issue_id", issueId);

  if (error) {
    console.error("deleting user issue status failed:", error);
    return NextResponse.json(
      { error: "Failed to remove issue status." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
