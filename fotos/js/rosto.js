// Reconhecimento facial no navegador (biblioteca Human, modelos servidos pelo próprio site).
// A MESMA configuração é usada para indexar as fotos (painel) e para a selfie (evento),
// assim os vetores são comparáveis.
import { Human } from './human.esm.js';

const BASE = {
  modelBasePath: '/fotos/modelos/',
  debug: false, warmup: 'none', cacheSensitivity: 0, skipAllowed: false,
  filter: { enabled: false },
  face: {
    enabled: true,
    detector: { rotation: true, maxDetected: 50, minConfidence: 0.3, skipFrames: 0, skipTime: 0 },
    mesh: { enabled: true }, iris: { enabled: false }, emotion: { enabled: false },
    description: { enabled: true, skipFrames: 0, skipTime: 0 },
    antispoof: { enabled: false }, liveness: { enabled: false },
  },
  body: { enabled: false }, hand: { enabled: false }, object: { enabled: false },
  gesture: { enabled: false }, segmentation: { enabled: false },
};

let human = null;
let carregando = null;

export function carregar() {
  if (!carregando) {
    human = new Human(BASE);
    carregando = human.load().then(() => human);
  }
  return carregando;
}

// Rostos com vetor (1024 números). max = quantos rostos procurar.
export async function rostos(entrada, max = 50) {
  const h = await carregar();
  // Human guarda a config da última chamada: por isso sempre passamos tudo explícito.
  const r = await h.detect(entrada, { face: { detector: { maxDetected: max }, mesh: { enabled: true }, description: { enabled: true } } });
  return (r.face || [])
    .filter((f) => f.embedding && f.embedding.length === 1024)
    .map((f) => ({ emb: Array.from(f.embedding), box: f.box, score: f.score, area: f.box[2] * f.box[3] }))
    .sort((a, b) => b.area - a.area);
}

// Só detecção rápida (sem vetor) para guiar a pessoa na câmera.
export async function detectarRapido(entrada) {
  const h = await carregar();
  const r = await h.detect(entrada, { face: { detector: { maxDetected: 1 }, mesh: { enabled: false }, description: { enabled: false } } });
  return r.face?.[0] || null;
}

// Formato de texto do pgvector, com 5 casas (menor para enviar).
export const vetorTexto = (emb) => '[' + emb.map((v) => (Math.round(v * 1e5) / 1e5)).join(',') + ']';
