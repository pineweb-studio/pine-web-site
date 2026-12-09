/* PineWeb: idioma, abertura, cenas que se revelam com a rolagem e detalhes de interação. Sem bibliotecas. */
(function () {
  var root = document.documentElement;
  var reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Idioma ---------- */
  var TXT = {
    pt: { t: 'Criação de Sites para Pequenos Negócios | PineWeb', d: 'Sites sob medida com cara de marca grande para pequenos negócios no Brasil e nos EUA. Abertura de cinema, pedido no WhatsApp e hospedagem grátis, sem mensalidade.', c: 'Copiado' },
    en: { t: 'Website Design for Small Businesses | PineWeb', d: 'Custom websites that look like a big brand, for small businesses in the US and Brazil. Cinematic openings, orders on WhatsApp and free hosting with no monthly fee.', c: 'Copied' }
  };
  var zaps = Array.prototype.slice.call(document.querySelectorAll('.zap-link'));
  zaps.forEach(function (a) { a.dataset.ptHref = a.getAttribute('href'); });
  function setLang(l) {
    root.dataset.lang = l;
    root.lang = l === 'en' ? 'en' : 'pt-BR';
    document.title = TXT[l].t;
    document.querySelector('meta[name="description"]').content = TXT[l].d;
    document.querySelectorAll('[data-set-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setLang === l)); });
    zaps.forEach(function (a) { a.setAttribute('href', l === 'en' ? a.dataset.enHref : a.dataset.ptHref); });
    try { localStorage.setItem('pineweb-lang', l); } catch (e) {}
    if (manifesto) manifesto.refaz();
  }
  var salvo = null, param = /[?&]lang=(pt|en)\b/.exec(location.search);
  try { salvo = localStorage.getItem('pineweb-lang'); } catch (e) {}
  document.querySelectorAll('[data-set-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.setLang); });
  });

  /* ---------- Copiar e-mail ---------- */
  var copiar = document.getElementById('copiar-email');
  if (copiar) copiar.addEventListener('click', function () {
    var texto = document.getElementById('email').textContent;
    var feito = function () {
      var antes = copiar.innerHTML;
      copiar.textContent = TXT[root.dataset.lang === 'en' ? 'en' : 'pt'].c;
      setTimeout(function () { copiar.innerHTML = antes; }, 1600);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(texto).then(feito, function () {});
  });

  /* ---------- Letras: cada título entra letra por letra ---------- */
  function divideLetras(bloco) {
    var i = 0;
    var copia = document.createElement('span');
    copia.setAttribute('aria-hidden', 'true');
    (function anda(origem, destino) {
      origem.childNodes.forEach(function (n) {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { destino.appendChild(document.createTextNode(' ')); return; }
            var pal = document.createElement('span'); pal.className = 'pal';
            Array.from(p).forEach(function (c) {
              var lt = document.createElement('span'); lt.className = 'lt'; lt.textContent = c;
              lt.style.setProperty('--i', i++); pal.appendChild(lt);
            });
            destino.appendChild(pal);
          });
        } else if (n.nodeType === 1) {
          var el = n.cloneNode(false); destino.appendChild(el); anda(n, el);
        }
      });
    })(bloco, copia);
    var sr = document.createElement('span'); sr.className = 'sr';
    while (bloco.firstChild) sr.appendChild(bloco.firstChild);
    bloco.appendChild(sr); bloco.appendChild(copia);
  }
  if (!reduz) document.querySelectorAll('.letras').forEach(function (el) {
    var alvos = el.querySelectorAll(':scope > .pt, :scope > .en');
    if (el.classList.contains('titulo')) alvos = el.querySelectorAll('.l > span');
    if (!alvos.length) alvos = [el];
    Array.prototype.forEach.call(alvos, divideLetras);
  });

  /* ---------- Números que rolam ---------- */
  document.querySelectorAll('[data-conta]').forEach(function (b, k) {
    var n = b.firstChild;
    if (!n || n.nodeType !== 3) return;
    var txt = n.textContent.trim(), frag = document.createDocumentFragment();
    var sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = txt; frag.appendChild(sr);
    Array.from(txt).forEach(function (c, j) {
      var d = parseInt(c, 10);
      var odo = document.createElement('span'); odo.className = 'odo'; odo.setAttribute('aria-hidden', 'true');
      var fita = document.createElement('span'); fita.className = 'fita';
      for (var v = 0; v < 20; v++) { var x = document.createElement('span'); x.textContent = v % 10; fita.appendChild(x); }
      fita.style.setProperty('--d', d + 10); fita.style.setProperty('--k', j + (k % 4));
      odo.appendChild(fita); frag.appendChild(odo);
    });
    b.replaceChild(frag, n);
  });

  /* ---------- Manifesto: divide em palavras ---------- */
  var manifesto = (function () {
    var frase = document.querySelector('.manifesto .frase');
    if (!frase || reduz) return null;
    var palavras = [];
    frase.querySelectorAll('.pt, .en').forEach(function (bloco) {
      var partes = [];
      bloco.childNodes.forEach(function (n) {
        var dest = n.nodeType === 1;
        (n.textContent || '').split(/(\s+)/).forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { partes.push(document.createTextNode(p)); return; }
          var s = document.createElement('span');
          s.className = 'w' + (dest ? ' dest' : '');
          if (dest) { var em = document.createElement('em'); em.textContent = p; s.appendChild(em); } else s.textContent = p;
          partes.push(s);
        });
      });
      bloco.textContent = '';
      partes.forEach(function (p) { bloco.appendChild(p); });
    });
    function visiveis() {
      return Array.prototype.slice.call(frase.querySelectorAll(root.dataset.lang === 'en' ? '.en .w' : '.pt .w'));
    }
    palavras = visiveis();
    return {
      refaz: function () { palavras = visiveis(); },
      tick: function (vh) {
        var r = frase.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .35)));
        var n = Math.round(p * palavras.length);
        for (var i = 0; i < palavras.length; i++) palavras[i].classList.toggle('on', i < n);
      }
    };
  })();

  setLang(param ? param[1] : salvo || (/^pt/i.test(navigator.language || '') ? 'pt' : 'en'));

  /* ---------- Abertura ---------- */
  var hero = document.querySelector('.hero');
  function abreHero() { hero.classList.add('aberto'); var t = hero.querySelector('.titulo'); if (t) t.classList.add('visto'); }
  if (root.classList.contains('abertura-on')) {
    var ab = document.querySelector('.abertura'), cont = document.getElementById('ab-cont'), t0 = performance.now();
    (function conta(t) {
      var p = Math.min(1, (t - t0) / 1700);
      cont.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(conta);
    })(t0);
    var fecha = function () {
      if (!root.classList.contains('abertura-on')) return;
      ab.classList.add('saindo');
      setTimeout(abreHero, 250);
      setTimeout(function () { root.classList.remove('abertura-on'); }, 1050);
      try { sessionStorage.setItem('pw-abertura', '1'); } catch (e) {}
    };
    setTimeout(fecha, 2200);
    ab.addEventListener('click', fecha);
    window.addEventListener('keydown', fecha, { once: true });
  } else {
    requestAnimationFrame(function () { setTimeout(abreHero, reduz ? 0 : 120); });
  }

  /* ---------- Parede do topo segue o mouse ---------- */
  if (!reduz && matchMedia('(pointer: fine)').matches) {
    var alvo = { x: 0, y: 0 }, atual = { x: 0, y: 0 };
    hero.addEventListener('pointermove', function (e) {
      alvo.x = e.clientX / innerWidth * 2 - 1; alvo.y = e.clientY / innerHeight * 2 - 1;
    });
    (function anda() {
      atual.x += (alvo.x - atual.x) * .06; atual.y += (alvo.y - atual.y) * .06;
      hero.style.setProperty('--mx', atual.x.toFixed(3)); hero.style.setProperty('--my', atual.y.toFixed(3));
      requestAnimationFrame(anda);
    })();
  }

  /* Luz que segue o mouse nos cartões */
  document.querySelectorAll('.peca').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--x', (e.clientX - r.left) + 'px'); el.style.setProperty('--y', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Revelar ao entrar na tela ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.rev, .letras:not(.titulo), .numeros').forEach(function (el) { io.observe(el); });

    /* Vídeo da cena só toca quando aparece */
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.src && v.dataset.src) v.src = v.dataset.src;
          if (!reduz) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else v.pause();
      });
    }, { rootMargin: '200px 0px' });
    document.querySelectorAll('video[data-src]').forEach(function (v) { vio.observe(v); });
  } else {
    document.querySelectorAll('.rev, .letras, .numeros').forEach(function (el) { el.classList.add('visto'); });
  }

  /* ---------- Cenas presas na tela: progresso da rolagem vira --p ---------- */
  var cenas = Array.prototype.slice.call(document.querySelectorAll('.cena'));
  var topo = document.getElementById('topo'), zap = document.getElementById('zap');
  var pedido = false;
  function quadro() {
    pedido = false;
    var vh = innerHeight;
    if (!reduz) cenas.forEach(function (c) {
      var r = c.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 1.25)));
      p = 1 - Math.pow(1 - p, 3);
      /* saída: nos últimos 70% de tela a câmera avança para dentro da tela do site */
      var e = Math.min(1, Math.max(0, (vh - r.bottom + vh * .7) / (vh * .7)));
      e = e * e;
      c.style.setProperty('--p', p.toFixed(4));
      c.style.setProperty('--e', e.toFixed(4));
    });
    if (manifesto) manifesto.tick(vh);
    if (!reduz && scrollY < vh * 1.2) hero.style.setProperty('--s', Math.min(1, scrollY / vh).toFixed(4));
    var y = scrollY;
    topo.classList.toggle('solido', y > 40);
    zap.classList.toggle('ver', y > vh * .9);
  }
  function pede() { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } }
  addEventListener('scroll', pede, { passive: true });
  addEventListener('resize', pede);
  quadro();
})();
