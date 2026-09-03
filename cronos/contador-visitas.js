(function () {
  'use strict';

  /*
   * Acervo historico confirmado antes da troca de servico. O contador remoto
   * registra somente as visitas posteriores e este valor e sempre somado ao
   * resultado. Assim, o numero exibido nunca recomeca do zero.
   */
  var COUNTER_BASE = 4513;
  var COUNTER_URL = 'https://abacus.jasoncameron.dev/hit/prazosdareforma.com.br/visitas-apos-4513';
  var CACHE_KEY = 'pdr-visitas-abacus-last';

  function numeroValido(value) {
    var number = Number(value);
    return isFinite(number) && number >= 0 ? Math.floor(number) : null;
  }

  function comBase(value) {
    var number = numeroValido(value);
    return COUNTER_BASE + (number === null ? 0 : number);
  }

  function mostrar(value) {
    var counter = document.getElementById('visit-counter');
    var numbers = document.querySelectorAll('#visit-num');
    if (!counter || !numbers.length) return;

    var text = Number(value).toLocaleString('pt-BR');
    numbers.forEach(function (number) {
      number.textContent = text;
    });
    counter.hidden = false;
    counter.style.setProperty('display', 'grid', 'important');
  }

  function lerCache() {
    try {
      return window.localStorage ? numeroValido(localStorage.getItem(CACHE_KEY)) : null;
    } catch (_) {
      return null;
    }
  }

  function gravarCache(value) {
    try {
      if (window.localStorage) localStorage.setItem(CACHE_KEY, String(value));
    } catch (_) {}
  }

  function executar() {
    var counter = document.getElementById('visit-counter');
    var numbers = document.querySelectorAll('#visit-num');
    if (!counter || !numbers.length) return;

    /* Mostra o piso imediatamente; a rede nunca pode fazer o contador sumir. */
    var cached = lerCache();
    mostrar(comBase(cached));

    /* O parametro impede que navegador ou intermediario reutilize um /hit. */
    var nonce = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    fetch(COUNTER_URL + '?nonce=' + encodeURIComponent(nonce), {
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (data) {
        var live = numeroValido(data && data.value);
        if (live === null) throw new Error('resposta sem valor numerico');

        /* Uma resposta atrasada ou um incidente externo nao reduz a tela. */
        var safeLive = cached === null ? live : Math.max(cached, live);
        gravarCache(safeLive);
        mostrar(comBase(safeLive));
      })
      .catch(function (error) {
        if (window.console && console.warn) {
          console.warn('[contador de visitas] falhou:', error && error.message ? error.message : error);
        }
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', executar, { once: true });
  } else {
    executar();
  }
})();
