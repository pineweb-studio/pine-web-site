import { CONFIG, configurado } from './config.js';
import { entrar, sair, logado, emailLogado, rest, rpc } from './api.js';
import { carregar, rostos, vetorTexto } from './rosto.js';
import { $, esc, dataBR, numero, miniaturaDrive, idDrive } from './comum.js';
import qrcode from './qrcode.mjs';

const DRIVE = 'https://www.googleapis.com/drive/v3/files';
let eventos = [], parar = false, indexando = false, remover = { ev: null, ids: [] };

const linkEvento = (slug) => `${location.origin}/fotos/e/${slug}`;
const erro = (sel, msg) => { const el = $(sel); el.textContent = msg; el.hidden = !msg; };

function tela() {
  $('#nao-configurado').hidden = configurado();
  if (!configurado()) return;
  $('#tela-login').hidden = logado();
  $('#tela-eventos').hidden = !logado();
  $('#sair').hidden = !logado();
  $('#quem').textContent = emailLogado();
  if (logado()) listar();
}

// ---------- login ----------
$('#form-login').addEventListener('submit', async (e) => {
  e.preventDefault(); erro('#erro-login', '');
  try { await entrar($('#email').value.trim(), $('#senha').value); $('#senha').value = ''; tela(); }
  catch { erro('#erro-login', 'E-mail ou senha incorretos.'); }
});
$('#sair').addEventListener('click', async () => { parar = true; await sair(); tela(); });

// ---------- lista ----------
async function listar() {
  try {
    eventos = await rest('eventos?select=id,nome,data,slug,pronto,total_fotos,apagar_em,drive_folder_id&order=criado_em.desc') || [];
  } catch (e) { $('#lista').innerHTML = `<div class="aviso">${esc(e.message)}</div>`; if (!logado()) tela(); return; }
  $('#novo').open = eventos.length === 0;
  $('#lista').innerHTML = eventos.length ? eventos.map((ev) => `
    <article class="ev" data-id="${esc(ev.id)}">
      <div>
        <h3>${esc(ev.nome)} <span class="estado ${ev.pronto ? 'pronto' : 'pendente'}">${ev.pronto ? 'no ar' : 'leitura incompleta'}</span></h3>
        <div class="info">${dataBR(ev.data)} · ${numero(ev.total_fotos)} fotos · apaga em ${dataBR(ev.apagar_em)}</div>
        <div class="info">${esc(linkEvento(ev.slug))}</div>
      </div>
      <div class="acoes">
        <button class="botao luz pequeno" data-a="copiar">Copiar link</button>
        <button class="botao linha pequeno" data-a="qr">QR</button>
        <button class="botao linha pequeno" data-a="ler">${ev.pronto ? 'Ler fotos novas' : 'Continuar leitura'}</button>
        <button class="botao linha pequeno" data-a="remover">Remover pessoa</button>
        <button class="botao linha pequeno" data-a="apagar">Apagar</button>
      </div>
    </article>`).join('') : '<p class="texto-pequeno">Nenhum evento ainda. Crie o primeiro acima.</p>';
}

$('#lista').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-a]'); if (!b) return;
  const ev = eventos.find((x) => x.id === b.closest('.ev').dataset.id); if (!ev) return;
  const a = b.dataset.a;
  if (a === 'copiar') { await navigator.clipboard.writeText(linkEvento(ev.slug)).catch(() => {}); b.textContent = 'Copiado!'; setTimeout(() => (b.textContent = 'Copiar link'), 1500); }
  if (a === 'qr') mostrarQR(ev);
  if (a === 'ler') indexar(ev);
  if (a === 'remover') abrirRemover(ev);
  if (a === 'apagar') {
    if (!confirm(`Apagar "${ev.nome}" do sistema? Os dados de rosto somem na hora e o link para de funcionar. As fotos no Google Drive NÃO são apagadas.`)) return;
    try { await rest(`eventos?id=eq.${ev.id}`, { metodo: 'DELETE' }); listar(); } catch (er) { alert(er.message); }
  }
});

