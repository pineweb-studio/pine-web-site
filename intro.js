/* Roda no <head>, antes de desenhar: marca que tem JS e decide se mostra a abertura (1x por sessão, nunca com movimento reduzido) */
(function () {
  var h = document.documentElement;
  h.classList.add('js');
  try {
    var reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduz && !sessionStorage.getItem('pw-abertura')) h.classList.add('abertura-on');
  } catch (e) {}
})();
