import { S, nav } from "../state.js";
import { $, plain } from "../components/layout.js";
import { num } from "../utils/format.js";
import { today } from "../utils/dates.js";
import { createDiet } from "../services/dietService.js";

export function newDietPage() {
  plain(`<div class="header-row"><h1>Nova dieta</h1></div><p class="sub">Define o objetivo e o excedente ou défice calórico.</p><div class="card">
    <label>Fase / Objetivo</label>
    <select id="tp" onchange="setAdjust(this.value)">
      <option value="bulk">Bulk (Ganho muscular)</option>
      <option value="cut">Cut (Definição)</option>
      <option value="manutencao">Manutenção</option>
    </select>
    <label>Ajuste diário sobre a manutenção (kcal)</label>
    <input id="aj" inputmode="numeric" value="200">
    <label>Data de início</label>
    <input id="di" type="date" value="${today()}">
    <button onclick="saveDiet()" style="margin-top:14px">Começar fase</button>
    ${S.dietas.length ? `<button class="sec" onclick="go('perfil')">Cancelar</button>` : ""}
    <div class="err" id="e"></div>
  </div>`);
}

// Sugere o ajuste habitual de cada fase
export function setAdjust(tipo) {
  $("#aj").value = { bulk: 200, cut: -500, manutencao: 0 }[tipo];
}

export async function saveDiet() {
  const aj = num($("#aj").value), di = $("#di").value;
  if (aj == null || !di) return ($("#e").textContent = "Preenche tudo.");
  const last = S.dietas[S.dietas.length - 1];
  const { error } = await createDiet(S.user.id, { tipo: $("#tp").value, ajuste_kcal: Math.round(aj), data_inicio: di }, last);
  if (error) return ($("#e").textContent = error.message);
  S.m = null;
  nav.init();
}
