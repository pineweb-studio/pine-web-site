import { CONFIG, configurado } from './config.js';
import { rpc } from './api.js';
import { carregar, rostos, detectarRapido, vetorTexto } from './rosto.js';
import { $, esc, dataBR, numero, miniaturaDrive, baixarDrive, verDrive } from './comum.js';
import { DEMO } from './demo.js';

// Demonstração: fotos locais, sem banco e sem reconhecimento.
const urlFoto = (f, larg) => f.local || miniaturaDrive(f.drive_file_id, larg);
const urlBaixar = (f) => f.local || baixarDrive(f.drive_file_id);
const urlVer = (f) => f.local || verDrive(f.drive_file_id);

const LIMIAR = 0.45, LIMIAR_AMPLO = 0.5;
const etapas = ['capa', 'consentimento', 'camera', 'buscando', 'resultado'];
let evento = null, stream = null, loopCam = null, vetorAtual = null, fotos = [], aberta = 0;

function mostrar(id) {
  etapas.forEach((e) => { $('#' + e).hidden = e !== id; });
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

function slugDaUrl() {
  const q = new URLSearchParams(location.search).get('ev');
  const p = location.pathname.match(/\/fotos\/e\/([a-z0-9-]{1,60})\/?$/);
  const s = (q || (p && p[1]) || '').toLowerCase();
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) ? s : '';
}

function erroCapa(msg) { const el = $('#capa-erro'); el.textContent = msg; el.hidden = false; $('#comecar').disabled = true; }

