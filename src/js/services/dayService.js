import { sb } from "./supabase.js";

export async function getCardioTypes() {
  const { data } = await sb.from("cardio_tipo").select("*").order("id");
  return data || [];
}

export async function getDay(userId, date) {
  const { data } = await sb.from("dia").select("*,dia_cardio(*)").eq("user_id", userId).eq("data", date).maybeSingle();
  return data;
}

// Último peso registado até à data indicada.
export async function getLatestWeight(userId, date) {
  const { data } = await sb.from("dia").select("peso_kg").eq("user_id", userId)
    .not("peso_kg", "is", null).lte("data", date).order("data", { ascending: false }).limit(1);
  return data?.[0]?.peso_kg || null;
}

// Guarda o dia e substitui os cardios desse dia. Devolve { error }.
export async function saveDay(row, cardioRows) {
  const { data, error } = await sb.from("dia").upsert(row, { onConflict: "user_id,data" }).select("id").single();
  if (error) return { error };
  await sb.from("dia_cardio").delete().eq("dia_id", data.id);
  if (cardioRows.length) {
    const r = await sb.from("dia_cardio").insert(cardioRows.map((c) => ({ ...c, dia_id: data.id })));
    if (r.error) return { error: r.error };
  }
  return { error: null };
}

export async function getAllDays(userId) {
  const { data } = await sb.from("dia").select("*,dia_cardio(*)").eq("user_id", userId).order("data");
  return data || [];
}
