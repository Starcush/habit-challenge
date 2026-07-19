import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { ChallengeStorage } from "@/types/challenge";
import { isValidChallengeStorage } from "@/lib/challenge-storage";

export const dynamic = "force-dynamic";

const STATE_ID = "default";
const TABLE_NAME = "habit_challenge_state";

function getSupabaseServerClient() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    return null;
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function GET() {
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({ enabled: false, data: null }, { status: 200 });
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("data")
    .eq("id", STATE_ID)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ enabled: true, error: "remote-read-failed" }, { status: 500 });
  }

  if (!data?.data) {
    return NextResponse.json({ enabled: true, data: null }, { status: 200 });
  }

  if (!isValidChallengeStorage(data.data)) {
    return NextResponse.json({ enabled: true, error: "remote-data-invalid" }, { status: 500 });
  }

  return NextResponse.json({ enabled: true, data: data.data }, { status: 200 });
}

export async function PUT(request: Request) {
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({ enabled: false }, { status: 200 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ enabled: true, error: "invalid-json" }, { status: 400 });
  }

  const nextStorage = (body as { data?: unknown })?.data;

  if (!isValidChallengeStorage(nextStorage)) {
    return NextResponse.json({ enabled: true, error: "invalid-storage" }, { status: 400 });
  }

  const { error } = await supabase
    .from(TABLE_NAME)
    .upsert(
      {
        id: STATE_ID,
        data: nextStorage satisfies ChallengeStorage,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

  if (error) {
    return NextResponse.json({ enabled: true, error: "remote-save-failed" }, { status: 500 });
  }

  return NextResponse.json({ enabled: true, saved: true }, { status: 200 });
}