function linkRemocao() {
  const assunto = `Remoção de rosto - ${evento ? evento.nome : 'evento'}`;
  const corpo = 'Olá! Quero que os dados do meu rosto sejam apagados deste evento.\n\nLink do evento: ' + location.href +
    '\n\n(Para acharmos você, responda depois com uma foto sua. Ela será usada só para a remoção e apagada em seguida.)';
  const href = `mailto:${CONFIG.contato}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
  $('#link-remocao').href = href; $('#rodape-remocao').href = href;
}

async function iniciar() {
  linkRemocao();
  const slug = slugDaUrl();
  if (slug === DEMO.slug) {
    const fim = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
    evento = { id: 'demo', demo: true, nome: DEMO.nome, data: DEMO.data, total_fotos: DEMO.fotos.length, apagar_em: fim, capa: DEMO.capa };
    return mostrarEvento();
  }
  if (!configurado()) return erroCapa('Este sistema ainda está sendo configurado. Volte em breve.');
  if (!slug) return erroCapa('Link de evento inválido. Confira o endereço que você recebeu.');
  try {
    const r = await rpc('evento_publico', { p_slug: slug });
    evento = r && r[0];
  } catch { return erroCapa('Não conseguimos abrir o evento agora. Tente de novo em instantes.'); }
  if (!evento) return erroCapa('Evento não encontrado, ainda em preparação ou já encerrado.');
  mostrarEvento();
}

function mostrarEvento() {
  document.title = `${evento.nome} · Me Achei`;
  $('#titulo-evento').innerHTML = esc(evento.nome);
  $('#capa-info').textContent = [evento.data ? dataBR(evento.data) : '', `${numero(evento.total_fotos)} fotos`].filter(Boolean).join(' · ');
  if (evento.capa) { const im = $('#capa-img'); im.src = evento.demo ? evento.capa : miniaturaDrive(evento.capa, 1600); im.alt = `Foto do evento ${evento.nome}`; im.hidden = false; }
  $('#contador-topo').textContent = `${numero(evento.total_fotos)} fotos`;
  $('#prazo-texto').textContent = `Os dados de rosto das fotos deste evento são apagados automaticamente em ${dataBR(evento.apagar_em)}. As fotos continuam no Drive do fotógrafo.`;
  linkRemocao();
  $('#comecar').disabled = false;
  if (evento.demo) {
    const av = $('#capa-erro'); av.hidden = false; av.style.background = '#fff0e8'; av.style.color = '#8a3412';
    av.textContent = 'Demonstração: aqui as fotos aparecem sem reconhecimento facial, só para mostrar como o site funciona.';
    return;
  }
  carregar().catch(() => {}); // já vai baixando os modelos enquanto a pessoa lê
}

// ---------- consentimento ----------
function atualizarAceite() {
  const ok = $('#aceito').checked;
  $('#abrir-camera').disabled = !ok;
  $('#enviar-foto').disabled = !ok;
  $('#enviar-foto-rotulo').setAttribute('aria-disabled', String(!ok));
  $('#enviar-foto-rotulo').style.opacity = ok ? '' : '.35';
}

// ---------- câmera ----------
function pararCamera() {
  clearTimeout(loopCam); loopCam = null;
  if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
  $('#video').srcObject = null;
}

async function abrirCamera() {
  mostrar('camera');
  $('#dica').textContent = 'Preparando a câmera…';
  $('#obturador').disabled = true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } } });
  } catch {
    $('#dica').textContent = 'Não conseguimos abrir a câmera. Libere o acesso ou use "Enviar uma foto minha".';
    return;
  }
  const v = $('#video'); v.srcObject = stream; await v.play().catch(() => {});
  if (evento.demo) { $('#dica').textContent = 'Demonstração: toque no botão'; $('#visor').classList.add('ok'); $('#obturador').disabled = false; return; }
  $('#dica').textContent = 'Carregando o reconhecimento…';
  try { await carregar(); } catch { $('#dica').textContent = 'Não foi possível carregar o reconhecimento. Recarregue a página.'; return; }
  guiar();
}

async function guiar() {
  if (!stream) return;
  const v = $('#video');
  let dica = 'Encaixe o rosto no oval', ok = false;
  try {
    const f = v.videoWidth ? await detectarRapido(v) : null;
    if (f) {
      const [x, y, w] = f.box, cx = (x + w / 2) / v.videoWidth, rel = w / v.videoWidth;
      if (rel < 0.18) dica = 'Chegue mais perto';
      else if (rel > 0.75) dica = 'Afaste um pouco';
      else if (cx < 0.25 || cx > 0.75) dica = 'Centralize o rosto';
      else { dica = 'Perfeito. Toque no botão'; ok = true; }
    }
  } catch { /* segue tentando */ }
  if (!stream) return;
  $('#dica').textContent = dica;
  $('#visor').classList.toggle('ok', ok);
  $('#obturador').disabled = !ok;
  loopCam = setTimeout(guiar, 300);
}

function quadroDoVideo() {
  const v = $('#video'), c = document.createElement('canvas');
  c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext('2d').drawImage(v, 0, 0);
  return c;
}

async function imagemDoArquivo(arq) {
  const bmp = await createImageBitmap(arq, { imageOrientation: 'from-image' });
  const esc = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * esc); c.height = Math.round(bmp.height * esc);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
  return c;
}

function limparCanvas(c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); c.width = c.height = 0; }

// ---------- busca ----------
function passo(txt, pct) { $('#buscando-passo').textContent = txt; $('#buscando-barra').style.width = pct + '%'; }

async function buscarCom(canvas) {
  mostrar('buscando'); passo('Lendo seu rosto', 15);
  if (evento.demo) {
    limparCanvas(canvas);
    await new Promise((r) => setTimeout(r, 700)); passo(`Procurando em ${numero(evento.total_fotos)} fotos`, 70);
    await new Promise((r) => setTimeout(r, 900)); passo('Pronto', 100);
    fotos = DEMO.fotos.filter((_, i) => i % 5 !== 2 && i % 7 !== 4).slice(0, 18)
      .map((f) => ({ local: '/fotos/demo/' + f.arq, largura: f.largura, altura: f.altura }));
    return mostrarResultado(LIMIAR_AMPLO);
  }
  let vet;
  try {
    await carregar(); passo('Lendo seu rosto', 40);
    const rs = await rostos(canvas, 3);
    vet = rs[0]?.emb;
  } finally { limparCanvas(canvas); } // a imagem some da memória aqui
  if (!vet) { mostrar('camera'); $('#dica').textContent = 'Não achamos um rosto. Tente com mais luz, de frente.'; if (!stream) abrirCamera(); return; }
  vetorAtual = vetorTexto(vet);
  await consultar(LIMIAR);
}

async function consultar(limiar) {
  mostrar('buscando'); passo(`Procurando em ${numero(evento.total_fotos)} fotos`, 70);
  try {
    fotos = await rpc('buscar_rostos', { selfie: vetorAtual, ev: evento.id, limiar, limite: 120 }) || [];
  } catch {
    mostrar('consentimento'); alertaConsent('A busca falhou. Confira a internet e tente de novo.'); return;
  }
  passo('Pronto', 100);
  mostrarResultado(limiar);
}

function alertaConsent(msg) {
  let el = $('#consent-erro');
  if (!el) { el = document.createElement('div'); el.id = 'consent-erro'; el.className = 'aviso'; el.setAttribute('role', 'alert'); $('#consentimento').append(el); }
  el.textContent = msg;
}

function mostrarResultado(limiar) {
  mostrar('resultado');
  const n = fotos.length;
  $('#resultado-info').textContent = `${evento.nome} · ${numero(evento.total_fotos)} fotos analisadas`;
  $('#t-resultado').innerHTML = n ? `🎉 Achamos <em>${n}</em> foto${n > 1 ? 's' : ''} sua${n > 1 ? 's' : ''}` : 'Nenhuma foto <em>ainda</em>';
  $('#ampliar').hidden = limiar >= LIMIAR_AMPLO;
  $('#folha').innerHTML = n ? fotos.map((f, i) => {
    return `<button class="quadro-foto" data-i="${i}" style="animation-delay:${Math.min(i, 12) * 60}ms" aria-label="Ver foto ${i + 1}">
      <img loading="lazy" decoding="async" alt="Foto ${i + 1} do evento" src="${urlFoto(f, 600)}" referrerpolicy="no-referrer">
      <span class="leg"><span></span><b>↓ Baixar</b></span></button>`;
  }).join('') : `<div class="etapa"><p>Não encontramos você com essa selfie. Algumas dicas:</p>
      <ul><li>Tire a selfie de frente, com boa luz e sem óculos escuros.</li><li>Experimente “Mostrar fotos menos parecidas”.</li><li>As fotos podem ainda estar sendo enviadas pelo fotógrafo.</li></ul></div>`;
  $('#t-resultado').focus();
}

// ---------- visualizador ----------
function abrirFoto(i) {
  aberta = (i + fotos.length) % fotos.length;
  const f = fotos[aberta];
  $('#ver-img').src = urlFoto(f, 2000);
  $('#ver-img').alt = `Foto ${aberta + 1} de ${fotos.length}`;
  $('#ver-num').textContent = `${String(aberta + 1).padStart(3, '0')} / ${String(fotos.length).padStart(3, '0')}`;
  $('#ver-baixar').href = urlBaixar(f);
  $('#ver-baixar').toggleAttribute('download', Boolean(f.local));
  $('#ver-drive').href = urlVer(f);
  $('#ver-drive').hidden = Boolean(f.local);
  const d = $('#ver'); if (!d.open) d.showModal();
}

// ---------- eventos ----------
$('#comecar').addEventListener('click', () => mostrar('consentimento'));
$('#voltar-capa').addEventListener('click', () => mostrar('capa'));
$('#aceito').addEventListener('change', atualizarAceite);
$('#abrir-camera').addEventListener('click', () => { if ($('#aceito').checked) abrirCamera(); });
$('#enviar-foto').addEventListener('change', async (e) => {
  const arq = e.target.files?.[0]; e.target.value = '';
  if (!arq || !$('#aceito').checked) return;
  try { await buscarCom(await imagemDoArquivo(arq)); } catch { mostrar('consentimento'); alertaConsent('Não conseguimos ler essa foto. Tente outra.'); }
});
$('#obturador').addEventListener('click', async () => {
  if (!stream) return;
  const c = quadroDoVideo(); pararCamera();
  try { await buscarCom(c); } catch { mostrar('consentimento'); alertaConsent('Algo deu errado. Tente de novo.'); }
});
$('#cancelar-camera').addEventListener('click', () => { pararCamera(); mostrar('consentimento'); });
$('#refazer').addEventListener('click', () => { vetorAtual = null; fotos = []; mostrar('consentimento'); });
$('#ampliar').addEventListener('click', () => consultar(LIMIAR_AMPLO));
$('#folha').addEventListener('click', (e) => { const b = e.target.closest('.quadro-foto'); if (b) abrirFoto(Number(b.dataset.i)); });
$('#folha').addEventListener('error', (e) => {
  if (e.target.tagName === 'IMG') { e.target.alt = 'Miniatura indisponível agora. Toque para abrir.'; }
}, true);
$('#ver-fechar').addEventListener('click', () => $('#ver').close());
$('#ver-ant').addEventListener('click', () => abrirFoto(aberta - 1));
$('#ver-prox').addEventListener('click', () => abrirFoto(aberta + 1));
$('#ver').addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') abrirFoto(aberta - 1); if (e.key === 'ArrowRight') abrirFoto(aberta + 1); });
window.addEventListener('pagehide', pararCamera);
document.addEventListener('visibilitychange', () => { if (document.hidden && stream) { pararCamera(); mostrar('consentimento'); } });

iniciar();
