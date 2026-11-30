import { sb } from "./supabase.js";

export async function getProfile(userId) {
  const { data } = await sb.from("perfil").select("*").eq("id", userId).maybeSingle();
  return data;
}

export function createProfile(userId, values) {
  return sb.from("perfil").insert({ ...values, id: userId }); // { error }
}

export function updateProfile(userId, values) {
  return sb.from("perfil").update(values).eq("id", userId); // { error }
}
