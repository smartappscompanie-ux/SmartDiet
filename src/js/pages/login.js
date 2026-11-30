import { $, plain } from "../components/layout.js";
import { signInWithGoogle } from "../services/authService.js";

export function loginPage() {
  plain(`<div class="ctr">
    <div class="logo-pill"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg></div>
    <h1>SmartDiet</h1>
    <p class="mut" style="max-width:260px;margin:8px auto 24px">Controlo preciso de calorias, passos e evolução para bulk, cut ou manutenção.</p>
    <button onclick="loginGoogle()">Entrar com Google</button>
    <div class="err" id="e"></div>
  </div>`);
}

export async function loginGoogle() {
  const { error } = await signInWithGoogle();
  if (error) $("#e").textContent = error.message;
}
