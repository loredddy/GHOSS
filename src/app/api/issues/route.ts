import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Difficulty } from "@/types";

const PAGE_SIZE = 20;
const VALID_DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const query = searchParams.get("q")?.trim() ?? "";
  const difficultyParam = searchParams.get("difficulty");
  const language = searchParams.get("language")?.trim() ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const difficulty =
    difficultyParam && VALID_DIFFICULTIES.includes(difficultyParam as Difficulty)
      ? (difficultyParam as Difficulty)
      : null;

  const supabase = await createClient();

  let dbQuery = supabase
    .from("issues")
    .select("*, repo:repos(*)", { count: "exact" })
    .eq("state", "open")
    .order("difficulty_score", { ascending: true })
    .order("fetched_at", { ascending: false });

  if (query) {
    dbQuery = dbQuery.ilike("title", `%${query}%`);
  }

  if (difficulty) {
    dbQuery = dbQuery.eq("difficulty", difficulty);
  }

  if (language) {
    // language filters on the joined repos table — Supabase's
    // PostgREST syntax for filtering on an embedded resource
    dbQuery = dbQuery.eq("repo.language", language);
  }

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  dbQuery = dbQuery.range(from, to);

  const { data, error, count } = await dbQuery;

  if (error) {
    console.error("issues search failed:", error);
    return NextResponse.json(
      { error: "Failed to search issues." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    issues: data ?? [],
    total: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
  });
}
