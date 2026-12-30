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
   * Ajuste de 29/11/2026 (v38), por decisao do autor: contador unico nos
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

/*
 * Rodada 2: barra superior e rodape unicos do portal.
 * Bloco separado e defensivo: qualquer falha aqui nao afeta a contagem.
 * Usa divs com classes proprias e estilos embutidos fortes, porque o CSS
 * das secoes estiliza nav/footer genericos e deformaria a barra.
 */
(function () {
  'use strict';
  try {
    var SECOES = [
      ['Calculadora', '/calculadora-ibs-cbs/'],
      ['Guias práticos', '/guias-praticos/'],
      ['Contador de prazos', '/contador-de-prazos/'],
      ['Classificação tributária', '/classificacao-tributaria/'],
      ['Tabelas fiscais', '/tabelas-fiscais/'],
      ['Educacional', '/area-educacional/']
    ];
    var CSS =
      'body div.prazo-volta-bar#prazo-volta-bar{display:none!important;visibility:hidden!important}' +
      'header.topo .marca,header.mast .brand{display:none!important}' +
      'header.topo .faixa,header.mast .wrap{justify-content:flex-end!important}' +
      '.pdr-barra{position:relative!important;z-index:9990!important;display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:.35rem 1rem!important;padding:.5rem 1rem!important;background:#14365e!important;color:#fdf8ec!important;font:600 .92rem/1.4 system-ui,-apple-system,"Segoe UI",sans-serif!important;float:none!important;width:auto!important;height:auto!important;box-sizing:border-box!important}' +
      '.pdr-barra a{color:#fdf8ec!important;text-decoration:none!important;white-space:nowrap!important;background:none!important;position:static!important;float:none!important}' +
      '.pdr-barra a:hover,.pdr-barra a:focus{text-decoration:underline!important}' +
      '.pdr-barra .pdr-barra-nome{font-family:Georgia,"Times New Roman",serif!important;font-size:1.02rem!important;margin-right:.4rem!important}' +
      '.pdr-barra .pdr-barra-links{display:flex!important;flex-wrap:wrap!important;gap:.25rem .9rem!important;position:static!important;float:none!important;background:none!important;width:auto!important;height:auto!important;padding:0!important;margin:0!important;box-shadow:none!important;border:0!important}' +
      '.pdr-barra form{margin-left:auto!important;display:flex!important;position:static!important;float:none!important;background:none!important;width:auto!important;padding:0!important;margin-top:0!important;margin-bottom:0!important}' +
      '.pdr-barra input[type=search]{border:1px solid #fdf8ec!important;border-radius:999px!important;padding:.28rem .8rem!important;font:inherit!important;font-weight:400!important;min-width:9rem!important;background:#fdf8ec!important;color:#14365e!important;position:static!important}' +
      '.pdr-rodape{position:relative!important;clear:both!important;margin-top:3rem!important;padding:1.6rem 1rem 2rem!important;background:#14365e!important;color:#fdf8ec!important;text-align:center!important;font:400 .92rem/1.7 system-ui,-apple-system,"Segoe UI",sans-serif!important;float:none!important;width:auto!important;box-sizing:border-box!important}' +
      '.pdr-rodape .pdr-barra-links{display:flex!important;flex-wrap:wrap!important;justify-content:center!important;gap:.25rem .9rem!important;position:static!important;float:none!important;background:none!important;width:auto!important;height:auto!important;padding:0!important;margin:0!important;box-shadow:none!important;border:0!important}' +
      '.pdr-rodape a{color:#fdf8ec!important;margin:0 .45rem!important;white-space:nowrap!important;background:none!important;position:static!important;float:none!important}' +
      '.pdr-rodape p{margin:.3rem auto!important;max-width:760px!important;color:#fdf8ec!important;position:static!important;float:none!important}' +
      '@media(max-width:640px){' +
      '.pdr-barra{flex-wrap:nowrap!important;overflow-x:auto!important;gap:.6rem!important;padding:.38rem .6rem!important;font-size:.8rem!important;scrollbar-width:none!important}' +
      '.pdr-barra::-webkit-scrollbar{display:none!important}' +
      '.pdr-barra .pdr-barra-nome{font-size:.86rem!important;margin-right:0!important}' +
      '.pdr-barra .pdr-barra-links{flex-wrap:nowrap!important;gap:.65rem!important}' +
      '.pdr-barra form{margin-left:0!important;width:auto!important;flex:0 0 auto!important}' +
      '.pdr-barra input[type=search]{min-width:5.2rem!important;width:5.2rem!important;padding:.18rem .55rem!important}' +
      '.pdr-rodape{padding:1rem .7rem 1.2rem!important;font-size:.82rem!important;margin-top:1.6rem!important}' +
      '}';

    function links() {
      return SECOES.map(function (s) {
        return '<a style="color:#fdf8ec!important;text-decoration:none!important" href="' + s[1] + '">' + s[0] + '</a>';
      }).join('');
    }

    function inserir() {
      try {
        if (!document.body) return;
        /* Pagina que so redireciona nao ganha barra nem rodape. */
        if (document.querySelector('meta[http-equiv="refresh" i]')) return;
        /* Calculadora e paginas de leitura no mesmo modelo: topo enxuto aprovado, sem empilhar barra e rodape unicos. */
        if (/^\/(calculadora-ibs-cbs|reforma-tributaria-adiada|documentos-fiscais\/erros-nfs-e|contador-de-prazos\/o-que-fazer)(\/|$)/.test(location.pathname)) return;
        if (document.querySelector('.pdr-barra')) return;

        var estilo = document.createElement('style');
        estilo.setAttribute('data-pdr-barra', '1');
        estilo.textContent = CSS;
        (document.head || document.documentElement).appendChild(estilo);

        var barra = document.createElement('div');
        barra.className = 'pdr-barra';
        barra.innerHTML =
          '<a class="pdr-barra-nome" style="color:#fdf8ec!important;text-decoration:none!important" href="/">Prazos da Reforma</a>' +
          '<div class="pdr-barra-links" role="navigation" aria-label="Seções do site">' + links() + '</div>' +
          '<form role="search"><label><span hidden>Buscar no site</span>' +
          '<input type="search" placeholder="Buscar" autocomplete="off"></label></form>';
        /* Pagina com busca propria (home/hero): uma busca so, a da pagina.
           Pagina propria com data-busca-janela: o botao Buscar de /cronos/busca.js entra no lugar do campo. */
        if (document.getElementById('site-search-input') || document.body.hasAttribute('data-busca-janela')) {
          var formBarra = barra.querySelector('form');
          if (formBarra) formBarra.remove();
        }
        var formBusca = barra.querySelector('form');
        if (formBusca) formBusca.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var termo = barra.querySelector('input').value.trim();
          var campo = document.getElementById('site-search-input');
          if (campo) {
            campo.scrollIntoView({ behavior: 'smooth', block: 'center' });
            campo.focus();
            if (termo) {
              campo.value = termo;
              campo.dispatchEvent(new Event('input', { bubbles: true }));
            }
          } else {
            location.href = '/';
          }
        });
        document.body.insertBefore(barra, document.body.firstChild);

        /* Esconde o rodape antigo de favoritos, substituido pelo unico. */
        var nos = document.querySelectorAll('footer, .rodape, [class*="footer"]');
        nos.forEach(function (el) {
          if (/AOS FAVORITOS/i.test(el.textContent || '')) el.style.display = 'none';
        });

        if (!document.querySelector('.pdr-rodape')) {
          var rodape = document.createElement('div');
          rodape.className = 'pdr-rodape';
          rodape.innerHTML =
            '<div class="pdr-barra-links" role="navigation" aria-label="Seções do site">' + links() + '</div>' +
            '<p>Prazos da Reforma Tributária: IBS, CBS, prazos, calculadora e guias práticos gratuitos.</p>' +
            '<p><a style="color:#fdf8ec!important;display:inline-flex" href="https://instagram.com/diegosecchin" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a></p>';
          document.body.appendChild(rodape);
        }
      } catch (_) {}
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', inserir, { once: true });
    } else {
      inserir();
    }
  } catch (_) {}
})();
