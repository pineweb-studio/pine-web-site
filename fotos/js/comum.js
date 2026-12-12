export const $ = (s, el = document) => el.querySelector(s);
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const dataBR = (iso) => { if (!iso) return ''; const [a, m, d] = String(iso).slice(0, 10).split('-'); return `${d}/${m}/${a}`; };
export const idDrive = (id) => /^[A-Za-z0-9_-]{10,100}$/.test(id || '') ? id : '';
export const miniaturaDrive = (id, larg = 800) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(idDrive(id))}&sz=w${larg}`;
export const baixarDrive = (id) => `https://drive.google.com/uc?export=download&id=${encodeURIComponent(idDrive(id))}`;
export const verDrive = (id) => `https://drive.google.com/file/d/${encodeURIComponent(idDrive(id))}/view`;
export const numero = (n) => Number(n || 0).toLocaleString('pt-BR');
