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

/* Cartões da abertura: foto real e CNPJ técnico como primeira notícia.
   Nas cópias internas da página inicial, insere o cartão e troca as artes
   tipográficas pelas fotos, sem duplicar quando já está no HTML. */
(function () {
  'use strict';
  function ajustar() {
    var trocas = {
      '/assets/atualizacoes/cbs-2027-senado.webp': '/assets/atualizacoes/cbs-2027-senado-foto.svg',
      '/assets/atualizacoes/regulamentos-versao-2.webp': '/assets/atualizacoes/regulamentos-versao-2-foto.svg',
      '/assets/atualizacoes/area-educacional.webp': '/assets/atualizacoes/area-educacional-foto.svg'
    };
    document.querySelectorAll('.atl-card img.atl-foto').forEach(function (img) {
      var src = img.getAttribute('src');
      if (trocas[src]) img.setAttribute('src', trocas[src]);
    });
    var trilho = document.querySelector('.atl-trilho');
    if (!trilho || trilho.querySelector('a[href="/guias-praticos/cnpj-tecnico/"]')) return;
    var card = document.createElement('a');
    card.className = 'atl-card';
    card.href = '/guias-praticos/cnpj-tecnico/';
    card.setAttribute('aria-label', 'CNPJ técnico: qual escolher? Guia prático por profissão e faturamento');
    card.innerHTML = '<img class="atl-foto" src="/assets/atualizacoes/cnpj-tecnico.svg" width="1170" height="700" alt="Mãos sobre documentos, calculadora e laptop em uma mesa de trabalho" loading="lazy" decoding="async"/><span class="atl-texto"><span class="atl-meta"><span class="atl-data">22·12 <small>2026</small></span><span class="atl-rotulo">Reforma News · Guia prático</span></span><span class="atl-titulo">CNPJ técnico: qual escolher?</span><span class="atl-desc">Compare pessoa física, empresa e regimes por profissão e faturamento</span></span>';
    trilho.insertBefore(card, trilho.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ajustar);
  else ajustar();
})();
