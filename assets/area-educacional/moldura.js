/* Moldura comum da Área Educacional: barra superior, painel "Materiais" e rodapé.
   Lista única dos materiais, na ordem da entrada. Sem localStorage e sem mexer no histórico do navegador. */
(function () {
  'use strict';
  var AREA = '/area-educacional/';
  var MATERIAIS = [
    { slug: 'curso', cartao: 'cartao-2', nome: 'Curso em vídeo sobre a Reforma Tributária: material de apoio', rotulo: 'Curso · 9 aulas', url: '/area-educacional/curso-em-video-reforma-tributaria/', novoAte: '' },
    { slug: 'trilhas', cartao: 'cartao-3', nome: 'IBS e CBS em 8 trilhas', rotulo: 'Biblioteca · 8 trilhas', url: '/area-educacional/acervo-ibs-cbs/', novoAte: '2026-12-29' },
    { slug: 'lc-236', cartao: 'cartao-4', nome: 'LC 236/2026: o que mudou no CTN', rotulo: 'Resumo visual · 8 mudanças', url: '/area-educacional/lc-236-ctn/', novoAte: '' },
    { slug: 'regimes', cartao: 'cartao-5', nome: 'Regimes específicos e diferenciados do IBS e da CBS', rotulo: 'Apresentação · 7 seções', url: '/area-educacional/regimes-especificos-e-diferenciados/', novoAte: '' },
    { slug: 'compras', cartao: 'cartao-6', nome: 'Compras governamentais no IBS e na CBS', rotulo: 'Apresentação · 38 páginas', url: '/area-educacional/compras-governamentais/', novoAte: '' },
    { slug: 'tres-mapas', cartao: 'cartao-7', nome: 'A máquina do IBS: três mapas visuais', rotulo: 'Estudo visual · 3 mapas', url: '/area-educacional/maquina-do-ibs-tres-mapas/', novoAte: '' },
    { slug: 'lc-227', cartao: 'cartao-8', nome: 'LC 227/2026: arts. 25 a 53 (CGIBS)', rotulo: 'Apresentação · 32 slides', url: '/area-educacional/lc-227-arts-25-a-53/', novoAte: '' },
    { slug: 'ribamar', cartao: 'cartao-9', nome: 'Reforma Tributária e o orçamento de 2027', rotulo: 'Apresentação · 23 telas', url: '/area-educacional/orcamento-2027-sao-jose-de-ribamar/', novoAte: '' },
    { slug: 'questoes', cartao: 'cartao-10', nome: 'Questões de Concurso sobre IBS e CBS', rotulo: 'Treino · 30 questões', url: '/questoes/', novoAte: '' }
  ];
  var GUIAS = { nome: 'Guias Práticos', url: '/guias-praticos/' };
  /* Âncora do cartão na entrada: o slug, depois da R13; antes dela, o id cartao-N. */
  var USAR_SLUG = true;
  window.AE_MATERIAIS = MATERIAIS;

  var semContagem = /[?&]sem-contagem=1(?:&|$)/.test(location.search);
  function comParametro(url) {
    if (!semContagem || /^https?:/.test(url)) return url;
    var i = url.indexOf('#'), base = i < 0 ? url : url.slice(0, i), hash = i < 0 ? '' : url.slice(i);
    return base + (base.indexOf('?') < 0 ? '?' : '&') + 'sem-contagem=1' + hash;
  }
  function entrada(m) { return comParametro(AREA + '#' + (USAR_SLUG ? m.slug : m.cartao)); }
  function el(tag, cls, texto) { var e = document.createElement(tag); if (cls) e.className = cls; if (texto != null) e.textContent = texto; return e; }
  function link(href, cls, texto) { var a = el('a', cls, texto); a.href = href; return a; }

  function barra(alvo, m, i) {
    var modo = alvo.getAttribute('data-ae-moldura') || 'barra';
    if (modo === 'pilula') {
      var p = link(entrada(m), 'ae-m-pilula', '← Área');
      p.setAttribute('aria-label', 'Área Educacional');
      alvo.appendChild(p);
      return;
    }
    var nav = el('nav', 'ae-m-barra' + (alvo.hasAttribute('data-ae-fixa') ? ' ae-m-fixa' : ''));
    nav.setAttribute('aria-label', 'Área Educacional');
    nav.appendChild(link(entrada(m), 'ae-m-voltar', '← Área Educacional'));
    nav.appendChild(el('span', 'ae-m-nome', m.nome));
    var extra = alvo.getAttribute('data-ae-extra-href');
    if (extra) {
      var x = link(extra, 'ae-m-extra', alvo.getAttribute('data-ae-extra-texto') || '');
      x.target = '_blank'; x.rel = 'noopener';
      nav.appendChild(x);
    }
    var botao = el('button', 'ae-m-menu');
    botao.type = 'button';
    botao.setAttribute('aria-label', 'Materiais');
    botao.setAttribute('aria-expanded', 'false');
    botao.innerHTML = '<span class="ae-m-icone" aria-hidden="true"></span>';
    var painel = el('div', 'ae-m-painel');
    painel.hidden = true;
    painel.id = 'ae-m-painel';
    botao.setAttribute('aria-controls', painel.id);
    var ol = el('ol', 'ae-m-lista');
    MATERIAIS.forEach(function (o, k) {
      var li = el('li'), a = link(comParametro(o.url), 'ae-m-item', o.nome);
      if (k === i) a.setAttribute('aria-current', 'page');
      li.appendChild(a); ol.appendChild(li);
    });
    var lg = el('li'); lg.appendChild(link(comParametro(GUIAS.url), 'ae-m-item ae-m-guias', GUIAS.nome)); ol.appendChild(lg);
    painel.appendChild(el('p', 'ae-m-painel-titulo', 'Materiais'));
    painel.appendChild(ol);
    function fecha() { painel.hidden = true; botao.setAttribute('aria-expanded', 'false'); }
    botao.addEventListener('click', function (e) { e.stopPropagation(); painel.hidden = !painel.hidden; botao.setAttribute('aria-expanded', String(!painel.hidden)); });
    document.addEventListener('click', function (e) { if (!painel.hidden && !painel.contains(e.target)) fecha(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !painel.hidden) { fecha(); botao.focus(); } });
    nav.appendChild(botao);
    nav.appendChild(painel);
    alvo.appendChild(nav);
  }

  function rodape(alvo, i) {
    var ant = MATERIAIS[i - 1], prox = MATERIAIS[i + 1];
    var nav = el('nav', 'ae-m-rodape');
    nav.setAttribute('aria-label', 'Materiais da Área Educacional');
    function botao(href, cls, texto, nome) {
      var a = link(href, 'ae-m-passo ' + cls);
      a.appendChild(el('span', 'ae-m-passo-texto', texto));
      if (nome) a.appendChild(el('span', 'ae-m-passo-nome', nome));
      return a;
    }
    nav.appendChild(ant ? botao(comParametro(ant.url), 'ae-m-anterior', '← Material anterior', ant.nome)
                        : botao(entrada(MATERIAIS[i]), 'ae-m-anterior', '← Área Educacional', ''));
    nav.appendChild(prox ? botao(comParametro(prox.url), 'ae-m-proximo', 'Próximo material →', prox.nome)
                         : botao(entrada(MATERIAIS[i]), 'ae-m-proximo', 'Voltar à Área Educacional', ''));
    alvo.appendChild(nav);
  }

  /* Etiqueta "Novo": visível até o fim do dia de novoAte. */
  function novos() {
    var hoje = new Date();
    [].forEach.call(document.querySelectorAll('[data-ae-novo]'), function (e) {
      var i = indice(e.getAttribute('data-ae-novo')), m = MATERIAIS[i];
      if (!m || !m.novoAte) return;
      var p = m.novoAte.split('-'), limite = new Date(+p[0], +p[1] - 1, +p[2], 23, 59, 59);
      e.hidden = hoje > limite;
    });
  }
  function indice(slug) { for (var k = 0; k < MATERIAIS.length; k++) if (MATERIAIS[k].slug === slug) return k; return -1; }
  function monta() {
    novos();
    [].forEach.call(document.querySelectorAll('[data-ae-moldura]'), function (alvo) {
      var i = indice(alvo.getAttribute('data-ae-slug')); if (i >= 0 && !alvo.firstChild) barra(alvo, MATERIAIS[i], i);
    });
    [].forEach.call(document.querySelectorAll('[data-ae-rodape]'), function (alvo) {
      var i = indice(alvo.getAttribute('data-ae-slug')); if (i >= 0 && !alvo.firstChild) rodape(alvo, i);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monta); else monta();
})();