// ---------- novo evento ----------
const slugify = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
let slugManual = false;
function sugerirSlug() {
  if (slugManual) return;
  const d = $('#ev-data').value ? '-' + $('#ev-data').value.slice(8, 10) + $('#ev-data').value.slice(5, 7) : '';
  $('#ev-slug').value = slugify($('#ev-nome').value + d);
  previaSlug();
}
const previaSlug = () => { $('#ev-slug-previa').textContent = $('#ev-slug').value ? linkEvento($('#ev-slug').value) : ''; };
$('#ev-nome').addEventListener('input', sugerirSlug);
$('#ev-data').addEventListener('input', sugerirSlug);
$('#ev-slug').addEventListener('input', () => { slugManual = true; $('#ev-slug').value = slugify($('#ev-slug').value.replace(/-$/, '')) + ($('#ev-slug').value.endsWith('-') ? '-' : ''); previaSlug(); });

function pastaDoLink(txt) {
  const t = txt.trim();
  const m = t.match(/\/folders\/([A-Za-z0-9_-]{10,100})/) || t.match(/[?&]id=([A-Za-z0-9_-]{10,100})/) || t.match(/^([A-Za-z0-9_-]{10,100})$/);
  return m ? m[1] : '';
}

$('#form-evento').addEventListener('submit', async (e) => {
  e.preventDefault(); erro('#erro-evento', '');
  if (indexando) return erro('#erro-evento', 'Espere a leitura atual terminar ou pause.');
  const pasta = pastaDoLink($('#ev-pasta').value);
  const slug = $('#ev-slug').value.replace(/-+$/, '');
  const dias = Math.min(365, Math.max(7, parseInt($('#ev-dias').value, 10) || CONFIG.diasGuardar));
  if (!pasta) return erro('#erro-evento', 'Não reconheci o link da pasta. Copie o link da pasta do Drive (Compartilhar > Copiar link).');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return erro('#erro-evento', 'Endereço inválido: use letras minúsculas, números e hífen.');
  const base = $('#ev-data').value ? new Date($('#ev-data').value + 'T12:00:00') : new Date();
  const apagar = new Date(Math.max(base.getTime(), Date.now()) + dias * 864e5).toISOString().slice(0, 10);
  try {
    await listarDrive(pasta, true); // confere se a pasta abre antes de criar
    const [ev] = await rest('eventos?select=id,nome,data,slug,pronto,total_fotos,apagar_em,drive_folder_id', { metodo: 'POST', prefer: 'return=representation',
      corpo: { nome: $('#ev-nome').value.trim(), data: $('#ev-data').value || null, slug, drive_folder_id: pasta, apagar_em: apagar, listado: $('#ev-listado').checked } });
    $('#form-evento').reset(); $('#ev-listado').checked = true; slugManual = false; previaSlug();
    await listar();
    indexar(ev);
  } catch (er) {
    erro('#erro-evento', /duplicate|unique/i.test(er.message) ? 'Esse endereço já existe. Mude o endereço do evento.' : er.message);
  }
});

// ---------- Google Drive ----------
async function listarDrive(pastaId, soTestar = false) {
  if (!CONFIG.driveKey) throw new Error('Falta a chave do Google Drive na configuração.');
  const arquivos = [], fila = [pastaId], vistas = new Set();
  while (fila.length) {
    const p = fila.shift(); if (vistas.has(p)) continue; vistas.add(p);
    let pageToken = '';
    do {
      const q = `'${p}' in parents and trashed = false and (mimeType contains 'image/' or mimeType = 'application/vnd.google-apps.folder')`;
      const url = `${DRIVE}?q=${encodeURIComponent(q)}&pageSize=1000&fields=${encodeURIComponent('nextPageToken,files(id,name,mimeType,thumbnailLink,imageMediaMetadata(width,height,rotation))')}&key=${encodeURIComponent(CONFIG.driveKey)}${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}&supportsAllDrives=true&includeItemsFromAllDrives=true`;
      const r = await fetch(url);
      if (!r.ok) throw new Error(r.status === 404 || r.status === 403
        ? 'Não consegui abrir a pasta. Ela está como “Qualquer pessoa com o link pode ver”?'
        : `Google Drive respondeu erro ${r.status}.`);
      const j = await r.json();
      for (const f of j.files || []) {
        if (f.mimeType === 'application/vnd.google-apps.folder') { if (idDrive(f.id)) fila.push(f.id); }
        else if (idDrive(f.id) && /image\/(jpeg|png|webp|heic|heif)/.test(f.mimeType)) arquivos.push(f);
      }
      if (soTestar) return arquivos;
      pageToken = j.nextPageToken || '';
    } while (pageToken);
  }
  return arquivos.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true }));
}

