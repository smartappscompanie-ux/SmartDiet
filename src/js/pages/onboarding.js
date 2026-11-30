import { S, nav } from "../state.js";
import { $, plain } from "../components/layout.js";
import { esc, num } from "../utils/format.js";
import { createProfile } from "../services/profileService.js";

// Formulário de perfil — partilhado com a página Perfil.
// fn = nome do handler global que o botão chama.
export function perfilForm(p, btn, fn) {
  return `<div class="card">
    <label>Nome</label><input id="un" value="${esc(p.username)}">
    <div class="grid-2" style="margin-top:10px">
      <div><label>Sexo</label><select id="sx"><option value="M" ${p.sexo == "M" ? "selected" : ""}>Masculino</option><option value="F" ${p.sexo == "F" ? "selected" : ""}>Feminino</option></select></div>
      <div><label>Idade</label><input id="id" inputmode="numeric" value="${p.idade ?? ""}"></div>
    </div>
    <div class="grid-2" style="margin-top:10px">
      <div><label>Altura (cm)</label><input id="al" inputmode="numeric" value="${p.altura_cm ?? ""}"></div>
      <div><label>Bónus basal (%)</label><input id="bn" inputmode="decimal" value="${p.bonus_base_pct ?? 10}"></div>
    </div>
    <label>Meta de kcal</label>
    <select id="mm" onchange="toggleManual(this.value)">
      <option value="auto" ${p.modo_meta != "manual" ? "selected" : ""}>Automática (NEAT + Treino)</option>
      <option value="manual" ${p.modo_meta == "manual" ? "selected" : ""}>Definida por mim</option>
    </select>
    <input id="mk" inputmode="numeric" placeholder="kcal por dia" style="margin-top:8px;display:${p.modo_meta == "manual" ? "block" : "none"}" value="${p.meta_manual_kcal ?? ""}">
    <button onclick="${fn}()" style="margin-top:14px">${btn}</button>
    <div class="err" id="e"></div>
  </div>`;
}

export function toggleManual(value) {
  $("#mk").style.display = value == "manual" ? "block" : "none";
}

// Lê e valida o formulário. Devolve o objeto ou null (com mensagem de erro).
export function readPerfil() {
  const o = {
    username: $("#un").value.trim(),
    sexo: $("#sx").value,
    idade: num($("#id").value),
    altura_cm: num($("#al").value),
    bonus_base_pct: num($("#bn").value),
    modo_meta: $("#mm").value,
    meta_manual_kcal: num($("#mk").value)
  };
  if (!o.username || !o.idade || !o.altura_cm || o.bonus_base_pct == null) return ($("#e").textContent = "Preenche todos os campos.", null);
  if (o.altura_cm < 30 || o.altura_cm > 230) return ($("#e").textContent = "Altura entre 30 e 230 cm.", null);
  if (o.bonus_base_pct < 0 || o.bonus_base_pct > 25) return ($("#e").textContent = "Bónus entre 0 e 25%.", null);
  if (o.modo_meta == "manual" && !o.meta_manual_kcal) return ($("#e").textContent = "Mete a meta manual.", null);
  return o;
}

export function onboardingPage() {
  plain(`<div class="header-row"><h1>Bem-vindo</h1></div><p class="sub">Configura os teus dados para calcular o gasto basal.</p>${perfilForm({ username: S.user.user_metadata?.full_name || "", sexo: "M", bonus_base_pct: 10 }, "Continuar", "saveOnboarding")}`);
}

export async function saveOnboarding() {
  const o = readPerfil();
  if (!o) return;
  const { error } = await createProfile(S.user.id, o);
  if (error) return ($("#e").textContent = error.message);
  nav.init();
}
