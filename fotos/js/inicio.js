import { configurado } from './config.js';
import { rpc } from './api.js';
import { $, esc, dataBR, numero, miniaturaDrive } from './comum.js';
import { DEMO } from './demo.js';

const cartaoDemo = () => `<a class="ev-cartao" href="/fotos/e/${DEMO.slug}"><div class="img"><img loading="lazy" alt="" src="${DEMO.capa}"></div><div class="txt"><h3>${esc(DEMO.nome)}</h3><div class="meta"><span>${dataBR(DEMO.data)}</span><span class="fotos">${DEMO.fotos.length} fotos</span></div></div></a>`;

async function carregar(busca = '') {
  const el = $('#eventos');
  if (!configurado()) { el.innerHTML = !busca || DEMO.nome.toLowerCase().includes(busca.toLowerCase()) ? cartaoDemo() : '<div class="vazio">Nenhum evento com esse nome.</div>'; return; }
  let lista = [];
  try { lista = await rpc('eventos_publicos', { p_busca: busca }) || []; }
  catch { el.innerHTML = '<div class="vazio">Não conseguimos carregar os eventos agora. Tente de novo em instantes.</div>'; return; }
  if (!lista.length) { el.innerHTML = `<div class="vazio">${busca ? 'Nenhum evento com esse nome.' : 'Nenhum evento publicado ainda.'}</div>`; return; }
  el.innerHTML = lista.map((ev) => `
    <a class="ev-cartao" href="/fotos/e/${encodeURIComponent(ev.slug)}">
      <div class="img">${ev.capa ? `<img loading="lazy" alt="" src="${miniaturaDrive(ev.capa, 700)}" referrerpolicy="no-referrer">` : ''}</div>
      <div class="txt"><h3>${esc(ev.nome)}</h3>
        <div class="meta">${ev.data ? `<span>${dataBR(ev.data)}</span>` : ''}<span class="fotos">${numero(ev.total_fotos)} fotos</span></div></div>
    </a>`).join('');
}

let t;
$('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => carregar(e.target.value.trim()), 300); });
$('#form-busca').addEventListener('submit', (e) => { e.preventDefault(); carregar($('#q').value.trim()); });
carregar();