let modoImagem = 'miniatura';
async function baixarImagem(f) {
  if (modoImagem === 'miniatura' && f.thumbnailLink) {
    try {
      const r = await fetch(f.thumbnailLink.replace(/=s\d+(-[a-z0-9-]+)?$/i, '=s1600'), { mode: 'cors', referrerPolicy: 'no-referrer' });
      if (r.ok) return await r.blob();
    } catch { /* sem CORS na miniatura: usa o arquivo original */ }
    modoImagem = 'original';
  }
  const r = await fetch(`${DRIVE}/${encodeURIComponent(f.id)}?alt=media&key=${encodeURIComponent(CONFIG.driveKey)}`);
  if (!r.ok) throw new Error('download ' + r.status);
  return r.blob();
}

async function canvasDe(blob) {
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const dim = { w: bmp.width, h: bmp.height }; bmp.close?.();
  return { c, dim };
}

// ---------- leitura (indexação) ----------
async function idsJaLidos(evId) {
  const ids = new Set();
  for (let de = 0; ; de += 1000) {
    const pag = await rest(`fotos?select=drive_file_id&evento_id=eq.${evId}&order=drive_file_id`, { intervalo: `${de}-${de + 999}` });
    pag.forEach((p) => ids.add(p.drive_file_id));
    if (pag.length < 1000) break;
  }
  return ids;
}

async function indexar(ev) {
  if (indexando) return;
  indexando = true; parar = false; $('#idx-parar').hidden = false;
  const cartao = $('#cartao-indexar'); cartao.hidden = false; cartao.scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#idx-titulo').textContent = `Lendo: ${ev.nome}`;
  $('#idx-mini').innerHTML = ''; $('#idx-barra').style.width = '0%';
  const st = (t) => { $('#idx-status').textContent = t; };
  let feitas = 0, comRosto = 0, totalRostos = 0, erros = 0;
  try {
    st('Preparando o reconhecimento…'); await carregar();
    st('Listando a pasta do Drive…');
    const todos = await listarDrive(ev.drive_folder_id);
    const lidos = await idsJaLidos(ev.id);
    const falta = todos.filter((f) => !lidos.has(f.id));
    st(`${numero(todos.length)} fotos na pasta · ${numero(lidos.size)} já lidas · ${numero(falta.length)} para ler`);
    const mini = $('#idx-mini');
    const cel = (f) => { const d = document.createElement('div'); d.textContent = '·'; d.title = f.name; mini.prepend(d); return d; };
    // baixa até 4 fotos adiantado enquanto processa a atual
    const adiantadas = new Map();
    const pedir = (i) => { if (i < falta.length && !adiantadas.has(i)) adiantadas.set(i, baixarImagem(falta[i]).catch((e) => e)); };
    for (let i = 0; i < falta.length && !parar; i++) {
      for (let k = 0; k < 4; k++) pedir(i + k);
      const f = falta[i], d = cel(f);
      try {
        const blob = await adiantadas.get(i); adiantadas.delete(i);
        if (blob instanceof Error) throw blob;
        const { c, dim } = await canvasDe(blob);
        const rs = await rostos(c, 50);
        c.width = c.height = 0;
        const [foto] = await rest('fotos?select=id', { metodo: 'POST', prefer: 'return=representation',
          corpo: { evento_id: ev.id, drive_file_id: f.id, nome_arquivo: String(f.name).slice(0, 200),
            largura: f.imageMediaMetadata?.width || dim.w, altura: f.imageMediaMetadata?.height || dim.h } });
        if (rs.length) {
          try {
            await rest('rostos', { metodo: 'POST', corpo: rs.map((r) => ({ foto_id: foto.id, evento_id: ev.id, embedding: vetorTexto(r.emb) })) });
          } catch (er) { await rest(`fotos?id=eq.${foto.id}`, { metodo: 'DELETE' }).catch(() => {}); throw er; }
          comRosto++; totalRostos += rs.length; d.className = 'com'; d.textContent = rs.length;
        } else d.textContent = '0';
      } catch (er) {
        erros++; d.className = 'erro'; d.textContent = '!'; d.title = `${f.name}: ${er.message}`;
        if (/sessão expirou/i.test(er.message)) { parar = true; alert(er.message); }
      }
      feitas++;
      $('#idx-barra').style.width = `${Math.round((feitas / falta.length) * 100)}%`;
      $('#idx-numeros').textContent = `${numero(feitas)} de ${numero(falta.length)} · ${numero(comRosto)} com rosto · ${numero(totalRostos)} rostos${erros ? ` · ${erros} com erro` : ''}`;
      if (feitas % 25 === 0) atualizarTotal(ev.id, lidos.size + feitas - erros, false).catch(() => {});
    }
    const total = lidos.size + feitas - erros;
    await atualizarTotal(ev.id, total, !parar && erros === 0);
    st(parar ? 'Leitura pausada. Clique em “Continuar leitura” para seguir de onde parou.'
      : erros ? `Terminou com ${erros} foto(s) com erro. Clique em “Continuar leitura” para tentar de novo.` : 'Pronto! O evento está no ar.');
    $('#idx-titulo').textContent = parar ? 'Pausado' : erros ? 'Quase lá' : 'Evento no ar';
  } catch (er) {
    st(er.message); $('#idx-titulo').textContent = 'Não deu para ler';
  } finally { indexando = false; $('#idx-parar').hidden = true; listar(); }
}

