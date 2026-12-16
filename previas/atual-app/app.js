/* Prévia do app da Atual Sistema de Ensino (PineWeb). Dados de demonstração; nada é salvo nem enviado. */
(function () {
  'use strict';
  var app = document.getElementById('app');

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v) { var n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? 0 : n; }
  function r05(x) { return Math.round(x * 2) / 2; }
  function fp(x) { return x == null ? '—' : (Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', ',')); }

  var S = {
    perfil: null, contas: false, tab: 'hoje', tri: 3, dia: 0, turmaProf: '2ª série',
    faltasHoje: {}, chamadaSalva: false,
    dist: [{ id: 'sim', nome: 'Simulado Bernoulli', max: '12' }, { id: 'prova', nome: 'Prova', max: '15' }, { id: 'trab', nome: 'Trabalhos e atividades', max: '8' }],
    pub: null, rasc: null, pubNovo: null,
    secTurma: null, secMat: 'Todas', secTri: 3,
    novoTitulo: '', novoTexto: '', avisosExtra: [], toast: '',
    eventos: null, calAno: 2026, calMes: 11, calDia: '2026-12-14', calVista: 'mes', calTurma: 'Todas', agSeg: 'cal',
    evTipo: 'Prova', evTurma: '2ª série', evTitulo: '', evDet: ''
  };
  var toastT;
  function set(o) { for (var k in o) S[k] = o[k]; render(); }
  function aviso(msg) { clearTimeout(toastT); set({ toast: msg }); toastT = setTimeout(function () { set({ toast: '' }); }, 2600); }

  /* ---------- turmas e alunos fictícios (sempre em ordem alfabética) ---------- */
  var TURMAS = ['3ª série', '2ª série', '1ª série'];
  var T2 = '2ª série';
  var TAM = { '3ª série': 30, '2ª série': 30, '1ª série': 27 };
  var NOMES = ['Alice', 'Arthur', 'Beatriz', 'Bernardo', 'Caio', 'Cecília', 'Daniel', 'Eduarda', 'Enzo', 'Fernanda', 'Gabriel', 'Giovana', 'Guilherme', 'Helena', 'Igor', 'Isabela', 'João Pedro', 'Júlia', 'Kauã', 'Larissa', 'Laura', 'Leonardo', 'Lívia', 'Lucas', 'Luísa', 'Manuela', 'Mariana', 'Matheus', 'Miguel', 'Nicole', 'Otávio', 'Pedro', 'Rafael', 'Rafaela', 'Samuel', 'Sofia', 'Thiago', 'Valentina', 'Vinícius', 'Yasmin'];
  var SOBRENOMES = ['Almeida', 'Andrade', 'Barbosa', 'Campos', 'Cardoso', 'Carvalho', 'Duarte', 'Ferreira', 'Fonseca', 'Freitas', 'Gomes', 'Lopes', 'Machado', 'Moreira', 'Nunes', 'Oliveira', 'Pereira', 'Ramos', 'Ribeiro', 'Santos', 'Silva', 'Teixeira', 'Vieira'];
  var FIXOS = { '2ª série': ['Ana Clara Souza', 'Bruno Lima', 'Carla Mendes', 'Davi Rocha', 'Elisa Martins', 'Felipe Alves', 'Gabriela Dias', 'Heitor Costa'] };
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  var ROSTER = {};
  TURMAS.forEach(function (t, ti) {
    var usados = {}, lista = (FIXOS[t] || []).slice();
    lista.forEach(function (n) { usados[n] = 1; });
    for (var k = 0; lista.length < TAM[t]; k++) {
      var n = NOMES[Math.floor(hash(t + 'n' + k) * NOMES.length)] + ' ' + SOBRENOMES[Math.floor(hash(t + 's' + k) * SOBRENOMES.length)];
      if (!usados[n]) { usados[n] = 1; lista.push(n); }
    }
    lista.sort(function (a, b) { return a.localeCompare(b, 'pt'); });
    ROSTER[t] = lista.map(function (n, i) { return { id: n === 'Ana Clara Souza' ? 'ana' : 't' + ti + 'a' + i, nome: n }; });
  });
  var ALUNOS = ROSTER[T2].map(function (a) { return [a.id, a.nome]; });
  var MATS = ['Matemática', 'Português', 'Física', 'Química', 'Biologia', 'História', 'Geografia', 'Inglês', 'Filosofia', 'Sociologia'];
  var ABREV = { 'Matemática': 'Mat', 'Português': 'Port', 'Física': 'Fís', 'Química': 'Quí', 'Biologia': 'Bio', 'História': 'Hist', 'Geografia': 'Geo', 'Inglês': 'Ing', 'Filosofia': 'Filo', 'Sociologia': 'Soc', 'Educação Física': 'Ed. Fís' };
  var PROF = { 'Matemática': 'Marcos', 'Português': 'Helena', 'Física': 'Rui', 'Química': 'Lia', 'Biologia': 'Tânia', 'Inglês': 'Paulo', 'História': 'Célia', 'Geografia': 'Jonas', 'Filosofia': 'Sérgio', 'Sociologia': 'Sérgio', 'Educação Física': 'Bruna' };
  /* Educação Física só existe no 1º ano */
  function matsDaTurma(t) { return t === '1ª série' ? MATS.concat(['Educação Física']) : MATS; }
  /* nota fictícia, sempre a mesma para o mesmo aluno, matéria e avaliação */
  function notaGerada(aluno, m, t, i, max) {
    if (aluno.id === 'ana' && DESEMP[m]) { var aj = t === 1 ? 0.95 : t === 2 ? 1 : 1.02; return r05(Math.min(1, DESEMP[m][i] * aj) * max); }
    var base = 0.6 + hash(aluno.nome) * 0.38, x = base + (hash(aluno.nome + m) - 0.5) * 0.22 + (hash(aluno.nome + m + t + i) - 0.5) * 0.16;
    return r05(Math.max(0.15, Math.min(1, x)) * max);
  }
  /* notas de Matemática do 3º tri já publicadas (simulado e trabalhos); a prova ainda vai ser lançada */
  (function () {
    S.pub = {}; S.rasc = {};
    TURMAS.forEach(function (t) {
      S.pub[t] = { sim: {}, trab: {}, prova: {} }; S.rasc[t] = { sim: {}, trab: {}, prova: {} };
      ROSTER[t].forEach(function (a) {
        var sim = a.id === 'ana' ? 9.5 : notaGerada(a, 'Matemática', 3, 0, 12), trab = a.id === 'ana' ? 7 : notaGerada(a, 'Matemática', 3, 2, 8);
        S.pub[t].sim[a.id] = sim; S.pub[t].trab[a.id] = trab;
        S.rasc[t].sim[a.id] = fp(sim); S.rasc[t].trab[a.id] = fp(trab);
      });
    });
  })();
  var TRI_MAX = { 1: 30, 2: 35, 3: 35 };
  var DESEMP = { 'Matemática': [.8, .75, .9], 'Português': [.85, .8, .95], 'Física': [.55, .45, .6], 'Química': [.7, .75, .8], 'Biologia': [.9, .8, .95], 'História': [.9, .9, 1], 'Geografia': [.8, .7, .85], 'Inglês': [.95, .9, 1], 'Filosofia': [.85, .8, .9], 'Sociologia': [.8, .85, .9] };

  function distPadrao(t) { return t === 1 ? [['sim', 'Simulado Bernoulli', 10], ['prova', 'Prova', 12], ['trab', 'Trabalhos e atividades', 8]] : [['sim', 'Simulado Bernoulli', 12], ['prova', 'Prova', 15], ['trab', 'Trabalhos e atividades', 8]]; }
  function itensDe(m, t) {
    if (t === 3 && m === 'Matemática') return S.dist.map(function (d) { var v = (S.pub[T2][d.id] || {}).ana; return { nome: d.nome, max: num(d.max), pts: v != null ? v : null, novo: S.pubNovo === d.id }; });
    var aj = t === 1 ? 0.95 : t === 2 ? 1 : 1.02;
    return distPadrao(t).map(function (a, i) { return { nome: a[1], max: a[2], pts: (t === 3 && a[0] === 'prova') ? null : r05(Math.min(1, DESEMP[m][i] * aj) * a[2]), novo: false }; });
  }
  function resumo(m, t) {
    var it = itensDe(m, t), pts = 0, dist = 0;
    it.forEach(function (x) { if (x.pts != null) { pts += x.pts; dist += x.max; } });
    return { it: it, pts: pts, dist: dist };
  }
  function anaFaltou() { return S.chamadaSalva && !!S.faltasHoje.ana; }
  function qtdFaltas() { return Object.keys(S.faltasHoje).filter(function (k) { return S.faltasHoje[k]; }).length; }
  function distSum() { return S.dist.reduce(function (a, d) { return a + num(d.max); }, 0); }
  /* itens de um aluno qualquer numa matéria e trimestre (o que a coordenação vê) */
  function itensAluno(aluno, t, m, turma) {
    if (t === 3 && m === 'Matemática') return S.dist.map(function (d) { var v = ((S.pub[turma] || {})[d.id] || {})[aluno.id]; return { id: d.id, nome: d.nome, max: num(d.max), pts: v != null ? v : null }; });
    return distPadrao(t).map(function (a, i) { return { id: a[0], nome: a[1], max: a[2], pts: (t === 3 && a[0] === 'prova') ? null : notaGerada(aluno, m, t, i, a[2]) }; });
  }
  function somaItens(it) { var p = 0, d = 0; it.forEach(function (x) { if (x.pts != null) { p += x.pts; d += x.max; } }); return { pts: p, dist: d }; }
  function avisos() {
    return S.avisosExtra.concat([
      { tag: 'Prova', tagBg: '#FFC414', quando: 'Hoje, 07:12', titulo: 'Prova de Física na quinta', texto: 'Conteúdo: capítulos 9 e 10 do Bernoulli. Levar calculadora.' },
      { tag: 'Escola', tagBg: '#E4DEFF', quando: 'Ontem', titulo: 'Rematrícula 2027 aberta', texto: 'Procure a secretaria até o fim do mês.' }
    ]);
  }

  var IC = {
    home: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',
    notas: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    fin: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>',
    cart: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c1-2 5-2 6 0M15 10h3M15 13h3"/>',
    cham: '<path d="M9 11l2 2 4-4"/><rect x="4" y="3" width="16" height="18" rx="2"/>',
    aviso: '<path d="M4 10v4h3l6 4V6L7 10z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
    turmas: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-1a6 6 0 0 1 12 0v1"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5 5V21"/>'
  };
  function svg(k, size) { return '<svg aria-hidden="true" width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + IC[k] + '</svg>'; }

  /* ---------- telas ---------- */
  function vLogin() {
    var h = '<div class="gradey" style="flex:1;display:flex;flex-direction:column;padding:64px 24px 28px;gap:20px">' +
      '<div><div class="d" style="font-weight:800;font-size:64px;line-height:.9;letter-spacing:-2px">ATUAL</div>' +
      '<div class="d" style="font-weight:500;font-size:18px;letter-spacing:3px;text-transform:uppercase;margin-top:6px">Sistema de Ensino</div></div>' +
      '<p style="margin:8px 0 0;font-size:18px;line-height:1.4;max-width:300px">Notas, faltas, horários e avisos da escola na palma da mão.</p><div style="flex:1"></div>';
    if (!S.contas) {
      h += '<button data-a="contas" style="display:flex;align-items:center;justify-content:center;gap:12px;background:#FFFDF6;border:2px solid #151515;border-radius:16px;font-size:17px;font-weight:700;min-height:60px">' +
        '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>' +
        'Entrar com o e-mail da Atual</button>' +
        '<div style="font-size:14px;line-height:1.4;text-align:center">Só entram e-mails da escola. O app reconhece sozinho quem é aluno, professor ou coordenação.</div>';
    } else {
      var conta = function (a, ini, bg, cor, nome, det) {
        return '<button data-a="' + a + '" style="display:flex;align-items:center;gap:12px;background:transparent;border:0;border-radius:12px;padding:10px 6px;text-align:left;min-height:56px">' +
          '<span style="width:36px;height:36px;border-radius:18px;background:' + bg + ';color:' + cor + ';display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px">' + ini + '</span>' +
          '<span style="flex:1;display:flex;flex-direction:column"><span style="font-weight:700;font-size:15px">' + nome + '</span><span style="font-size:13px;color:#57534A">' + det + '</span></span></button>';
      };
      h += '<div style="background:#FFFDF6;border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:6px;box-shadow:0 12px 30px -12px rgba(21,21,21,.4)">' +
        '<div style="font-size:15px;font-weight:700;padding:0 4px 6px">Escolha uma conta da Atual</div>' +
        conta('aluno', 'AC', '#FFC414', '#151515', 'Ana Clara Souza', 'E-mail de aluna da Atual') +
        conta('prof', 'MR', '#151515', '#FFC414', 'Marcos Ribeiro', 'E-mail de professor da Atual') +
        conta('sec', 'CO', '#E4DEFF', '#151515', 'Coordenação', 'Acesso geral: coordenação e secretaria') +
        conta('fora', 'G', '#EFE9D6', '#151515', 'Conta pessoal', 'Gmail que não é da escola') +
        '<button data-a="voltar" style="background:transparent;border:0;font-size:14px;font-weight:700;color:#57534A;min-height:44px">Voltar</button></div>';
    }
    return h + '<div style="font-size:12px;text-align:center;color:#3D3A33">Protótipo com dados de demonstração</div></div>';
  }

  function vTopo() {
    var nome = { aluno: 'Ana Clara Souza', prof: 'Prof. Marcos Ribeiro', sec: 'Coordenação' }[S.perfil];
    var ini = { aluno: 'AC', prof: 'MR', sec: 'CO' }[S.perfil];
    var sub = { aluno: 'Bom dia, aluna da 2ª série', prof: 'Matemática · 3 turmas', sec: 'Atual Sistema de Ensino' }[S.perfil];
    return '<div style="display:flex;align-items:center;gap:12px;padding:max(20px,env(safe-area-inset-top)) 20px 14px;padding-top:54px;background:#FFFDF6;border-bottom:1px solid rgba(21,21,21,.12)">' +
      '<div class="d" style="width:44px;height:44px;border-radius:22px;background:#FFC414;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px">' + ini + '</div>' +
      '<div style="flex:1;min-width:0"><div style="font-size:13px;color:#57534A">' + sub + '</div><div class="d" style="font-weight:700;font-size:20px;line-height:1.2">' + nome + '</div></div>' +
      '<button data-a="sair" style="height:44px;padding:0 14px;border-radius:22px;border:1px solid rgba(21,21,21,.2);background:#FFFDF6;font-size:13px;font-weight:600">Sair</button></div>';
  }

  function vAvisosLista() {
    return avisos().map(function (av) {
      return '<div class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:4px">' +
        '<div style="display:flex;gap:8px;align-items:center"><span style="background:' + av.tagBg + ';font-size:11px;font-weight:700;padding:3px 8px;border-radius:6px">' + esc(av.tag) + '</span><span style="font-size:12px;color:#57534A">' + esc(av.quando) + '</span></div>' +
        '<div style="font-weight:700;font-size:16px">' + esc(av.titulo) + '</div>' +
        (av.texto ? '<div style="font-size:14px;line-height:1.45;color:#3D3A33">' + esc(av.texto) + '</div>' : '') + '</div>';
    }).join('');
  }

  function vHoje() {
    var soma = 0, cont = 0;
    Object.keys(DESEMP).forEach(function (m) { var r = resumo(m, 3); if (r.dist) { soma += r.pts / r.dist; cont++; } });
    var totalF = 3 + (anaFaltou() ? 1 : 0);
    var h = '';
    if (anaFaltou()) h += '<div style="background:#FDECEA;border:1px solid #F3B8B2;border-radius:16px;padding:14px 16px;font-size:15px;line-height:1.4;color:#7A1A12"><b>Falta registrada:</b> você faltou hoje. A chamada é feita uma vez por dia, no 1º horário (07:00), e vale para o dia todo.</div>';
    h += '<div style="background:#151515;color:#FFFDF6;border-radius:20px;padding:18px 18px 20px;display:flex;flex-direction:column;gap:6px">' +
      '<div style="font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#FFC414">Agora · 1º horário · 07:00</div>' +
      '<div class="d" style="font-weight:700;font-size:30px;line-height:1.1">Matemática</div><div style="font-size:14px;color:#BAB5A6">Prof. Marcos vem até a sua sala (2ª série)</div></div>' +
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">' +
      '<button data-a="tab" data-v="notas" class="card" style="padding:14px;text-align:left;display:flex;flex-direction:column;gap:4px"><span style="font-size:12px;color:#57534A;font-weight:600">Aproveitamento · 3ª etapa</span><span class="d" style="font-weight:800;font-size:30px">' + (cont ? Math.round(soma / cont * 100) + '%' : '—') + '</span></button>' +
      '<button data-a="tab" data-v="notas" class="card" style="padding:14px;text-align:left;display:flex;flex-direction:column;gap:4px"><span style="font-size:12px;color:#57534A;font-weight:600">Dias de falta na etapa</span><span class="d" style="font-weight:800;font-size:30px">' + totalF + '</span></button></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:4px"><h3 style="margin:0">Avisos</h3><span style="font-size:13px;color:#57534A">' + avisos().length + ' novos</span></div>' +
      vAvisosLista() +
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">' +
      '<a href="https://classroom.google.com" target="_blank" rel="noopener" class="card" style="text-decoration:none;color:#151515;padding:14px;font-weight:700;font-size:14px">Google Sala de Aula ↗</a>' +
      '<a href="https://www.bernoulli.com.br" target="_blank" rel="noopener" class="card" style="text-decoration:none;color:#151515;padding:14px;font-weight:700;font-size:14px">Bernoulli: material e simulados ↗</a></div>' +
      '<div style="background:#FFC414;border-radius:16px;padding:16px;display:flex;align-items:center;gap:14px"><div class="d" style="font-weight:800;font-size:40px;line-height:1">322</div><div style="font-size:14px;line-height:1.35;font-weight:600">dias para o ENEM 2027<br><span style="font-weight:400">Simulado Bernoulli na sexta</span></div></div>';
    return h;
  }

  function vNotas() {
    var tris = [1, 2, 3, 'ano'].map(function (t) {
      return '<button data-a="tri" data-v="' + t + '" style="border:0;border-radius:10px;height:44px;font-weight:700;font-size:13px;background:' + (S.tri === t ? '#FFFDF6' : 'transparent') + '">' + (t === 'ano' ? 'Ano' : t + 'ª etapa') + '</button>';
    }).join('');
    var info, cards;
    var mats = Object.keys(DESEMP);
    if (S.tri === 'ano') {
      info = 'O ano vale 100 pontos: 30 na 1ª etapa (fev a abr), 35 na 2ª (mai a ago) e 35 na 3ª (set a dez). Passa quem fizer 60.';
      cards = mats.map(function (m) {
        var rs = [1, 2, 3].map(function (t) { return resumo(m, t); });
        var tot = rs.reduce(function (a, r) { return a + r.pts; }, 0), ok = tot >= 60;
        return cardNota(m, fp(r05(tot)), '100', Math.min(100, tot), ok ? '#1D6B33' : '#151515', ok ? '#2E9E4F' : '#FFC414',
          rs.map(function (r, i) { return { txt: (i + 1) + 'ª etapa ' + fp(r05(r.pts)) + '/' + TRI_MAX[i + 1], bg: '#EFE9D6' }; }),
          ok ? 'Já passou dos 60 pontos' : 'Faltam ' + fp(r05(60 - tot)) + ' pontos para os 60');
      });
    } else {
      var t = S.tri, media = TRI_MAX[t] * 0.6;
      info = 'A ' + t + 'ª etapa vale ' + TRI_MAX[t] + ' pontos. A média é ' + fp(media) + ' (60%), marcada pela linha preta.';
      cards = mats.map(function (m) {
        var r = resumo(m, t);
        var bom = r.pts >= media || (r.dist < TRI_MAX[t] && (r.dist === 0 || r.pts / r.dist >= 0.6));
        var status = r.pts >= media ? 'Já passou da média (' + fp(media) + ')' : (r.dist < TRI_MAX[t] ? 'Faltam ' + fp(r05(media - r.pts)) + ' para a média (' + fp(media) + ')' : 'Abaixo da média (' + fp(media) + ')');
        return cardNota(m, fp(r05(r.pts)), String(TRI_MAX[t]), Math.round(r.pts / TRI_MAX[t] * 100), bom ? '#151515' : '#B42318', bom ? '#FFC414' : '#E5533D',
          r.it.map(function (x) { return { txt: x.nome + ' ' + fp(x.pts) + '/' + fp(x.max), bg: x.novo ? '#FFC414' : '#EFE9D6' }; }),
          status);
      });
    }
    return '<h2>Notas</h2><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;background:#EFE9D6;padding:4px;border-radius:14px">' + tris + '</div>' +
      '<div class="muted">' + info + '</div>' + cards.join('');
  }
  function cardNota(m, pts, max, pct, cor, barra, itens, rodape) {
    return '<div class="card" style="border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:8px">' +
      '<div style="display:flex;align-items:baseline;gap:8px"><span style="flex:1;font-weight:700;font-size:16px">' + esc(m) + '</span><span class="d" style="font-weight:800;font-size:22px;color:' + cor + '">' + pts + '</span><span style="font-size:13px;color:#57534A">de ' + max + '</span></div>' +
      '<div style="height:8px;border-radius:4px;background:#EFE9D6;position:relative;overflow:hidden"><div style="position:absolute;left:0;top:0;bottom:0;width:' + Math.max(0, Math.min(100, pct)) + '%;background:' + barra + ';border-radius:4px"></div><div style="position:absolute;left:60%;top:0;bottom:0;width:2px;background:#151515"></div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px">' + itens.map(function (it) { return '<span style="font-size:12px;padding:3px 8px;border-radius:6px;background:' + it.bg + '">' + esc(it.txt) + '</span>'; }).join('') + '</div>' +
      '<div style="font-size:12px;color:#57534A">' + esc(rodape) + '</div></div>';
  }

  function vAgenda() {
    var seg = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#151515;padding:4px;border-radius:14px">' + [['cal', 'Calendário'], ['hor', 'Horários']].map(function (o) { var on = S.agSeg === o[0]; return '<button data-a="agSeg" data-v="' + o[0] + '" style="border:0;border-radius:10px;height:44px;font-weight:700;font-size:14px;background:' + (on ? '#FFC414' : 'transparent') + ';color:' + (on ? '#151515' : '#FFFDF6') + '">' + o[1] + '</button>'; }).join('') + '</div>';
    return '<h2>Agenda</h2>' + seg + (S.agSeg === 'cal' ? vCalendario() : vHorarios());
  }
  function vHorarios() {
    var grade = [['Matemática', 'Português', 'Física', 'Química', 'Biologia', 'Inglês'], ['Português', 'Matemática', 'História', 'Geografia', 'Filosofia', 'Física'], ['Química', 'Biologia', 'Matemática', 'Português', 'Inglês', 'História'], ['Física', 'Sociologia', 'Geografia', 'Matemática', 'Biologia', 'Química'], ['Português', 'História', 'Matemática', 'Inglês', 'Geografia', 'Filosofia']];
    var profs = { 'Matemática': 'Marcos', 'Português': 'Helena', 'Física': 'Rui', 'Química': 'Lia', 'Biologia': 'Tânia', 'Inglês': 'Paulo', 'História': 'Célia', 'Geografia': 'Jonas', 'Filosofia': 'Sérgio', 'Sociologia': 'Sérgio' };
    var horas = ['07:00', '07:50', '08:40', '09:50', '10:40', '11:30'];
    var aulas = grade[S.dia].map(function (m, i) { return { hora: horas[i], m: m, p: 'Prof. ' + profs[m], bg: i === 0 && S.dia === 0 ? '#FFF5D1' : '#FFFDF6' }; });
    aulas.splice(3, 0, { hora: '09:30', m: 'Intervalo', p: '', bg: '#EFE9D6' });
    var dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'].map(function (l, i) {
      var on = S.dia === i;
      return '<button data-a="dia" data-v="' + i + '" style="height:52px;border-radius:12px;border:1px solid rgba(21,21,21,.16);font-weight:700;font-size:14px;background:' + (on ? '#151515' : '#FFFDF6') + ';color:' + (on ? '#FFFDF6' : '#151515') + '">' + l + '</button>';
    }).join('');
    return '<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px">' + dias + '</div>' +
      aulas.map(function (a) { return '<div style="display:flex;gap:12px;align-items:center;background:' + a.bg + ';border:1px solid rgba(21,21,21,.12);border-radius:12px;padding:10px 14px"><span class="d" style="font-weight:700;font-size:15px;width:48px">' + a.hora + '</span><span style="flex:1;font-size:15px;font-weight:600">' + a.m + '</span><span style="font-size:12px;color:#57534A">' + a.p + '</span></div>'; }).join('') +
      '';
  }

  /* ---------- calendário escolar (provas e compromissos do ano) ---------- */
  var HOJE = '2026-12-14';
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var TIPOS = {
    Prova: { cor: '#E5533D', bg: '#FDECEA' }, Trabalho: { cor: '#3E6FE0', bg: '#E3ECFD' }, 'Recuperação': { cor: '#B4561B', bg: '#FCEBDD' },
    Simulado: { cor: '#C79100', bg: '#FFF2C7' }, Escola: { cor: '#7A5BE0', bg: '#ECE6FF' }, Feriado: { cor: '#2E9E4F', bg: '#E3F4E6' }
  };
  var TODAS = 'Escola toda';
  function ev(data, tipo, titulo, turma, det, por) { return { id: 'e' + data + titulo.length + (turma || '').length, data: data, tipo: tipo, titulo: titulo, turma: turma || TODAS, det: det || '', por: por || 'Coordenação' }; }
  var EVENTOS0 = [
    ev('2026-12-15', 'Trabalho', 'Trabalho de Química', '1ª série', 'Entrega do relatório do laboratório', 'Lia'),
    ev('2026-12-16', 'Prova', 'Prova de Matemática', '3ª série', 'Funções e logaritmos', 'Marcos'),
    ev('2026-12-17', 'Prova', 'Prova de Física', '2ª série', 'Capítulos 9 e 10 do Bernoulli. Levar calculadora.', 'Rui'),
    ev('2026-12-17', 'Prova', 'Prova de Português', '1ª série', 'Interpretação de texto', 'Helena'),
    ev('2026-12-18', 'Simulado', 'Simulado Bernoulli', TODAS, 'Manhã toda, no auditório'),
    ev('2026-12-21', 'Recuperação', 'Recuperação da 3ª etapa', TODAS, 'Para quem ficou abaixo da média'),
    ev('2026-12-22', 'Escola', 'Fim da 3ª etapa', TODAS, 'Boletins no app'),
    ev('2026-12-23', 'Escola', 'Formatura da 3ª série', '3ª série', '19h, no salão da escola'),
    ev('2026-12-25', 'Feriado', 'Natal', TODAS),
    ev('2027-01-01', 'Feriado', 'Confraternização Universal', TODAS),
    ev('2027-01-11', 'Escola', 'Rematrícula até hoje', TODAS, 'Na secretaria'),
    ev('2027-01-28', 'Escola', 'Reunião pedagógica', TODAS, 'Só professores'),
    ev('2027-02-01', 'Escola', 'Início das aulas', TODAS),
    ev('2027-02-08', 'Feriado', 'Carnaval (sem aula)', TODAS),
    ev('2027-02-09', 'Feriado', 'Carnaval (sem aula)', TODAS),
    ev('2027-03-12', 'Simulado', '1º Simulado Bernoulli', TODAS),
    ev('2027-03-26', 'Feriado', 'Sexta-feira Santa', TODAS),
    ev('2027-04-21', 'Feriado', 'Tiradentes', TODAS),
    ev('2027-04-30', 'Escola', 'Fim da 1ª etapa', TODAS),
    ev('2027-05-08', 'Escola', 'Reunião de pais', TODAS, 'Sábado, 9h'),
    ev('2027-05-27', 'Feriado', 'Corpus Christi', TODAS),
    ev('2027-06-19', 'Escola', 'Festa junina', TODAS),
    ev('2027-07-12', 'Escola', 'Início do recesso de julho', TODAS, 'Volta dia 26'),
    ev('2027-08-31', 'Escola', 'Fim da 2ª etapa', TODAS),
    ev('2027-09-07', 'Feriado', 'Independência', TODAS),
    ev('2027-10-12', 'Feriado', 'Nossa Senhora Aparecida', TODAS),
    ev('2027-11-02', 'Feriado', 'Finados', TODAS),
    ev('2027-11-15', 'Feriado', 'Proclamação da República', TODAS),
    ev('2027-11-20', 'Feriado', 'Consciência Negra', TODAS),
    ev('2027-12-17', 'Escola', 'Fim do ano letivo', TODAS)
  ];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function chave(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
  function dataLonga(k) { var p = k.split('-'); return +p[2] + ' de ' + MESES[+p[1] - 1]; }
  function diaSemana(k) { var p = k.split('-'); return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; }
  function eventosVisiveis() {
    var todos = S.eventos.slice().sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
    if (S.perfil === 'aluno') return todos.filter(function (e) { return e.turma === TODAS || e.turma === T2; });
    if (S.perfil === 'prof') return todos.filter(function (e) { return e.turma === TODAS || TURMAS.indexOf(e.turma) >= 0; });
    return todos.filter(function (e) { return S.calTurma === 'Todas' || e.turma === TODAS || e.turma === S.calTurma; });
  }
  function cartaoEvento(e, podeApagar) {
    var tp = TIPOS[e.tipo] || TIPOS.Escola, p = e.data.split('-');
    return '<div class="card" style="border-radius:14px;display:flex;gap:12px;align-items:center;padding:10px 12px;border-left:5px solid ' + tp.cor + '">' +
      '<div style="width:46px;text-align:center;flex:none"><div class="d" style="font-weight:800;font-size:22px;line-height:1">' + +p[2] + '</div><div style="font-size:11px;font-weight:700;text-transform:uppercase">' + MESES[+p[1] - 1].slice(0, 3) + ' · ' + diaSemana(e.data) + '</div></div>' +
      '<div style="flex:1;min-width:0"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="font-size:11px;font-weight:700;padding:2px 7px;border-radius:6px;background:' + tp.bg + ';color:' + tp.cor + '">' + esc(e.tipo) + '</span><span style="font-size:12px;color:#57534A">' + esc(e.turma) + '</span></div>' +
      '<div style="font-weight:700;font-size:15px;margin-top:2px">' + esc(e.titulo) + '</div>' + (e.det ? '<div style="font-size:13px;color:#57534A;line-height:1.35">' + esc(e.det) + '</div>' : '') +
      (S.perfil !== 'aluno' ? '<div style="font-size:11px;color:#8A8575;margin-top:2px">Marcado por ' + (e.por === 'Coordenação' ? 'Coordenação' : 'Prof. ' + esc(e.por)) + '</div>' : '') + '</div>' +
      (podeApagar ? '<button data-a="apagarEv" data-v="' + esc(e.id) + '" aria-label="Apagar ' + esc(e.titulo) + '" style="width:40px;height:40px;border-radius:10px;border:1px solid rgba(21,21,21,.2);background:#FFFDF6;font-size:18px;flex:none">×</button>' : '') + '</div>';
  }
  function podeApagar(e) { return S.perfil === 'sec' || (S.perfil === 'prof' && e.por === 'Marcos'); }
  function vCalendario() {
    var evs = eventosVisiveis(), y = S.calAno, m = S.calMes, porDia = {};
    evs.forEach(function (e) { (porDia[e.data] = porDia[e.data] || []).push(e); });
    var h = '';
    if (S.perfil === 'sec') h += '<div class="rolar">' + ['Todas'].concat(TURMAS).map(function (t) { return '<button class="chip' + (S.calTurma === t ? ' on' : '') + '" data-a="calTurma" data-v="' + t + '">' + (t === 'Todas' ? 'Todas as turmas' : t) + '</button>'; }).join('') + '</div>';
    h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#EFE9D6;padding:4px;border-radius:14px">' +
      [['mes', 'Mês'], ['ano', 'Ano inteiro']].map(function (o) { return '<button data-a="calVista" data-v="' + o[0] + '" style="border:0;border-radius:10px;height:40px;font-weight:700;font-size:13px;background:' + (S.calVista === o[0] ? '#FFFDF6' : 'transparent') + '">' + o[1] + '</button>'; }).join('') + '</div>';
    if (S.calVista === 'ano') {
      var mesAtual = '';
      h += evs.filter(function (e) { return e.data >= '2026-12-01'; }).map(function (e) {
        var mk = e.data.slice(0, 7), tit = '';
        if (mk !== mesAtual) { mesAtual = mk; tit = '<h3 style="text-transform:capitalize">' + MESES[+mk.slice(5) - 1] + ' ' + mk.slice(0, 4) + '</h3>'; }
        return tit + cartaoEvento(e, podeApagar(e));
      }).join('');
      return h;
    }
    var primeiro = new Date(y, m, 1).getDay(), dias = new Date(y, m + 1, 0).getDate(), cels = '';
    for (var i = 0; i < primeiro; i++) cels += '<span></span>';
    for (var d = 1; d <= dias; d++) {
      var k = chave(y, m, d), es = porDia[k] || [], sel = S.calDia === k, hoje = k === HOJE;
      var pontos = es.slice(0, 3).map(function (e) { return '<i style="background:' + (TIPOS[e.tipo] || TIPOS.Escola).cor + '"></i>'; }).join('');
      cels += '<button data-a="calDia" data-v="' + k + '" class="cdia' + (sel ? ' sel' : '') + (hoje ? ' hoje' : '') + '" aria-label="' + d + ' de ' + MESES[m] + (es.length ? ', ' + es.length + (es.length === 1 ? ' compromisso' : ' compromissos') : '') + '"><span>' + d + '</span><b>' + pontos + '</b></button>';
    }
    h += '<div class="card" style="padding:12px"><div style="display:flex;align-items:center;margin-bottom:8px"><button data-a="calNav" data-v="-1" aria-label="Mês anterior" class="cnav">‹</button><span class="d" style="flex:1;text-align:center;font-weight:700;font-size:18px;text-transform:capitalize">' + MESES[m] + ' ' + y + '</span><button data-a="calNav" data-v="1" aria-label="Próximo mês" class="cnav">›</button></div>' +
      '<div class="cgrade">' + ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(function (l) { return '<em>' + l + '</em>'; }).join('') + cels + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;font-size:11px;color:#57534A">' + Object.keys(TIPOS).map(function (t) { return '<span style="display:flex;align-items:center;gap:4px"><i style="width:8px;height:8px;border-radius:4px;background:' + TIPOS[t].cor + ';display:inline-block"></i>' + t + '</span>'; }).join('') + '</div></div>';
    var doDia = porDia[S.calDia] || [];
    h += '<h3>' + dataLonga(S.calDia) + ' · ' + diaSemana(S.calDia) + '</h3>' + (doDia.length ? doDia.map(function (e) { return cartaoEvento(e, podeApagar(e)); }).join('') : '<div class="muted">Nada marcado neste dia.</div>');
    if (S.perfil !== 'aluno') h += vNovoEvento(doDia);
    var prox = evs.filter(function (e) { return e.data >= HOJE && (e.tipo === 'Prova' || e.tipo === 'Simulado' || e.tipo === 'Trabalho' || e.tipo === 'Recuperação'); }).slice(0, 5);
    h += '<h3>Próximas provas</h3>' + prox.map(function (e) { return cartaoEvento(e, false); }).join('');
    return h;
  }
  function vNovoEvento(doDia) {
    var prof = S.perfil === 'prof', tipos = prof ? ['Prova', 'Trabalho', 'Recuperação'] : ['Escola', 'Feriado', 'Simulado', 'Prova'];
    var turmas = prof ? TURMAS : [TODAS].concat(TURMAS);
    if (turmas.indexOf(S.evTurma) < 0) S.evTurma = turmas[0];
    if (tipos.indexOf(S.evTipo) < 0) S.evTipo = tipos[0];
    var choque = doDia.filter(function (e) { return (e.tipo === 'Prova' || e.tipo === 'Simulado') && (e.turma === S.evTurma || e.turma === TODAS || S.evTurma === TODAS); });
    return '<div class="card" style="padding:14px;display:flex;flex-direction:column;gap:10px;background:#FFF8E1">' +
      '<div style="font-weight:700;font-size:16px">' + (prof ? 'Marcar prova ou trabalho' : 'Marcar compromisso') + ' em ' + dataLonga(S.calDia) + '</div>' +
      '<div class="muted" style="font-size:12px">Toque em outro dia no calendário para mudar a data.' + (prof ? ' Você marca só para Matemática.' : '') + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px">' + tipos.map(function (t) { return '<button class="chip' + (S.evTipo === t ? ' on' : '') + '" data-a="evTipo" data-v="' + t + '">' + t + '</button>'; }).join('') + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px">' + turmas.map(function (t) { return '<button class="chip' + (S.evTurma === t ? ' on' : '') + '" data-a="evTurma" data-v="' + t + '">' + t + '</button>'; }).join('') + '</div>' +
      (prof ? '' : '<input class="campo" aria-label="Título" data-in="evTitulo" maxlength="60" placeholder="Título (ex.: Reunião de pais)" value="' + esc(S.evTitulo) + '">') +
      '<input class="campo" aria-label="Conteúdo ou detalhes" data-in="evDet" maxlength="120" placeholder="' + (prof ? 'Conteúdo (ex.: capítulos 9 e 10)' : 'Detalhes (opcional)') + '" value="' + esc(S.evDet) + '">' +
      (choque.length ? '<div style="background:#FDECEA;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.35;color:#7A1A12"><b>Atenção:</b> ' + esc(S.evTurma) + ' já tem ' + esc(choque[0].titulo) + ' neste dia.</div>' : '') +
      '<button class="btn" data-a="salvarEv">Marcar e avisar ' + (S.evTurma === TODAS ? 'a escola' : 'a ' + esc(S.evTurma)) + '</button></div>';
  }
  S.eventos = EVENTOS0.slice();
  function vCalProf() { return '<h2>Calendário escolar</h2>' + vCalendario(); }

  var QR = (function () {
    var seed = 7, out = [];
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function box(r, c, r0, c0) { var y = r - r0, x = c - c0; if (y < 0 || x < 0 || y > 6 || x > 6) return null; return y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4); }
    for (var r = 0; r < 21; r++) for (var c = 0; c < 21; c++) {
      var f = box(r, c, 0, 0); if (f == null) f = box(r, c, 0, 14); if (f == null) f = box(r, c, 14, 0);
      var on = f != null ? f : rnd() > 0.52;
      out.push('<div style="width:7px;height:7px;background:' + (on ? '#151515' : '#FFFDF6') + '"></div>');
    }
    return out.join('');
  })();
  function vCart() {
    return '<h2>Carteirinha</h2><div style="background:#151515;color:#FFFDF6;border-radius:22px;padding:20px;display:flex;flex-direction:column;gap:16px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><span class="d" style="font-weight:800;font-size:26px;color:#FFC414">ATUAL</span><span style="font-size:12px;color:#BAB5A6">Estudante · 2026</span></div>' +
      '<div style="display:flex;gap:16px;align-items:center"><div style="width:84px;height:104px;border-radius:12px;background:#2A271C;color:#BAB5A6;font-size:11px;display:flex;align-items:center;justify-content:center;text-align:center">Foto do aluno</div>' +
      '<div style="display:flex;flex-direction:column;gap:4px"><div class="d" style="font-weight:700;font-size:22px;line-height:1.1">Ana Clara Souza</div><div style="font-size:14px;color:#BAB5A6">2ª série · Ensino Médio</div><div style="font-size:14px;color:#BAB5A6">Matrícula 2026-0142</div></div></div>' +
      '<div role="img" aria-label="Código QR da carteirinha" style="background:#FFFDF6;border-radius:14px;padding:14px;align-self:center;display:grid;grid-template-columns:repeat(21,7px)">' + QR + '</div>' +
      '<div style="font-size:12px;color:#BAB5A6;text-align:center">Mostre este código na portaria e em eventos</div></div>';
  }

  function vProfHoje() {
    var aulas = [['07:00 · 1º horário', '2ª série', S.chamadaSalva ? 'Chamada do dia feita' : 'Chamada do dia', S.chamadaSalva ? '#E3F4E6' : '#FFC414'], ['09:50', '3ª série', 'Depois', '#EFE9D6'], ['11:30', '1ª série', 'Depois', '#EFE9D6']];
    return '<h2>Suas aulas hoje</h2>' + aulas.map(function (a) {
      return '<div class="card" style="padding:14px 16px;display:flex;align-items:center;gap:12px"><div style="flex:1"><div style="font-size:13px;color:#57534A">' + a[0] + '</div><div style="font-weight:700;font-size:17px">' + a[1] + '</div></div><span style="font-size:12px;font-weight:700;padding:4px 10px;border-radius:20px;background:' + a[3] + '">' + a[2] + '</span></div>';
    }).join('') + '<div class="muted" style="font-size:13px">A chamada é uma vez por dia e fica com o professor do 1º horário. Hoje, na 2ª série, é você.</div><button class="btn" data-a="tab" data-v="chamada">Fazer a chamada do dia da 2ª série</button><button class="btn2" data-a="tab" data-v="lancar">Lançar notas</button>';
  }

  function vChamada() {
    return '<h2>Chamada do dia · 2ª série</h2><div class="muted">Você dá o 1º horário (07:00), então a chamada de hoje é sua. Ela vale para o dia todo e já aparece para os outros professores e a coordenação. Toque em quem faltou.</div>' +
      '<div style="background:#EFE9D6;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.35">3ª série e 1ª série: hoje a chamada é da Prof. Helena e da Prof. Lia, que dão o 1º horário lá.</div>' +
      ALUNOS.map(function (a) {
        var f = !!S.faltasHoje[a[0]];
        return '<button data-a="falta" data-v="' + a[0] + '" aria-pressed="' + f + '" style="display:flex;align-items:center;gap:12px;background:' + (f ? '#FDECEA' : '#FFFDF6') + ';border:1px solid ' + (f ? '#F3B8B2' : 'rgba(21,21,21,.12)') + ';border-radius:14px;padding:10px 14px;min-height:52px;text-align:left">' +
          '<span style="width:34px;height:34px;border-radius:17px;background:#EFE9D6;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700">' + a[1].split(' ').map(function (x) { return x[0]; }).join('').slice(0, 2) + '</span>' +
          '<span style="flex:1;font-size:16px;font-weight:600">' + a[1] + '</span><span style="font-size:13px;font-weight:700;color:' + (f ? '#B42318' : '#1D6B33') + '">' + (f ? 'Falta' : 'Presente') + '</span></button>';
      }).join('') + '<button class="btn" data-a="salvarChamada">Salvar chamada (' + qtdFaltas() + ' faltas)</button>';
  }

  function celNota(v, max) { return v === '' || v == null ? '' : (num(v) > max || num(v) < 0 ? ' ruim' : ''); }
  function vLancar() {
    var ds = distSum(), ok = ds === 35, t = S.turmaProf, rasc = S.rasc[t];
    var turmas = TURMAS.map(function (x) { return '<button class="chip' + (t === x ? ' on' : '') + '" data-a="turma" data-v="' + x + '">' + x + '</button>'; }).join('');
    var cab = '<tr><th scope="col">Aluno</th>' + S.dist.map(function (d) { return '<th scope="col">' + esc(d.nome || 'Sem nome') + '<span>' + fp(num(d.max)) + ' pts' + (d.id === 'sim' ? ' · travada' : '') + '</span></th>'; }).join('') + '<th scope="col">Total<span>35 pts</span></th></tr>';
    var linhas = ROSTER[t].map(function (a, i) {
      var tot = 0, tem = false;
      var cels = S.dist.map(function (d) {
        var v = (rasc[d.id] || {})[a.id]; if (v == null) v = '';
        if (v !== '') { tot += num(v); tem = true; }
        if (d.id === 'sim') return '<td class="trava" title="Lançado pela coordenação">' + (v === '' ? '—' : esc(v)) + '</td>';
        return '<td><input class="cel' + celNota(v, num(d.max)) + '" inputmode="decimal" aria-label="' + esc(d.nome) + ' de ' + esc(a.nome) + '" data-in="cel" data-v="' + esc(d.id) + '|' + a.id + '" value="' + esc(v) + '" placeholder="—"></td>';
      }).join('');
      return '<tr><th scope="row"><span class="n">' + (i + 1) + '</span>' + esc(a.nome) + '</th>' + cels + '<td class="tot' + (tem && tot < 21 ? ' baixo' : '') + '">' + (tem ? fp(r05(tot)) : '—') + '</td></tr>';
    }).join('');
    return '<h2>Lançar notas</h2><div class="muted">Matemática · 3ª etapa (set a dez). Escolha a turma:</div><div style="display:flex;flex-wrap:wrap;gap:6px">' + turmas + '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;background:#EFE9D6;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.35"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#151515" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span>Você só vê as turmas em que dá Matemática. As outras matérias ficam bloqueadas.</span></div>' +
      '<details class="card" style="padding:12px 14px"' + (ok ? '' : ' open') + '><summary style="display:flex;align-items:center;gap:8px;cursor:pointer;min-height:32px"><span style="flex:1;font-weight:700;font-size:15px">Distribuição dos 35 pontos</span><span style="font-size:12px;font-weight:700;padding:4px 10px;border-radius:20px;background:' + (ok ? '#E3F4E6' : '#FDECEA') + ';color:' + (ok ? '#1D6B33' : '#B42318') + '">' + fp(ds) + ' de 35</span></summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">' +
      S.dist.map(function (d) {
        return '<div style="display:flex;gap:8px;align-items:center"><input class="campo" aria-label="Nome da avaliação" data-in="distNome" data-v="' + esc(d.id) + '" value="' + esc(d.nome) + '" style="flex:1;min-width:0">' +
          '<input class="campo" aria-label="Pontos" inputmode="decimal" data-in="distMax" data-v="' + esc(d.id) + '" value="' + esc(d.max) + '" style="width:56px;text-align:center;font-weight:700">' +
          (d.id === 'sim' ? '<span title="O simulado é lançado pela coordenação" style="width:44px;text-align:center;font-size:16px" aria-label="Travada">🔒</span></div>' : '<button data-a="remover" data-v="' + esc(d.id) + '" aria-label="Remover avaliação" style="width:44px;height:44px;border-radius:10px;border:1px solid rgba(21,21,21,.2);background:#FFFDF6;font-size:18px">×</button></div>');
      }).join('') +
      '<button data-a="addAval" style="height:44px;border-radius:10px;border:1px dashed rgba(21,21,21,.4);background:transparent;font-weight:700;font-size:14px">+ Adicionar avaliação</button><div class="muted" style="font-size:12px">Vale para as suas 3 turmas.</div></div></details>' +
      '<div class="muted" style="font-size:13px">Alunos em ordem alfabética. Toque na célula, digite a nota e aperte Enter para ir ao próximo aluno. Nota maior que o valor da atividade fica em vermelho. O simulado vem travado: quem lança é a coordenação, como no Práxis.</div>' +
      '<div class="planilha"><table><thead>' + cab + '</thead><tbody>' + linhas + '</tbody></table></div>' +
      '<button class="btn" data-a="publicarNotas">Publicar notas da ' + t + '</button>';
  }

  function vNovoAviso() {
    var para = S.perfil === 'sec' ? 'Mensagem para toda a escola (alunos e professores)' : 'Mensagem para a 2ª série';
    return '<h2>Novo aviso</h2><label for="aviso-titulo" style="font-size:13px;font-weight:700">Título</label>' +
      '<input class="campo" id="aviso-titulo" data-in="titulo" value="' + esc(S.novoTitulo) + '" maxlength="80" style="height:48px;padding:0 14px">' +
      '<label for="aviso-texto" style="font-size:13px;font-weight:700">' + para + '</label>' +
      '<textarea class="campo" id="aviso-texto" data-in="texto" rows="4" maxlength="500" style="height:auto;padding:12px 14px;line-height:1.4;resize:none">' + esc(S.novoTexto) + '</textarea>' +
      '<button class="btn" data-a="publicarAviso">Enviar aviso com notificação</button><h3>Enviados</h3>' +
      avisos().map(function (av) { return '<div class="card" style="border-radius:14px;padding:12px 14px"><div style="font-weight:700;font-size:15px">' + esc(av.titulo) + '</div><div style="font-size:13px;color:#57534A">' + esc(av.quando) + '</div></div>'; }).join('');
  }

  function vPainel() {
    var q = qtdFaltas(), ds = distSum();
    var kpis = [
      ['Alunos', '90', '3 turmas · 18 professores', 'turmas', '#FFFDF6', '#151515'],
      ['Presença hoje', S.chamadaSalva ? Math.round((90 - q - 3) / 90 * 100) + '%' : '97%', (S.chamadaSalva ? q + 3 : 3) + ' faltas até agora', 'turmas', '#FFFDF6', '#151515'],
      ['Chamadas do dia', (S.chamadaSalva ? 3 : 2) + ' de 3', 'turmas (1º horário)', 'turmas', '#FFFDF6', '#151515'],
      ['Mensalidades de jan.', '61 de 90', 'pagas · 29 em aberto', 'sfin', '#FFF5D1', '#151515'],
      ['Abaixo da média', String(TURMAS.reduce(function (a, t) { return a + abaixoNaTurma(t); }, 0)), 'alunos em alguma matéria', 'turmas', '#FFFDF6', '#151515'],
      ['Avisos enviados', String(avisos().length), 'nesta semana', 'avisos', '#151515', '#FFFDF6']
    ];
    var alertas = [];
    if (anaFaltou()) alertas.push(['#E5533D', 'Ana Clara Souza faltou hoje', '2ª série · chamada do dia, feita no 1º horário pelo Prof. Marcos.']);
    if (ds !== 35) alertas.push(['#E5533D', 'Distribuição de pontos incompleta', 'Matemática 2ª série soma ' + fp(ds) + ' de 35 pontos na 3ª etapa.']);
    var fis = ROSTER[T2].filter(function (al) { var r = somaItens(itensAluno(al, 3, 'Física', T2)); return r.dist && r.pts < r.dist * 0.6; }).length;
    alertas.push(['#FFC414', 'Física 2ª série: ' + fis + (fis === 1 ? ' aluno abaixo' : ' alunos abaixo') + ' da média', 'Média da 3ª etapa é 21 de 35.'], ['#FFC414', '3 professores sem notas da Prova lançadas', 'Física, Química e Geografia · fim da etapa dia 22.'], ['#57534A', 'Rematrícula 2027', '34 de 90 famílias já confirmaram.']);
    return '<h2>Visão geral</h2><div class="muted">Hoje, segunda · 3ª etapa</div><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">' +
      kpis.map(function (k) { return '<button data-a="tab" data-v="' + k[3] + '" style="background:' + k[4] + ';color:' + k[5] + ';border:1px solid rgba(21,21,21,.14);border-radius:16px;padding:12px 14px;text-align:left;display:flex;flex-direction:column;gap:2px;min-height:88px"><span style="font-size:12px;font-weight:600;opacity:.8">' + k[0] + '</span><span class="d" style="font-weight:800;font-size:28px;line-height:1.1">' + k[1] + '</span><span style="font-size:12px;opacity:.8">' + k[2] + '</span></button>'; }).join('') +
      '</div><h3>Precisa de atenção</h3>' +
      alertas.map(function (a) { return '<div class="card" style="border-radius:14px;display:flex;gap:12px;align-items:flex-start;padding:12px 14px"><span style="width:10px;height:10px;border-radius:5px;margin-top:6px;background:' + a[0] + ';flex:none"></span><div style="flex:1"><div style="font-weight:700;font-size:15px">' + esc(a[1]) + '</div><div style="font-size:13px;color:#57534A;line-height:1.4">' + esc(a[2]) + '</div></div></div>'; }).join('');
  }

  function abaixoNaTurma(t) { return ROSTER[t].filter(function (a) { return matsDaTurma(t).some(function (m) { var r = somaItens(itensAluno(a, 3, m, t)); return r.dist && r.pts < r.dist * 0.6; }); }).length; }
  function vTurmas() {
    if (S.secTurma) return vTurmaPlanilha();
    var q = qtdFaltas();
    var info = {
      '3ª série': ['96%', 'Feita', 'Simulado Bernoulli na sexta'],
      '2ª série': [S.chamadaSalva ? Math.round((30 - q) / 30 * 100) + '%' : '—', S.chamadaSalva ? 'Feita' : 'Pendente', S.chamadaSalva ? 'Chamada do dia feita pelo Prof. Marcos (1º horário)' : 'Chamada do dia ainda não feita'],
      '1ª série': ['97%', 'Feita', 'Próxima aula: Português, 09:50']
    };
    var box = function (l, v) { return '<div style="background:#EFE9D6;border-radius:10px;padding:8px"><div style="font-size:11px;font-weight:600">' + l + '</div><div style="font-weight:800;font-size:17px">' + v + '</div></div>'; };
    return '<h2>Turmas</h2><div class="muted">Toque numa turma para ver as notas de cada aluno em cada matéria.</div>' + TURMAS.map(function (t) {
      var abaixo = abaixoNaTurma(t);
      return '<button data-a="abrirTurma" data-v="' + t + '" class="card" style="padding:14px;display:flex;flex-direction:column;gap:10px;text-align:left;width:100%"><span style="display:flex;align-items:baseline;gap:8px;width:100%"><span class="d" style="flex:1;font-weight:700;font-size:20px">' + t + '</span><span style="font-size:13px;color:#57534A">' + ROSTER[t].length + ' alunos ›</span></span>' +
        '<span style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%">' + box('Presença hoje', info[t][0]) + box('Abaixo da média', abaixo) + box('Chamada do dia', info[t][1]) + '</span><span style="font-size:13px;color:#57534A">' + info[t][2] + '</span></button>';
    }).join('');
  }
  function vTurmaPlanilha() {
    var t = S.secTurma, m = S.secMat, tri = S.secTri, max = TRI_MAX[tri], alunos = ROSTER[t];
    var mats = ['Todas'].concat(matsDaTurma(t)).map(function (x) { return '<button class="chip' + (m === x ? ' on' : '') + '" data-a="secMat" data-v="' + x + '">' + (x === 'Todas' ? 'Todas as matérias' : x) + '</button>'; }).join('');
    var tris = [1, 2, 3].map(function (x) { return '<button class="chip' + (tri === x ? ' on' : '') + '" data-a="secTri" data-v="' + x + '">' + x + 'ª etapa</button>'; }).join('');
    var cab, linhas, rodape, abaixo = 0;
    function celTot(r) { if (!r.dist) return '<td class="tot">—</td>'; var b = r.pts < r.dist * 0.6; return '<td class="tot' + (b ? ' baixo' : '') + '">' + fp(r05(r.pts)) + '</td>'; }
    if (m === 'Todas') {
      cab = '<tr><th scope="col">Aluno</th>' + matsDaTurma(t).map(function (x) { return '<th scope="col" title="' + x + '">' + ABREV[x] + '</th>'; }).join('') + '</tr>';
      var somaM = {}; matsDaTurma(t).forEach(function (x) { somaM[x] = 0; });
      linhas = alunos.map(function (a, i) {
        var algum = false;
        var cels = matsDaTurma(t).map(function (x) { var r = somaItens(itensAluno(a, tri, x, t)); somaM[x] += r.pts; if (r.dist && r.pts < r.dist * 0.6) algum = true; return celTot(r); }).join('');
        if (algum) abaixo++;
        return '<tr><th scope="row"><span class="n">' + (i + 1) + '</span>' + esc(a.nome) + '</th>' + cels + '</tr>';
      }).join('');
      rodape = '<tr><th scope="row">Média da turma</th>' + matsDaTurma(t).map(function (x) { return '<td class="tot">' + fp(r05(somaM[x] / alunos.length)) + '</td>'; }).join('') + '</tr>';
    } else {
      var it0 = itensAluno(alunos[0], tri, m, t);
      cab = '<tr><th scope="col">Aluno</th>' + it0.map(function (x) { return '<th scope="col">' + esc(x.nome) + '<span>' + fp(x.max) + ' pts</span></th>'; }).join('') + '<th scope="col">Total<span>' + max + ' pts</span></th></tr>';
      var somaA = it0.map(function () { return 0; }), somaT = 0;
      linhas = alunos.map(function (a, i) {
        var it = itensAluno(a, tri, m, t), r = somaItens(it);
        somaT += r.pts; if (r.dist && r.pts < r.dist * 0.6) abaixo++;
        return '<tr><th scope="row"><span class="n">' + (i + 1) + '</span>' + esc(a.nome) + '</th>' + it.map(function (x, j) { somaA[j] += x.pts || 0; return '<td>' + (x.pts == null ? '<span class="vazio">—</span>' : fp(x.pts)) + '</td>'; }).join('') + celTot(r) + '</tr>';
      }).join('');
      rodape = '<tr><th scope="row">Média da turma</th>' + it0.map(function (x, j) { return '<td>' + (x.pts == null && somaA[j] === 0 ? '—' : fp(r05(somaA[j] / alunos.length))) + '</td>'; }).join('') + '<td class="tot">' + fp(r05(somaT / alunos.length)) + '</td></tr>';
    }
    var legenda = m === 'Todas' ? 'Pontos de cada matéria na ' + tri + 'ª etapa (vale ' + max + '). Vermelho: abaixo de 60% do que já foi lançado.' : 'Prof. ' + PROF[m] + ' · ' + tri + 'ª etapa vale ' + max + ' pontos, média ' + fp(max * 0.6) + '. "—" é nota ainda não lançada.';
    return '<button data-a="fecharTurma" style="align-self:flex-start;border:0;background:transparent;font-weight:700;font-size:15px;min-height:44px;padding:0">‹ Turmas</button>' +
      '<div style="display:flex;align-items:baseline;gap:8px"><h2 style="flex:1">' + t + '</h2><span style="font-size:13px;color:#57534A">' + alunos.length + ' alunos</span></div>' +
      '<div class="rolar">' + mats + '</div><div style="display:flex;gap:6px">' + tris + '</div>' +
      '<div class="muted" style="font-size:13px">' + legenda + '</div>' +
      '<div class="planilha"><table><thead>' + cab + '</thead><tbody>' + linhas + '</tbody><tfoot>' + rodape + '</tfoot></table></div>' +
      '<div class="card" style="padding:12px 14px;font-size:14px"><b>' + abaixo + '</b> de ' + alunos.length + ' alunos abaixo da média ' + (m === 'Todas' ? 'em alguma matéria' : 'em ' + esc(m)) + ' nesta etapa.</div>';
  }

  function vSecFin() {
    var ms = [['Janeiro', 'vence dia 10', 61, 29, 0], ['Dezembro', 'venceu dia 10', 86, 0, 4], ['Novembro', 'venceu dia 10', 90, 0, 0]];
    return '<h2>Mensalidades</h2><div class="muted">Situação puxada do Sicoob. Atualiza sozinha quando o pagamento cai.</div>' +
      ms.map(function (m) {
        var t = m[2] + m[3] + m[4];
        return '<div class="card" style="padding:14px;display:flex;flex-direction:column;gap:8px"><div style="display:flex;align-items:baseline"><span style="flex:1;font-weight:700;font-size:17px">' + m[0] + '</span><span style="font-size:13px;color:#57534A">' + m[1] + '</span></div>' +
          '<div style="display:flex;height:12px;border-radius:6px;overflow:hidden;background:#EFE9D6"><div style="width:' + (m[2] / t * 100) + '%;background:#2E9E4F"></div><div style="width:' + (m[3] / t * 100) + '%;background:#FFC414"></div><div style="width:' + (m[4] / t * 100) + '%;background:#E5533D"></div></div>' +
          '<div style="display:flex;gap:14px;font-size:13px;flex-wrap:wrap"><span><b>' + m[2] + '</b> pagas</span><span><b>' + m[3] + '</b> em aberto</span><span><b>' + m[4] + '</b> atrasadas</span></div></div>';
      }).join('') + '<button class="btn" data-a="lembrete">Lembrar quem está em aberto</button>';
  }

  function abas() {
    var d = S.perfil === 'sec' ? [['painel', 'Painel', 'home'], ['turmas', 'Turmas', 'turmas'], ['cal', 'Calendário', 'agenda'], ['sfin', 'Financeiro', 'fin'], ['avisos', 'Avisos', 'aviso']]
      : S.perfil === 'prof' ? [['hoje', 'Hoje', 'home'], ['chamada', 'Chamada', 'cham'], ['lancar', 'Notas', 'notas'], ['cal', 'Provas', 'agenda'], ['avisos', 'Avisos', 'aviso']]
        : [['hoje', 'Hoje', 'home'], ['notas', 'Notas', 'notas'], ['agenda', 'Agenda', 'agenda'], ['cart', 'Carteirinha', 'cart']];
    return '<nav class="abas" style="grid-template-columns:repeat(' + d.length + ',minmax(0,1fr))">' + d.map(function (t) {
      var on = S.tab === t[0];
      return '<button data-a="tab" data-v="' + t[0] + '"' + (on ? ' class="on" aria-current="page"' : '') + '><span class="ic">' + svg(t[2]) + '</span><span>' + t[1] + '</span></button>';
    }).join('') + '</nav>';
  }

  function render() {
    var scrollEl = app.querySelector('.scroll'), y = scrollEl ? scrollEl.scrollTop : 0, keepTab = render._tab;
    var h;
    if (!S.perfil) h = vLogin();
    else {
      var v = { aluno: { hoje: vHoje, notas: vNotas, agenda: vAgenda, cart: vCart }, prof: { hoje: vProfHoje, chamada: vChamada, lancar: vLancar, cal: vCalProf, avisos: vNovoAviso }, sec: { painel: vPainel, turmas: vTurmas, cal: vCalProf, sfin: vSecFin, avisos: vNovoAviso } }[S.perfil][S.tab];
      h = vTopo() + '<div class="scroll grade">' + (v ? v() : '') + '</div>' + abas();
    }
    if (S.toast) h += '<div class="toast" role="status">' + esc(S.toast) + '</div>';
    app.innerHTML = h;
    var ns = app.querySelector('.scroll');
    if (ns && keepTab === S.perfil + S.tab) ns.scrollTop = y;
    render._tab = S.perfil + S.tab;
  }

  var A = {
    contas: function () { set({ contas: true }); },
    voltar: function () { set({ contas: false }); },
    aluno: function () { set({ perfil: 'aluno', tab: 'hoje', contas: false }); },
    prof: function () { set({ perfil: 'prof', tab: 'hoje', contas: false }); },
    sec: function () { set({ perfil: 'sec', tab: 'painel', contas: false }); },
    fora: function () { aviso('Esta conta não é da Atual. Entre com o e-mail da escola.'); },
    sair: function () { set({ perfil: null, contas: false }); },
    tab: function (v) { set({ tab: v, secTurma: v === 'turmas' && S.tab === 'turmas' ? null : S.secTurma }); },
    tri: function (v) { set({ tri: v === 'ano' ? 'ano' : +v }); },
    dia: function (v) { set({ dia: +v }); },
    turma: function (v) { set({ turmaProf: v }); },
    falta: function (v) { var f = Object.assign({}, S.faltasHoje); f[v] = !f[v]; set({ faltasHoje: f, chamadaSalva: false }); },
    salvarChamada: function () { var q = qtdFaltas(); set({ chamadaSalva: true, tab: 'hoje' }); aviso(q ? 'Chamada salva. As faltas já aparecem para os alunos e a coordenação.' : 'Chamada salva. Todos presentes.'); },
    remover: function (v) {
      if (v === 'sim') return;
      if (S.dist.length <= 1) { aviso('Deixe pelo menos uma avaliação.'); return; }
      set({ dist: S.dist.filter(function (x) { return x.id !== v; }) });
    },
    addAval: function () { set({ dist: S.dist.concat([{ id: 'av' + Date.now(), nome: 'Nova avaliação', max: '0' }]) }); },
    agSeg: function (v) { set({ agSeg: v }); },
    calVista: function (v) { set({ calVista: v }); },
    calTurma: function (v) { set({ calTurma: v }); },
    calDia: function (v) { set({ calDia: v }); },
    calNav: function (v) { var m = S.calMes + (+v), y = S.calAno; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } set({ calMes: m, calAno: y, calDia: chave(y, m, 1) }); },
    evTipo: function (v) { set({ evTipo: v }); },
    evTurma: function (v) { set({ evTurma: v }); },
    apagarEv: function (v) {
      var e = S.eventos.filter(function (x) { return x.id === v; })[0];
      if (!e || !podeApagar(e)) { aviso('Você não pode apagar este compromisso.'); return; }
      set({ eventos: S.eventos.filter(function (x) { return x.id !== v; }) }); aviso('Compromisso apagado.');
    },
    salvarEv: function () {
      var prof = S.perfil === 'prof', d = S.calDia, dow = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)).getDay();
      if (d < HOJE) { aviso('Esse dia já passou. Escolha uma data a partir de hoje.'); return; }
      if (prof && (dow === 0 || dow === 6)) { aviso('Prova só em dia de aula (segunda a sexta).'); return; }
      var titulo = prof ? S.evTipo + ' de Matemática' : S.evTitulo.trim();
      if (!titulo) { aviso('Escreva um título para o compromisso.'); return; }
      var novo = { id: 'n' + Date.now(), data: d, tipo: S.evTipo, titulo: titulo.slice(0, 60), turma: S.evTurma, det: S.evDet.trim().slice(0, 120), por: prof ? 'Marcos' : 'Coordenação' };
      set({ eventos: S.eventos.concat([novo]), evTitulo: '', evDet: '' });
      aviso(titulo + ' marcado em ' + dataLonga(d) + '. ' + (novo.turma === TODAS ? 'A escola toda' : 'A ' + novo.turma) + ' já foi avisada.');
    },
    abrirTurma: function (v) { set({ secTurma: v }); },
    fecharTurma: function () { set({ secTurma: null }); },
    secMat: function (v) { set({ secMat: v }); },
    secTri: function (v) { set({ secTri: +v }); },
    publicarNotas: function () {
      var ds = distSum(), t = S.turmaProf, rasc = S.rasc[t];
      if (ds !== 35) { aviso('A distribuição precisa somar 35 pontos. Hoje soma ' + fp(ds) + '.'); return; }
      var errado = S.dist.some(function (d) { var r = rasc[d.id] || {}; return Object.keys(r).some(function (k) { var v = r[k]; return v !== '' && (num(v) > num(d.max) || num(v) < 0); }); });
      if (errado) { aviso('Tem nota maior que o valor da avaliação. Confira as células em vermelho.'); return; }
      var pub = {}, novo = S.pubNovo, antes = S.pub[t];
      S.dist.forEach(function (d) {
        pub[d.id] = {}; var r = rasc[d.id] || {};
        Object.keys(r).forEach(function (k) { if (r[k] !== '') pub[d.id][k] = num(r[k]); });
        if (t === T2 && pub[d.id].ana != null && (antes[d.id] || {}).ana !== pub[d.id].ana) novo = d.id;
      });
      var todos = Object.assign({}, S.pub); todos[t] = pub;
      set({ pub: todos, pubNovo: novo });
      aviso('Notas da ' + t + ' publicadas. Alunos e coordenação já veem.');
    },
    publicarAviso: function () {
      var t = S.novoTitulo.trim();
      if (!t) { aviso('Escreva um título para o aviso.'); return; }
      var sec = S.perfil === 'sec';
      set({ avisosExtra: [{ tag: sec ? 'Escola' : 'Matemática', tagBg: sec ? '#E4DEFF' : '#CCE3FD', quando: 'Agora', titulo: t.slice(0, 80), texto: S.novoTexto.trim().slice(0, 500) }].concat(S.avisosExtra), novoTitulo: '', novoTexto: '' });
      aviso('Aviso enviado com notificação.');
    },
    lembrete: function () { aviso('Lembrete enviado para as famílias em aberto.'); }
  };
  var IN = {
    distNome: function (id, v) { S.dist = S.dist.map(function (d) { return d.id === id ? Object.assign({}, d, { nome: v.slice(0, 40) }) : d; }); },
    distMax: function (id, v) { S.dist = S.dist.map(function (d) { return d.id === id ? Object.assign({}, d, { max: v.slice(0, 5) }) : d; }); },
    cel: function (id, v) { var p = id.split('|'), r = S.rasc[S.turmaProf]; if (!r[p[0]]) r[p[0]] = {}; r[p[0]][p[1]] = v.slice(0, 5); },
    titulo: function (id, v) { S.novoTitulo = v; },
    evTitulo: function (id, v) { S.evTitulo = v; },
    evDet: function (id, v) { S.evDet = v; },
    texto: function (id, v) { S.novoTexto = v; }
  };

  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]');
    if (!b || !app.contains(b)) return;
    var fn = A[b.getAttribute('data-a')];
    if (fn) fn(b.getAttribute('data-v'));
  });
  app.addEventListener('input', function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-in');
    if (k && IN[k]) IN[k](el.getAttribute('data-v'), el.value);
  });
  app.addEventListener('change', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-in');
    if (k === 'distNome' || k === 'distMax') render();
    if (k === 'cel') atualizaLinha(e.target);
  });
  /* planilha do professor: atualiza só a linha (sem redesenhar, para não perder o cursor) */
  function atualizaLinha(el) {
    var p = el.getAttribute('data-v').split('|'), d = S.dist.filter(function (x) { return x.id === p[0]; })[0];
    el.className = 'cel' + celNota(el.value, d ? num(d.max) : 0);
    var tr = el.closest('tr'), tot = 0, tem = false;
    tr.querySelectorAll('input.cel').forEach(function (i) { if (i.value !== '') { tot += num(i.value); tem = true; } });
    var td = tr.querySelector('td.tot');
    td.textContent = tem ? fp(r05(tot)) : '—';
    td.className = 'tot' + (tem && tot < 21 ? ' baixo' : '');
  }
  /* Enter desce para o próximo aluno na mesma coluna, como numa planilha */
  app.addEventListener('keydown', function (e) {
    var el = e.target;
    if (e.key !== 'Enter' || !el.classList || !el.classList.contains('cel')) return;
    e.preventDefault();
    var td = el.closest('td'), col = Array.prototype.indexOf.call(td.parentNode.children, td), prox = el.closest('tr').nextElementSibling;
    atualizaLinha(el);
    if (prox) { var i = prox.children[col].querySelector('input'); if (i) { i.focus(); i.select(); } }
  });

  render();
})();
