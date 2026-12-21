/* v25 (11/11/2026): lupa do topo compacto das seções.
   Nas páginas de seção a busca já está dentro do topo. Na página inicial, a busca
   fica no topo da página; ao abrir uma seção sem recarregar, a lupa leva a busca
   para o topo compacto e a devolve quando a pessoa volta ao início. Nada é guardado. */
(function () {
  'use strict';
  function init() {
    var lupa = document.getElementById('prazo-topo-lupa');
    var caixa = document.getElementById('prazo-topo-busca');
    if (!lupa || !caixa) return;
    var marca = null;
    function abrir() {
      var busca = document.getElementById('site-search');
      if (busca && busca.parentNode !== caixa) {
        marca = document.createComment('lugar da busca');
        busca.parentNode.insertBefore(marca, busca);
        caixa.appendChild(busca);
      }
      caixa.hidden = false;
      lupa.setAttribute('aria-expanded', 'true');
      var campo = document.getElementById('site-search-input');
      if (campo) campo.focus();
    }
    function fechar(devolver) {
      caixa.hidden = true;
      lupa.setAttribute('aria-expanded', 'false');
      if (devolver && marca && marca.parentNode) {
        var busca = document.getElementById('site-search');
        if (busca) marca.parentNode.insertBefore(busca, marca);
        marca.parentNode.removeChild(marca);
        marca = null;
      }
    }
    lupa.addEventListener('click', function () {
      if (caixa.hidden) abrir(); else fechar(false);
    });
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (!document.body.classList.contains('prazo-em-gaveta')) fechar(true);
      }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
