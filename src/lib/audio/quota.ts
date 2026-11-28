import { createClient } from "@/lib/supabase/server";

export const DAILY_TTS_CHAR_LIMIT = 3500;

export interface TtsQuota {
  usedToday: number;
  limit: number;
  remainingChars: number;
}

export async function getDailyTtsUsage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
): Promise<TtsQuota> {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const startOfDay = today.toISOString();

  const { data, error } = await supabase
    .from("tts_usage")
    .select("chars_used")
    .eq("user_id", userId)
    .gte("created_at", startOfDay);

  if (error) {
    // If table doesn't exist or query fails, return zero usage
    return {
      usedToday: 0,
      limit: DAILY_TTS_CHAR_LIMIT,
      remainingChars: DAILY_TTS_CHAR_LIMIT,
    };
  }

  const usedToday = (data ?? []).reduce((sum: number, row: { chars_used: number | null }) => sum + (row.chars_used ?? 0), 0);
  const remainingChars = Math.max(0, DAILY_TTS_CHAR_LIMIT - usedToday);

  return {
    usedToday,
    limit: DAILY_TTS_CHAR_LIMIT,
    remainingChars,
  };
}