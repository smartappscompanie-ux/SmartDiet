import { S } from "../state.js";
import { $, shell } from "../components/layout.js";
import { perfilForm, readPerfil } from "./onboarding.js";
import { updateProfile } from "../services/profileService.js";
import { getAllDays } from "../services/dayService.js";
import { signOut } from "../services/authService.js";

export function profilePage() {
  shell(`
    <div class="header-row"><h1>Perfil</h1></div>
    <p class="sub">Atualiza a idade quando fizeres anos para manter o BMR exato.</p>
    ${perfilForm(S.perfil, "Guardar alterações", "saveProfile")}
    <div class="card">
      <div class="card-title">Gestão & Dados</div>
      <button class="sec" style="margin-top:0" onclick="newDietPage()">Começar nova fase / dieta</button>
      <button class="sec" onclick="exportCsv()">Exportar histórico (CSV)</button>
      <button class="sec" style="color:var(--r);border-color:rgba(239,68,68,0.25)" onclick="logout()">Terminar sessão</button>
    </div>
  `);
}

export async function saveProfile() {
  const o = readPerfil();
  if (!o) return;
  const { error } = await updateProfile(S.user.id, o);
  if (error) return ($("#e").textContent = error.message);
  S.perfil = { ...S.perfil, ...o };
  $("#e").style.color = "var(--g)";
  $("#e").textContent = "Perfil atualizado ✓";
  setTimeout(() => { const e = $("#e"); if (e) { e.textContent = ""; e.style.color = "var(--r)"; } }, 2200);
}

export async function logout() {
  await signOut();
  location.reload();
}

export async function exportCsv() {
  const data = await getAllDays(S.user.id);
  const nm = (id) => S.tipos.find((t) => t.id == id)?.nome || id;
  const L = ["data;peso_kg;kcal;meta_kcal;passos;treino_min;ref_livre;cardio"].concat(data.map((d) => [
    d.data, d.peso_kg, d.kcal_ingeridas, d.meta_kcal, d.passos, d.treino_minutos, d.ref_livre ? 1 : 0,
    (d.dia_cardio || []).map((c) => `${nm(c.cardio_tipo_id)} ${c.minutos}min @${c.intensidade}`).join(" + ")
  ].map((x) => x ?? "").join(";")));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + L.join("\n")], { type: "text/csv" }));
  a.download = "diario.csv";
  a.click();
}
