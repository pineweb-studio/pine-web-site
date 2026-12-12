// Acesso ao Supabase só com fetch (REST + Auth), sem biblioteca externa.
import { CONFIG } from './config.js';

const SESSAO = 'meachei-sessao';
let sessao = null;
try { sessao = JSON.parse(sessionStorage.getItem(SESSAO) || 'null'); } catch { sessao = null; }

function salvar(s) {
  sessao = s ? { access_token: s.access_token, refresh_token: s.refresh_token,
    expira: Date.now() + (s.expires_in || 3600) * 1000, email: s.user?.email || sessao?.email || '' } : null;
  if (sessao) sessionStorage.setItem(SESSAO, JSON.stringify(sessao)); else sessionStorage.removeItem(SESSAO);
}

export const logado = () => Boolean(sessao);
export const emailLogado = () => sessao?.email || '';

async function auth(caminho, corpo) {
  const r = await fetch(`${CONFIG.supabaseUrl}/auth/v1/${caminho}`, {
    method: 'POST', headers: { apikey: CONFIG.supabaseAnon, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error_description || j.msg || j.message || 'Falha no login');
  return j;
}

export async function entrar(email, senha) { salvar(await auth('token?grant_type=password', { email, password: senha })); }
export async function sair() {
  if (sessao) fetch(`${CONFIG.supabaseUrl}/auth/v1/logout`, { method: 'POST',
    headers: { apikey: CONFIG.supabaseAnon, Authorization: `Bearer ${sessao.access_token}` } }).catch(() => {});
  salvar(null);
}

async function token() {
  if (Date.now() > sessao.expira - 120000) {
    try { salvar(await auth('token?grant_type=refresh_token', { refresh_token: sessao.refresh_token })); }
    catch { salvar(null); throw new Error('Sua sessão expirou. Entre de novo.'); }
  }
  return sessao.access_token;
}

export async function rest(caminho, { metodo = 'GET', corpo, prefer, intervalo } = {}) {
  // Sem login vai só o apikey (funciona com a chave "anon" antiga e com a "publishable" nova).
  const h = { apikey: CONFIG.supabaseAnon };
  if (sessao) h.Authorization = `Bearer ${await token()}`;
  if (corpo !== undefined) h['Content-Type'] = 'application/json';
  if (prefer) h.Prefer = prefer;
  if (intervalo) { h['Range-Unit'] = 'items'; h.Range = intervalo; }
  const r = await fetch(`${CONFIG.supabaseUrl}/rest/v1/${caminho}`, { method: metodo, headers: h,
    body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  if (r.status === 401 && sessao) { salvar(null); throw new Error('Sua sessão expirou. Entre de novo.'); }
  const txt = await r.text();
  const j = txt ? JSON.parse(txt) : null;
  if (!r.ok) throw new Error(j?.message || `Erro ${r.status}`);
  return j;
}

export const rpc = (nome, args) => rest(`rpc/${nome}`, { metodo: 'POST', corpo: args });
