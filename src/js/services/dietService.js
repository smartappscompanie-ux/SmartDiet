import { sb } from "./supabase.js";
import { addDays } from "../utils/dates.js";

export async function getDiets(userId) {
  const { data } = await sb.from("dieta").select("*").eq("user_id", userId).order("data_inicio");
  return data || [];
}

// Fecha a dieta anterior (se estiver aberta) e cria a nova. Devolve { error }.
export async function createDiet(userId, { tipo, ajuste_kcal, data_inicio }, lastDiet) {
  if (lastDiet && !lastDiet.data_fim) {
    await sb.from("dieta").update({ data_fim: addDays(data_inicio, -1) }).eq("id", lastDiet.id);
  }
  return sb.from("dieta").insert({ user_id: userId, tipo, ajuste_kcal, data_inicio });
}
