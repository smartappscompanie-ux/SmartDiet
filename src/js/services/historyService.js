import { sb } from "./supabase.js";

// Dias de uma dieta entre duas datas (para o resumo mensal).
export async function getMonthDays(userId, dietId, from, to) {
  const { data } = await sb.from("dia").select("*").eq("user_id", userId).eq("dieta_id", dietId)
    .gte("data", from).lte("data", to).order("data");
  return data || [];
}