async function atualizarTotal(id, total, pronto) {
  const corpo = { total_fotos: total }; if (pronto) corpo.pronto = true;
  await rest(`eventos?id=eq.${id}`, { metodo: 'PATCH', corpo });
}
$('#idx-parar').addEventListener('click', () => { parar = true; $('#idx-status').textContent = 'Pausando depois da foto atual…'; });
window.addEventListener('beforeunload', (e) => { if (indexando) { e.preventDefault(); e.returnValue = ''; } });

// ---------- QR ----------
function mostrarQR(ev) {
  const link = linkEvento(ev.slug);
  const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
  const svg = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  $('#qr-caixa').innerHTML = svg;
  $('#qr-link').textContent = link;
  $('#qr-baixar').href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  $('#qr-baixar').download = `qr-${ev.slug}.svg`;
  $('#dlg-qr').showModal();
}
$('#qr-fechar').addEventListener('click', () => $('#dlg-qr').close());

// ---------- remover pessoa (LGPD) ----------
function abrirRemover(ev) {
  remover = { ev, ids: [] };
  $('#rem-status').textContent = `Evento: ${ev.nome}`; $('#rem-folha').innerHTML = ''; $('#rem-confirmar').hidden = true;
  $('#dlg-remover').showModal();
}
$('#rem-fechar').addEventListener('click', () => $('#dlg-remover').close());
$('#rem-arquivo').addEventListener('change', async (e) => {
  const arq = e.target.files?.[0]; e.target.value = ''; if (!arq) return;
  $('#rem-status').textContent = 'Lendo o rosto…'; $('#rem-folha').innerHTML = ''; $('#rem-confirmar').hidden = true;
  try {
    const { c } = await canvasDe(arq);
    const rs = await rostos(c, 3); c.width = c.height = 0;
    if (!rs.length) { $('#rem-status').textContent = 'Nenhum rosto nessa foto. Tente outra.'; return; }
    const achados = await rpc('rostos_parecidos', { selfie: vetorTexto(rs[0].emb), ev: remover.ev.id, limiar: 0.5 }) || [];
    remover.ids = achados.map((a) => a.rosto_id);
    const porFoto = [...new Map(achados.map((a) => [a.drive_file_id, a])).values()];
    $('#rem-status').textContent = achados.length ? `A pessoa aparece em ${porFoto.length} foto(s). Confira e confirme.` : 'Essa pessoa não foi encontrada no evento.';
    $('#rem-folha').innerHTML = porFoto.map((a, i) => `<div class="quadro-foto"><img loading="lazy" alt="Foto ${i + 1}" src="${miniaturaDrive(a.drive_file_id, 400)}" referrerpolicy="no-referrer"><span class="leg"><span>${esc(a.drive_file_id.slice(0, 8))}</span><b>${Math.round((1 - a.distancia) * 100)}%</b></span></div>`).join('');
    $('#rem-confirmar').hidden = !achados.length;
  } catch (er) { $('#rem-status').textContent = er.message; }
});
$('#rem-confirmar').addEventListener('click', async () => {
  if (!remover.ids.length) return;
  try {
    for (let i = 0; i < remover.ids.length; i += 100) {
      await rest(`rostos?id=in.(${remover.ids.slice(i, i + 100).map(Number).join(',')})`, { metodo: 'DELETE' });
    }
    $('#rem-status').textContent = `Pronto: ${remover.ids.length} rosto(s) apagado(s). Essa pessoa não aparece mais na busca deste evento.`;
    $('#rem-confirmar').hidden = true; $('#rem-folha').innerHTML = ''; remover.ids = [];
  } catch (er) { $('#rem-status').textContent = er.message; }
});

tela();
