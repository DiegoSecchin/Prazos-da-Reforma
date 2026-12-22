(function () {
  'use strict';

  /*
   * Acervo historico confirmado antes da troca de servico. O contador remoto
   * registra somente as visitas posteriores e este valor e sempre somado ao
   * resultado. Assim, o numero exibido nunca recomeca do zero.
   */
  /*
   * Ajuste de 15/10/2026: 4513 menos as 65 aberturas feitas na auditoria
   * de 15/10/2026 (o contador passou de 6.971 para 7.036 durante os testes).
   * O endereco remoto continua com o nome antigo para nao perder a contagem.
   */
  /*
   * Ajuste de 29/11/2026 (v38), por decisao de Diego: contador unico nos
   * sites do portal, seguindo do numero do Prazo para Aprovacao.
   * 4448 + 13 = 4461, a mesma parte fixa do Prazo para Aprovacao
   * (8760 - 4299). Mesma chave remota; o numero exibido e 4461 + n.
   */
  var COUNTER_BASE = 4461;
  var COUNTER_URL = 'https://abacus.jasoncameron.dev/hit/prazosdareforma.com.br/visitas-apos-4513';
  /* Leitura sem somar visita, usada so quando o /hit falha. Mesma chave remota. */
  var COUNTER_GET_URL = 'https://abacus.jasoncameron.dev/get/prazosdareforma.com.br/visitas-apos-4513';
  /* Limite de espera de cada chamada ao servico remoto, em milissegundos. */
  var LIMITE_MS = 8000;
  var CACHE_KEY = 'pdr-visitas-abacus-last';
  /* Ultima contagem deste navegador neste dominio, em milissegundos. */
  var ULTIMA_CONTAGEM_KEY = 'pdr-visitas-ultima-contagem';
  var INTERVALO_MS = 24 * 60 * 60 * 1000;

  /*
   * Modo sem contagem, para auditorias e testes.
   * Ativar: abrir qualquer pagina do site com ?sem-contagem=1 no endereco.
   * O navegador grava uma marca local e, a partir dai, nenhuma abertura
   * desse navegador soma no contador (o numero ainda aparece, lido da
   * ultima contagem guardada).
   * Desativar: abrir qualquer pagina com ?sem-contagem=0.
   * Em janela anonima a marca local nao persiste; nesse caso, usar o
   * parametro ?sem-contagem=1 em cada endereco aberto.
   */
  var SEM_CONTAGEM_KEY = 'pdr-sem-contagem';

  function modoSemContagem() {
    var param = null;
    try {
      var m = /[?&]sem-contagem=([01])(?:&|$)/.exec(window.location.search || '');
      param = m ? m[1] : null;
    } catch (_) {}
    try {
      if (param === '1' && window.localStorage) localStorage.setItem(SEM_CONTAGEM_KEY, '1');
      if (param === '0' && window.localStorage) localStorage.removeItem(SEM_CONTAGEM_KEY);
    } catch (_) {}
    if (param === '1') return true;
    if (param === '0') return false;
    try {
      return !!(window.localStorage && localStorage.getItem(SEM_CONTAGEM_KEY) === '1');
    } catch (_) {
      return false;
    }
  }

  function numeroValido(value) {
    var number = Number(value);
    return isFinite(number) && number >= 0 ? Math.floor(number) : null;
  }

  /* Valor remoto aceito somente como inteiro nao negativo (numero ou texto so com digitos). */
  function inteiroRemoto(value) {
    if (typeof value === 'string' && /^\d+$/.test(value)) value = Number(value);
    return typeof value === 'number' && isFinite(value) && value >= 0 &&
      Math.floor(value) === value && value <= 9007199254740991 ? value : null;
  }

  /*
   * fetch com limite de tempo. Com AbortController a requisicao e cancelada;
   * em navegador sem AbortController a resposta tardia e apenas ignorada.
   */
  function buscarComLimite(url) {
    var controle = typeof AbortController === 'function' ? new AbortController() : null;
    var timer;
    var limite = new Promise(function (_, rejeitar) {
      timer = setTimeout(function () {
        if (controle) controle.abort();
        rejeitar(new Error('tempo esgotado (' + (LIMITE_MS / 1000) + ' s)'));
      }, LIMITE_MS);
    });
    var opcoes = { cache: 'no-store', headers: { Accept: 'application/json' } };
    if (controle) opcoes.signal = controle.signal;
    var pedido = fetch(url, opcoes)
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (data) {
        var valor = inteiroRemoto(data && data.value);
        if (valor === null) throw new Error('resposta sem valor numerico');
        return valor;
      });
    return Promise.race([pedido, limite]).then(
      function (valor) { clearTimeout(timer); return valor; },
      function (erro) { clearTimeout(timer); throw erro; }
    );
  }

  function avisar(etapa, error) {
    if (window.console && console.warn) {
      console.warn('[contador de visitas] ' + etapa + ' falhou:', error && error.message ? error.message : error);
    }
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

  /*
   * Reserva a contagem antes da chamada remota. O horario fica gravado de
   * forma sincrona para outra aba ou carregamento simultaneo nao somar junto.
   * Sem localStorage, a reserva vale para a sessao da aba. Sem nenhum dos
   * dois armazenamentos, a pagina apenas le o total.
   */
  function reservarContagem() {
    var agora = Date.now();
    try {
      if (!window.localStorage) throw new Error('localStorage indisponivel');
      var ultima = Number(localStorage.getItem(ULTIMA_CONTAGEM_KEY));
      if (isFinite(ultima) && ultima > 0 && agora - ultima < INTERVALO_MS) return false;
      localStorage.setItem(ULTIMA_CONTAGEM_KEY, String(agora));
      return true;
    } catch (_) {
      try {
        if (!window.sessionStorage) return false;
        if (sessionStorage.getItem(ULTIMA_CONTAGEM_KEY)) return false;
        sessionStorage.setItem(ULTIMA_CONTAGEM_KEY, String(agora));
        return true;
      } catch (__) {
        return false;
      }
    }
  }

  function executar() {
    /*
     * v25: nas paginas de secao o numero nao aparece, mas a visita continua
     * sendo somada. mostrar() so escreve quando o bloco existe na pagina.
     */
    var counter = document.getElementById('visit-counter');

    /* Mostra o piso imediatamente; a rede nunca pode fazer o contador sumir. */
    var cached = lerCache();
    mostrar(comBase(cached));

    /* Modo sem contagem: nenhuma chamada ao servico remoto, nada e somado. */
    if (modoSemContagem()) {
      if (counter) counter.setAttribute('data-sem-contagem', '1');
      if (window.console && console.info) console.info('[contador de visitas] modo sem contagem ativo neste navegador');
      return;
    }

    /*
     * Aplica um valor remoto sem nunca reduzir a tela: se o servico devolver
     * menos que o guardado (resposta atrasada, chave zerada), fica o guardado
     * e nada e gravado.
     */
    function aplicar(live, origem) {
      if (cached !== null && live < cached) {
        if (window.console && console.warn) {
          console.warn('[contador de visitas] ' + origem + ' devolveu ' + live + ', menor que o guardado (' + cached + '); valor ignorado');
        }
        return;
      }
      gravarCache(live);
      mostrar(comBase(live));
    }

    /* O parametro impede que navegador ou intermediario reutilize a resposta. */
    var nonce = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    function lerTotal() {
      return buscarComLimite(COUNTER_GET_URL + '?nonce=' + encodeURIComponent(nonce))
        .then(function (live) {
          aplicar(live, '/get');
        }, function (error) {
          avisar('/get', error);
        });
    }

    /*
     * Uma contagem por navegador neste dominio a cada 24 horas. Dentro do
     * intervalo, F5 e navegacao interna apenas leem o total compartilhado.
     */
    if (!reservarContagem()) {
      lerTotal().catch(function (error) {
        avisar('exibicao', error);
      });
      return;
    }

    buscarComLimite(COUNTER_URL + '?nonce=' + encodeURIComponent(nonce))
      .then(function (live) {
        aplicar(live, '/hit');
      }, function (error) {
        avisar('/hit', error);
        /*
         * O /hit nunca e repetido: a visita pode ter sido somada no servidor
         * mesmo sem resposta. Apenas le o total atual, sem somar.
         */
        return lerTotal();
      })
      .catch(function (error) {
        avisar('exibicao', error);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', executar, { once: true });
  } else {
    executar();
  }
})();
