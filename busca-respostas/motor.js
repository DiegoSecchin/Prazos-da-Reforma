/* Motor de respostas diretas do Prazos da Reforma.
   Busca lexical no navegador, offline, sem API e sem host externo.
   Não coleta nem envia o que a pessoa digita.
   Funciona no navegador (window.PrazoRespostas) e no Node (module.exports), para os testes. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.PrazoRespostas = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Parâmetros ajustáveis (calibrados em busca-respostas/testes/). */
  var CFG = {
    k1: 1.2, b: 0.6,
    pesoCampo: { pergunta: 3, variacoes: 3, chaves: 2, siglas: 2, tema: 1, resposta: 0.6 },
    cobertura: 0.8,        /* fração mínima do peso das palavras da consulta presentes nos campos de pergunta, variações e palavras-chave */
    coberturaPergunta: 0.6, /* fração mínima presente na pergunta ou nas variações */
    pontuacaoMin: 0.45,    /* pontuação mínima relativa (0 a 1) */
    margem: 0.12,          /* diferença relativa mínima para o segundo colocado, se ele não for relacionado */
    bonusTipo: 1.2, malusTipo: 0.85,
    pesoFuzzy: 0.8, pesoPrefixo: 0.7,
    minPalavras: 1
  };

  var PARADAS = ('a o as os um uma uns umas de do da dos das em no na nos nas por para pra pro com sem e ou que se ao aos ' +
    'ja ser sao eh foi vai vao ha tem ter mais menos muito pelo pela pelos pelas qual quais esse essa este esta isso isto ' +
    'aquele aquela sobre entre sera seria fica ficar ficam eu me meu minha seu sua nosso gostaria saber queria preciso ' +
    'favor pode poderia diga explique explica quero mesmo so la aqui tambem ainda quando qdo qnd quanto quanta quem como ' +
    'num numa dum duma cada dia hoje agora vez verdade realmente exatamente ano imposto').split(' ').reduce(function (o, w) { o[w] = 1; return o; }, {});

  function normalizar(s) {
    s = String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    s = s.replace(/\balicota(s?)\b/g, 'aliquota$1');
    s = s.replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2');      /* 1.399 -> 1399 */
    s = s.replace(/(\d),(\d)/g, '$1_$2');                 /* 11,3 -> 11_3 */
    s = s.replace(/([a-z0-9])-([a-z0-9])/g, '$1$2');     /* nf-e -> nfe */
    s = s.replace(/n[º°]\s*(\d)/g, 'n $1');
    return s;
  }
  function singular(w) {
    var n = w.length;
    if (n <= 3 || /^[\d_]+$/.test(w)) return w;
    if (/[oa]es$/.test(w)) return w.slice(0, -3) + 'ao';
    if (n > 4 && /ais$/.test(w)) return w.slice(0, -2) + 'l';
    if (n > 4 && /eis$/.test(w)) return w.slice(0, -3) + 'el';
    if (/ns$/.test(w)) return w.slice(0, -2) + 'm';
    if (/[rz]es$/.test(w)) return w.slice(0, -2);
    if (/s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function brutas(texto) { return normalizar(texto).split(/[^a-z0-9_]+/).filter(Boolean); }

  /* Tipo de pergunta, detectado no texto normalizado. */
  var TIPOS = [
    ['quando', /\b(quando|qdo|qnd|que dia|em que (ano|data|momento)|a partir de quando|desde quando|qual (e )?(a )?data|data (de|do|da))\b/],
    ['prazo', /\b(prazo|ate quando|data limite|vence|vencimento|ate que dia)\b/],
    ['quanto', /\b(quanto|quanta|quantos|quantas|qual (e )?(a |o )?(aliquota|valor|percentual|taxa|patamar)|aliquota de)\b/],
    ['quem', /\b(quem)\b/],
    ['oque', /\b(o que (e|sao|significa|quer dizer)|oque|que e|defin(a|e|icao)|conceito de|significado)\b/],
    ['muda', /\b(o que (muda|mudou|mudara|vai mudar)|mudanca|mudancas)\b/],
    ['como', /\b(como)\b/]
  ];
  function tipoDe(texto) {
    var n = normalizar(texto);
    for (var i = 0; i < TIPOS.length; i++) if (TIPOS[i][1].test(n)) return TIPOS[i][0];
    return '';
  }

  function chaveExata(t) { return normalizar(t).replace(/[^a-z0-9_]+/g, ' ').trim(); }
  function dl(a, b, max) { /* distância de Damerau-Levenshtein limitada */
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var d = [], i, j, c;
    for (i = 0; i <= la; i++) { d[i] = [i]; }
    for (j = 1; j <= lb; j++) d[0][j] = j;
    for (i = 1; i <= la; i++) for (j = 1; j <= lb; j++) {
      c = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1))
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[la][lb];
  }

  /* Gatilhos (só usados quando a pontuação não encontra resposta). Formato no item:
     "assunto1 assunto2 + intencao1 intencao2 ? opcional1 opcional2 @quem"; regras alternativas separadas por ";".
     Cada grupo antes do "?" precisa aparecer, e nenhuma palavra da pergunta pode ficar fora dos grupos,
     das opcionais ou desta lista neutra. Perguntas de quando, quanto, quem ou prazo exigem a marca "@". */
  var NEUTRAS = ('queria reforma tributaria tributo novo nova com esse essa isso tal coisa negocio afinal entao algum alguma algo ' +
    'vou vai vao ficar fica ficara ficarao sera seria serao ter tera terao causa partir depois 2027 mim tenho sou estou devo pode posso ' +
    'muda pagar paga pago pagam ibs cbs').split(' ');

  /* Sugestões "Você quis perguntar?": usadas só quando não há resposta direta, sem mudar os limites dela. */
  /* Sinais de que a pergunta trata de tributos; sem nenhum deles, nada é sugerido. */
  var DOMINIO = ('imposto tributo tributacao tributaria reforma taxa taxado taxada cobranca pagar paga pago preco caro barato valor desconto ' +
    'isencao isento nota nfe cnpj mei simples aliquota ibs cbs is icm icms iss ipi pis cofim cofins split cashback transicao prazo ' +
    'empresa vender venda vendo credito contador iptu ipva itcmd heranca calcular calculadora devolucao volta cesta aluguel cartao pix itbi itr iof ii ir inss fgts');
  /* Palavras que não definem o assunto. */
  var GENERICAS = ('reforma tributaria tributacao tributo novo nova pagar paga pago vai vou ficar muda preciso precisa fazer ter tem caro barato preco ' +
    'valor aumento afinal perdido esse essa tal negocio coisa cobranca inicio fim acontece com ate desconto transicao empresa toda hoje ano 2027 ' +
    'vender venda vendo vendi comprar compra compro receber recebo cliente continua continuo continuam menos menor tudo gente causa disso ' +
    'to estou ta entao sera alguma algum coisas sobre ai la');
  var INTENCOES = ['caro barato preco', 'muda', 'inicio', 'fim', 'desconto reducao menor isencao', 'volta cashback devolucao', 'calcular calculadora'];
  var SUGESTAO = { corte: 0.55, maximo: 3 };

  /* Textos já separados em palavras, guardados só enquanto o índice é preparado. */
  var MEMO = null;

  /* Itens gerados de dados do site e o lote do Google. */
  var GERADO = /^(glo|cct|cst|ccp|err|cof|prz|goo|red|ncm|art|qry)-/;
  /* Formatos de consulta vistos no Google: vão direto à resposta, sem pontuação. */
  var CONVERSA = ('a as o os e de da do que isso isto esta este esse essa ta tá certo errado sim nao não c m voce você ai aí aqui onde como ele ela funciona vai ' +
    'pratica na no pode detalhar detalhadamente explica descreva liste todos responder separados passo tambem também outra coisa quero link situacao atual total geral sim aprofunde faz simulacao quais sao as faixas qual').split(' ');
  function encaminhar(q) {
    var n = String(q).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    var palavras = n.split(/[^a-z0-9]+/).filter(Boolean);
    if (!palavras.length) return null;
    if (/assinale|certo errado|marque "?certo|qual das alternativas/.test(n) || palavras.every(function (p) { return CONVERSA.indexOf(p) >= 0; })) return 'nenhuma';
    var art = n.match(/\bart\.? ?(\d+)/);
    if (art && /(lei complementar (n[o.]? )?214|\blc ?214)/.test(n)) return 'art-' + art[1];
    if (/preencher.{0,20}informacoes( de)? ibs ?\/? ?cbs/.test(n)) return 'goo-nfse-preencher';
    if (/leiaute 2\b/.test(n)) return 'goo-leiaute-2';
    if (/gtribsn/.test(n)) return 'df-007';
    if (/split ?(payment|playment|play)/.test(n) && !/teste/.test(n)) {
      if (/manual|procedimento/.test(n)) return 'sp-005';
      if (/cronograma|calendario|implanta|implementa|quando.{0,20}(comec|inici)|prorrog|adiad|em vigor/.test(n)) return 'sp-002';
    }
    if (/tabela.{0,20}(c?class ?trib|classificacao tributaria)/.test(n)) return 'qry-tabela-cclasstrib';
    if (/^((site oficial|portal)( da| de)? reforma( tributaria)?)$/.test(n)) return 'qry-portal';
    if (n === 'contador') return 'qry-contador';
    if (/^(o )?(calendario|status|prorrogacao)( da)? reforma( tributaria)?$|^reforma tributaria (prorrogacao|order)$/.test(n)) return 'goo-prazo-geral';
    var cod = n.match(/\b\d{6}\b/g);
    if (cod && cod.length === 1 && palavras.length <= 10) return 'cct-' + cod[0];
    return null;
  }

  /* Respostas escritas à mão têm a preferência: os itens gerados só entram quando a pergunta é idêntica
     a uma pergunta deles ou quando as respostas à mão não respondem. */
  function criar(indice, opcoes) {
    MEMO = {};
    try { return montar(indice, opcoes); } finally { MEMO = null; }
  }
  function montar(indice, opcoes) {
    var tudo = criarMotor(indice, opcoes);
    var aMao = (indice.itens || []).filter(function (it) { return !GERADO.test(it.id); });
    var porCodigo = {}; (indice.itens || []).forEach(function (it) { porCodigo[it.id] = it; });
    var copia = {}; Object.keys(indice).forEach(function (k) { copia[k] = indice[k]; }); copia.itens = aMao;
    var base = criarMotor(copia, opcoes), motor = {};
    Object.keys(tudo).forEach(function (k) { motor[k] = tudo[k]; });
    motor.responder = function (q) {
      var alvo = encaminhar(q);
      if (alvo === 'nenhuma') return { item: null, motivo: 'sem-assunto', candidatos: [], sugestoes: [] };
      var exata = tudo.responder(q);
      if (exata.item && exata.motivo === 'exata') return exata;
      if (alvo && porCodigo[alvo]) return { item: porCodigo[alvo], motivo: 'formato', candidatos: [{ id: alvo }] };
      var r = exata;
      var b = base.responder(q);
      /* Quem pede um código (NCM, NBS, cClassTrib) não quer o cálculo do imposto do produto. */
      if (b.item && !(r.item && /^ncm-/.test(r.item.id) && /^calc-\d/.test(b.item.id) && /\b(ncm|nbs|cclasstrib)\b/i.test(q))) return b;
      if (b.item) return r;
      /* Sem resposta direta, as sugestões também preferem as respostas escritas à mão. */
      if (!r.item && b.sugestoes && b.sugestoes.length) r.sugestoes = b.sugestoes;
      return r;
    };
    return motor;
  }

  function criarMotor(indice, opcoes) {
    var cfg = {}; var k;
    for (k in CFG) cfg[k] = CFG[k];
    if (opcoes) for (k in opcoes) cfg[k] = opcoes[k];

    /* Sinônimos: grupos de expressões equivalentes; o primeiro termo é o canônico. */
    var frases = [];
    (indice.sinonimos || []).forEach(function (g) {
      var canon = brutas(g[0]).join(' ');
      g.forEach(function (f) {
        var ws = brutas(f); if (!ws.length) return;
        frases.push({ re: new RegExp('(^|[^a-z0-9_])' + ws.join('[^a-z0-9_]+') + '(?=$|[^a-z0-9_])', 'g'), canon: canon, n: ws.length, len: ws.join(' ').length });
      });
    });
    frases.sort(function (a, b) { return b.len - a.len; });
    var formas = {}; /* palavra de sinônimo (uma só) -> forma principal (uma só), para tolerar erro de digitação */
    (indice.sinonimos || []).forEach(function (g) {
      var c = brutas(g[0]); if (c.length !== 1) return;
      g.forEach(function (f) { var ws = brutas(f); if (ws.length === 1 && ws[0].length >= 5) formas[singular(ws[0])] = singular(c[0]); });
    });
    var entidades = {}; (indice.entidades || []).forEach(function (e) { entidades[singular(brutas(e).join('_'))] = 1; });

    /* Dicionário de palavras escritas (antes dos sinônimos), para corrigir erro de digitação na consulta. */
    var escritas = {};
    function juntar(txt) { brutas(txt).forEach(function (w) { escritas[w] = 1; }); }
    (indice.itens || []).forEach(function (it) {
      [it.pergunta, (it.variacoes || []).join(' '), (it.chaves || []).join(' '), (it.siglas || []).join(' '), it.tema, it.gatilhos].forEach(juntar);
    });
    (indice.sinonimos || []).forEach(function (g) { g.forEach(juntar); });
    var listaEscritas = Object.keys(escritas);
    function corrigir(n) {
      return n.split(/([^a-z0-9_]+)/).map(function (w) {
        if (!w || !/^[a-z]+$/.test(w) || w.length < 5 || escritas[w] || PARADAS[w]) return w;
        var max = w.length >= 7 ? 2 : 1, melhor = null, i, d;
        for (i = 0; i < listaEscritas.length; i++) {
          var v = listaEscritas[i]; if (v.length < 5 || Math.abs(v.length - w.length) > max) continue;
          d = dl(w, v, max);
          if (d <= max && (!melhor || d < melhor.d)) melhor = { w: v, d: d };
        }
        return melhor ? melhor.w : w;
      }).join('');
    }
    function tokens(texto, corrigirErros) {
      var guardar = MEMO && !corrigirErros ? '$' + texto : '';
      if (guardar && MEMO[guardar]) return MEMO[guardar];
      var n = normalizar(texto);
      if (corrigirErros) n = corrigir(n);
      frases.forEach(function (f) { n = n.replace(f.re, function (m, pre) { return pre + ' ' + f.canon + ' '; }); });
      var saida = n.split(/[^a-z0-9_]+/).filter(Boolean).map(singular);
      if (guardar) MEMO[guardar] = saida;
      return saida;
    }
    function conteudo(texto, corrigirErros) { return tokens(texto, corrigirErros).filter(function (w) { return !PARADAS[w] && (w.length > 1 || /\d/.test(w)); }); }

    /* Prepara os itens. */
    var itens = (indice.itens || []).map(function (it) {
      var campos = {
        pergunta: conteudo(it.pergunta),
        variacoes: conteudo((it.variacoes || []).join(' ')),
        chaves: conteudo((it.chaves || []).join(' ')),
        siglas: conteudo((it.siglas || []).join(' ')),
        tema: conteudo([it.tema, it.categoria].join(' ')),
        resposta: conteudo([it.resposta, it.completa].join(' '))
      };
      var tf = {}, chave = {}, tamanho = 0;
      Object.keys(campos).forEach(function (c) {
        campos[c].forEach(function (w) {
          tf[w] = (tf[w] || 0) + cfg.pesoCampo[c]; tamanho += cfg.pesoCampo[c];
          if (c !== 'resposta') chave[w] = 1;
        });
      });
      var qtok = {}, qsets = [];
      [it.pergunta].concat(it.variacoes || []).forEach(function (q) {
        var set = {}, n = 0; conteudo(q).forEach(function (w) { if (!set[w]) { set[w] = 1; n++; } qtok[w] = 1; });
        qsets.push({ set: set, n: n });
      });
      var tipos = {};
      [it.pergunta].concat(it.variacoes || []).forEach(function (q) { var t = tipoDe(q); if (t) tipos[t] = 1; });
      if (tipos.prazo) tipos.quando = 1; if (tipos.quando) tipos.prazo = 1;
      var regras = String(it.gatilhos || '').split(';').map(function (txt) {
        var tipos = {}; txt = txt.replace(/@([a-z]+)/g, function (m, t) { tipos[t] = 1; return ' '; });
        var partes = txt.split('?'), permitidas = {};
        var grupos = partes[0].split('+').map(function (g) {
          var s = {}; g.split(/\s+/).forEach(function (p) { conteudo(p).forEach(function (w) { s[w] = 1; permitidas[w] = 1; }); }); return s;
        }).filter(function (s) { return Object.keys(s).length; });
        (partes[1] || '').split(/\s+/).forEach(function (p) { conteudo(p).forEach(function (w) { permitidas[w] = 1; }); });
        return { grupos: grupos, permitidas: permitidas, tipos: tipos };
      }).filter(function (r) { return r.grupos.length; });
      var forte = {}, perg = {};
      conteudo([it.pergunta, it.tema].join(' ')).forEach(function (w) { forte[w] = 1; });
      var perto = {}, especificas = 0; /* opcionais dos gatilhos: valem como assunto só se a intenção também bater */
      regras.forEach(function (r) { Object.keys(r.grupos[0]).forEach(function (w) { forte[w] = 1; }); Object.keys(r.permitidas).forEach(function (w) { perto[w] = 1; }); });
      [it.pergunta].concat(it.variacoes || []).forEach(function (q) { conteudo(q).forEach(function (w) { perg[w] = 1; }); });
      return { forte: forte, perto: perto, perg: perg, regras: regras, it: it, tf: tf, chave: chave, tam: tamanho, tipo: tipoDe(it.pergunta), tipos: tipos, qtok: qtok, qsets: qsets };
    });
    var porId = {}, exatas = {};
    itens.forEach(function (x) {
      porId[x.it.id] = x.it;
      [x.it.pergunta].concat(x.it.variacoes || []).forEach(function (q) { exatas[chaveExata(q)] = x.it; });
    });
    /* Os itens gerados e o lote do Google (ids glo-, cct-, cst-, ccp-, err-, cof-, prz-, goo-) não entram nas estatísticas: o peso das palavras nas respostas
       escritas à mão continua o mesmo quando o banco cresce. As palavras deles entram no vocabulário. */
    var N = 0, tamMedio = 0, df = {}, vocab = {};
    itens.forEach(function (x) {
      Object.keys(x.chave).forEach(function (w) { vocab[w] = 1; });
      if (GERADO.test(x.it.id)) return;
      N++; tamMedio += x.tam; Object.keys(x.tf).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
    });
    tamMedio = N ? tamMedio / N : 1;
    function idf(w) { var n = df[w] || 0; return Math.log(1 + (N - n + 0.5) / (n + 0.5)); }
    var idfMax = Math.log(1 + (N + 0.5) / 0.5);
    var listaVocab = Object.keys(vocab);

    /* Resolve cada palavra da consulta: exata, aproximada (erro de digitação) ou prefixo (última palavra). */
    function resolver(w, ultima) {
      if (vocab[w] || df[w]) return { w: w, peso: 1 };
      if (/^[\d_]+$/.test(w)) return null;
      var melhor = null, max = w.length >= 7 ? 2 : (w.length >= 5 ? 1 : 0), i, d, v;
      if (max) for (i = 0; i < listaVocab.length; i++) {
        v = listaVocab[i]; if (/^[\d_]+$/.test(v) || v.length < 5) continue;
        d = dl(w, v, max);
        if (d <= max && (!melhor || d < melhor.d || (d === melhor.d && (df[v] || 0) > (df[melhor.w] || 0)))) melhor = { w: v, d: d };
      }
      if (max) Object.keys(formas).forEach(function (f) {
        var d2 = dl(w, f, max);
        if (d2 <= max && (!melhor || d2 < melhor.d)) melhor = { w: formas[f], d: d2 };
      });
      if (melhor) return { w: melhor.w, peso: cfg.pesoFuzzy };
      if (ultima && w.length >= 4) {
        for (i = 0; i < listaVocab.length; i++) if (listaVocab[i].indexOf(w) === 0) return { w: listaVocab[i], peso: cfg.pesoPrefixo };
      }
      return null;
    }

    var neutras = {}; NEUTRAS.forEach(function (p) { conteudo(p).forEach(function (w) { neutras[w] = 1; }); });
    /* Um único item precisa atender; com dois ou mais, não responde. */
    function porGatilho(consulta) {
      var ws = conteudo(consulta, true), tipo = tipoDe(consulta), exige = { quando: 1, prazo: 1, quanto: 1, quem: 1 };
      var achados = itens.filter(function (x) {
        return x.regras.some(function (r) {
          if (exige[tipo] && !r.tipos[tipo]) return false;
          return r.grupos.every(function (g) { return ws.some(function (w) { return g[w]; }); }) &&
            ws.every(function (w) { return r.permitidas[w] || neutras[w]; });
        });
      });
      return achados.length === 1 ? achados[0].it : null;
    }
    var ultimaOrdem = [];
    function conjunto(texto) { var s = {}; conteudo(texto).forEach(function (w) { s[w] = 1; }); return s; }
    var dominio = conjunto(DOMINIO), genericas = conjunto(GENERICAS), intencoes = INTENCOES.map(conjunto);
    DOMINIO.split(' ').forEach(function (w) { dominio[singular(w)] = 1; });
    function sugerir(consulta) {
      if (!tokens(consulta, true).some(function (w) { return dominio[w]; })) return [];
      /* Para sugerir, a correção de digitação é mais contida (uma letra), para não inventar assunto. */
      var ws = conteudo(consulta, false).map(function (w) {
        if (vocab[w] || genericas[w] || w.length < 6 || !/^[a-z]+$/.test(w)) return w;
        var i, v; for (i = 0; i < listaVocab.length; i++) { v = listaVocab[i]; if (v.length >= 6 && v.charAt(0) === w.charAt(0) && dl(w, v, 1) <= 1) return v; }
        return w;
      }), tipo = tipoDe(consulta);
      var assunto = ws.filter(function (w) { return !genericas[w] && !/^\d+$/.test(w); });
      var motor = {}; ultimaOrdem.forEach(function (r) { motor[r.x.it.id] = r.bloqueio && /^ano:/.test(r.bloqueio) ? -1 : r.score; });
      var lista = [];
      itens.forEach(function (x) {
        var id = x.it.id, produto = /^calc-\d/.test(id), s = 0, mesmo = false, intencao = 0;
        if (motor[id] === -1) return;
        intencoes.forEach(function (g) {
          if (ws.some(function (w) { return g[w]; }) && Object.keys(g).some(function (w) { return x.perg[w]; })) intencao += 1;
        });
        if (tipo && x.tipos[tipo]) intencao += 0.5;
        assunto.forEach(function (w) {
          if (x.forte[w] || (intencao >= 1 && x.perto[w])) { s += idf(w); mesmo = true; }
          else if (x.tf[w] && x.chave[w]) s += 0.35 * idf(w);
        });
        /* Mesmo assunto: a palavra de assunto está na pergunta, no tema ou no gatilho. Pergunta só
           genérica ("o que muda nos impostos?") leva às respostas gerais com a mesma intenção. */
        if (assunto.length) { if (!mesmo) return; }
        else {
          if (/^calc-/.test(id) || !intencao) return;
          var perguntaItem = conteudo(x.it.pergunta);
          if (perguntaItem.some(function (w) { return /^20\d\d$/.test(w) && w !== '2027' && ws.indexOf(w) < 0; })) return;
          s -= 0.5 * perguntaItem.filter(function (w) { return !genericas[w] && !dominio[w] && !/^\d+$/.test(w); }).length;
          s += 2; /* mantém a nota positiva para o corte proporcional */
        }
        s += intencao + Math.max(0, motor[id] || 0);
        s *= produto ? 0.8 : (/^calc-/.test(id) ? 0.9 : 1.25);
        lista.push({ it: x.it, s: s });
      });
      lista.sort(function (a, b) { return b.s - a.s; });
      return lista.filter(function (c) { return c.s >= SUGESTAO.corte * lista[0].s; }).slice(0, SUGESTAO.maximo).map(function (c) { return c.it; });
    }
    /* Códigos não admitem aproximação. O 632 depende do emissor municipal. */
    function avisoNfse(consulta) {
      var q = chaveExata(consulta);
      var codigos = q.match(/\be\d{4}\b/g);
      var sp = /\b632\b/.test(q) && /\b(sp|sao paulo)\b/.test(q) && /\bnfse\b/.test(q);
      if (!codigos && !sp) return null;
      var codigo = sp ? 'sp-632' : codigos[0];
      var campo = (indice.camposNfse || {})[codigo];
      if (!campo || !porId['df-006'] || (codigos && (sp || codigos.length > 1)) ||
          /\b(nfe|cte|nfcom|bpe|nfce|mdfe)\b/.test(q)) {
        return { item: null, motivo: 'codigo-nao-confirmado', candidatos: [] };
      }
      var item = Object.assign({}, porId['df-006'], {
        pergunta: sp ? 'Erro 632 na NFS-e de São Paulo' : 'NFS-e · Aviso ' + codigo.toUpperCase(),
        resposta: 'Confira o campo “' + campo + '”. Abra o aviso para comparar a mensagem completa e ver a orientação antes de alterar a nota.',
        base: sp ? 'Manual do Web Service de NFS-e da Prefeitura de São Paulo' : 'Anexo I do leiaute da NFS-e, conforme a regra indicada no guia',
        ancora: codigo
      });
      return { item: item, motivo: 'codigo', candidatos: [{ id: item.id }] };
    }
    /* Mensagens copiadas do autorizador podem terminar com [nItem: 1].
       A mesma numeração tem significados diferentes conforme o documento. */
    function rejeicaoFiscal(consulta) {
      var q = chaveExata(consulta).replace(/\s+nitem\s+\d+$/, '');
      var texto = q.replace(/^(?:rejeicao|erro) /, '');
      var codigos = q.match(/\b(?:102[1-5]|1085|1115|370)\b/g);
      var literal = exatas[texto];
      if (!codigos && !(literal && /^df-(?:102[1-5]|1085|1115|370)\b/.test(literal.id))) return null;
      if (codigos && codigos.length > 1) return { item: null, motivo: 'multiplos-codigos', candidatos: [] };
      var codigo = codigos ? codigos[0] : literal.id.split('-')[1];
      var modelos = q.match(/\b(?:nfe|nfce|cte|cteos|nf3e|nfcom|bpe|nfse|mdfe)\b/g) || [];
      var nfe = /\b(?:nfe|nfce|vibs)\b/.test(q) || /\bsoma (?:do|dos)\b/.test(q);
      var id = 'df-' + codigo + (codigo === '1085' && nfe ? '-nfe' : '');
      var permitido = codigo === '370' ? ['nf3e'] : id === 'df-1085' ? ['cte'] : ['nfe', 'nfce'];
      if (modelos.some(function (m) { return permitido.indexOf(m) < 0; }) ||
          (nfe && /\b(?:globalizado|indglobalizado)\b/.test(q))) {
        return { item: null, motivo: 'modelo-divergente', candidatos: [] };
      }
      var item = porId[id];
      if (!item || (!literal && !modelos.length && !/\b(?:rejeicao|erro|cstat|codigo|globalizado|cclasstrib|cst|gibscbs|ibscbs|vibs|finnf3e)\b/.test(q))) return null;
      return { item: item, motivo: 'codigo', candidatos: [{ id: item.id }] };
    }
    function responder(consulta) {
      ultimaOrdem = [];
      var aviso = avisoNfse(consulta);
      if (aviso) return aviso;
      var rejeicao = rejeicaoFiscal(consulta);
      if (rejeicao) return rejeicao;
      var r = pontuar(consulta);
      if (r.item || r.motivo === 'vazia') return r;
      var it = porGatilho(consulta);
      if (it) return { item: it, motivo: 'gatilho', candidatos: [{ id: it.id }] };
      r.sugestoes = sugerir(consulta);
      return r;
    }
    function pontuar(consulta) {
      var vazio = { item: null, motivo: 'vazia', candidatos: [] };
      var igual = exatas[chaveExata(consulta)];
      if (igual) return { item: igual, motivo: 'exata', score: 9, cobertura: 1, candidatos: [{ id: igual.id }] };
      var ws = conteudo(consulta, true);
      if (ws.length < cfg.minPalavras) return vazio;
      var tipoExplicito = tipoDe(consulta), tipoQ = tipoExplicito || (ws.length <= 3 ? 'oque' : '');
      var q = [], vistos = {};
      ws.forEach(function (w, i) {
        if (vistos[w]) return; vistos[w] = 1;
        var r = resolver(w, i === ws.length - 1);
        q.push({ orig: w, r: r, ent: !!entidades[w] || (r && !!entidades[r.w]), ano: /^20\d\d$/.test(w) });
      });
      var denom = 0;
      q.forEach(function (x) { x.id = x.r ? idf(x.r.w) : idfMax; denom += x.id; });
      if (!denom) return vazio;
      var res = itens.map(function (x) {
        var s = 0, cob = 0, falta = [];
        q.forEach(function (t) {
          if (!t.r) { falta.push(t.orig); return; }
          var f = x.tf[t.r.w] || 0;
          if (!f) { falta.push(t.orig); return; }
          var tfn = f * (cfg.k1 + 1) / (f + cfg.k1 * (1 - cfg.b + cfg.b * x.tam / tamMedio));
          s += t.id * tfn * t.r.peso;
          if (x.chave[t.r.w]) cob += t.id * t.r.peso; else falta.push(t.orig);
        });
        var maxS = 0; q.forEach(function (t) { maxS += t.id * (cfg.k1 + 1) * 0.75; });
        var rel = maxS ? s / maxS : 0;
        if (tipoQ && x.tipo) rel *= (tipoQ === x.tipo ? cfg.bonusTipo : cfg.malusTipo);
        var bloqueio = '';
        q.forEach(function (t) {
          if (bloqueio) return;
          if (t.ent && !(t.r && x.chave[t.r.w])) bloqueio = 'entidade:' + t.orig;
          if (t.ano && !(t.r && x.tf[t.r.w])) bloqueio = 'ano:' + t.orig;
        });
        if (!bloqueio && tipoExplicito && !x.tipos[tipoExplicito]) bloqueio = 'tipo:' + tipoExplicito;
        var cq = 0, qset = {}, nq = 0;
        q.forEach(function (t) { if (t.r && !qset[t.r.w]) { qset[t.r.w] = 1; nq++; } if (t.r && x.qtok[t.r.w]) cq += t.id * t.r.peso; });
        var sim = 0;
        x.qsets.forEach(function (v) {
          var inter = 0; Object.keys(qset).forEach(function (w) { if (v.set[w]) inter++; });
          var uni = nq + v.n - inter; if (uni > 0 && inter / uni > sim) sim = inter / uni;
        });
        return { x: x, rel: rel, score: rel * (0.7 + 0.3 * sim), sim: sim, cobertura: cob / denom, coberturaPergunta: cq / denom, falta: falta, bloqueio: bloqueio };
      }).sort(function (a, b) { return b.score - a.score; });
      ultimaOrdem = res;
      var cand = res.slice(0, 3).map(function (r) { return { id: r.x.it.id, score: +r.score.toFixed(3), cobertura: +r.cobertura.toFixed(3), coberturaPergunta: +r.coberturaPergunta.toFixed(3), bloqueio: r.bloqueio }; });
      var elegiveis = res.filter(function (r) { return !r.bloqueio && r.score > 0 && r.cobertura >= cfg.cobertura && r.coberturaPergunta >= cfg.coberturaPergunta; });
      if (!res[0] || res[0].score <= 0) return { item: null, motivo: 'sem-termos', candidatos: cand };
      if (!elegiveis.length) {
        var t0 = res[0];
        return { item: null, motivo: t0.bloqueio || (t0.cobertura < cfg.cobertura ? 'cobertura-baixa' : 'pergunta-diferente'), candidatos: cand };
      }
      var topo = elegiveis[0], segundo = elegiveis[1];
      if (topo.score < cfg.pontuacaoMin) return { item: null, motivo: 'pontuacao-baixa', candidatos: cand };
      if (segundo && (topo.score - segundo.score) / topo.score < cfg.margem) return { item: null, motivo: 'ambigua', candidatos: cand };
      return { item: topo.x.it, motivo: 'ok', score: topo.score, cobertura: topo.cobertura, candidatos: cand };
    }
    return { responder: responder, porId: function (id) { return porId[id] || null; }, tokens: function (q, c) { return conteudo(q, c); }, cfg: cfg, itens: itens.map(function (x) { return x.it; }), tipoDe: tipoDe, normalizar: normalizar };
  }

  /* Cartão da resposta e lista "Você quis perguntar?": o mesmo HTML na Home e na busca das páginas internas. */
  function esc(v) { return String(v || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]; }); }
  function destino(it) {
    var slug = it.pagina === '/glossario' ? it.ancora : '';
    return { rota: it.pagina + (it.ancora && !slug ? '#' + it.ancora : ''), slug: slug,
      href: slug ? '/glossario/?termo=' + encodeURIComponent(slug) : it.pagina.replace(/\/?$/, '/') + (it.ancora ? '#' + it.ancora : '') };
  }
  function botao(it) { return '<button class="site-search-result-title site-search-rel" type="button" data-rel="' + esc(it.id) + '">' + esc(it.pergunta) + '</button>'; }
  function cartao(it) {
    var d = destino(it), h = '<div class="site-search-empty site-search-direct" data-resposta="' + esc(it.id) + '">';
    h += '<span class="site-search-result-title">' + esc(it.pergunta) + '</span>';
    h += '<span class="site-search-result-desc">' + esc(it.resposta) + '</span>';
    if (it.tempo && it.tempo.length > 1) h += '<span role="list" aria-label="Linha do tempo">' + it.tempo.map(function (t) { return '<span role="listitem" class="site-search-result-desc"><strong>' + esc(t.quando) + '</strong>: ' + esc(t.texto) + '</span>'; }).join('') + '</span>';
    h += '<span class="site-search-result-desc">Base legal: ' + esc(it.base) + '.</span>';
    var rotulos = {
      '/documentos-fiscais/rejeicoes-nfe-nfce': 'Abrir a regra da NF-e e NFC-e',
      '/documentos-fiscais/rejeicao-1085-cte-globalizado': 'Conferir a regra do CT-e',
      '/documentos-fiscais/rejeicao-370-nf3e-parana': 'Ver a regra da NF3e no Paraná',
      '/contador-de-prazos': 'Abrir o cronograma',
      '/guias-praticos/split-payment': 'Abrir o guia de split payment',
      '/documentos-fiscais/erros-nfs-e': 'Consultar avisos da NFS-e',
      '/documentos-fiscais/rejeicoes-1101-1170': 'Conferir a mensagem e o documento'
    };
    var rotulo = it.id === 'df-006' && it.ancora !== 'conteudo' ? 'Abrir este aviso' :
      it.id === 'cbs-006' ? 'Conferir a regra dos créditos' : rotulos[it.pagina.replace(/\/$/, '')] || 'Ler no site';
    h += '<a class="site-search-result-meta site-search-ler" href="' + esc(d.href) + '">' + esc(rotulo) + '</a>';
    var rel = (it.relacionadas || []).map(porIdAgora).filter(Boolean).slice(0, 3);
    if (rel.length) h += '<span class="site-search-result-meta">Perguntas relacionadas</span>' + rel.map(botao).join('');
    return h + '</div>';
  }
  function quis(lista) {
    if (!lista || !lista.length) return '';
    estiloQuis();
    return '<div class="site-search-empty site-search-direct site-search-quis" data-sugestoes="' + lista.length + '"><span class="site-search-result-meta">Você quis perguntar?</span>' + lista.map(botao).join('') + '</div>';
  }
  function estiloQuis() {
    if (typeof document === 'undefined' || document.getElementById('estilo-quis')) return;
    var s = document.createElement('style'); s.id = 'estilo-quis';
    s.textContent = '.site-search-quis .site-search-rel{display:block!important;width:100%;min-height:44px;padding:.45rem 0!important;text-align:left}';
    document.head.appendChild(s);
  }

  /* Carregamento sob demanda: o índice só é baixado no primeiro uso. */
  var estado = { motor: null, pedido: false, caminho: '/busca-respostas/indice.json' };
  function carregar(cb) {
    if (estado.motor) { if (cb) cb(estado.motor); return; }
    if (estado.pedido) { if (cb) (estado.fila = estado.fila || []).push(cb); return; }
    estado.pedido = true; estado.fila = cb ? [cb] : [];
    try {
      fetch(estado.caminho, { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j || !Array.isArray(j.itens)) return;
        estado.motor = criar(j);
        estado.fila.forEach(function (f) { try { f(estado.motor); } catch (_) { } });
        estado.fila = [];
      }).catch(function () { estado.pedido = false; });
    } catch (_) { estado.pedido = false; }
  }
  function responderAgora(consulta) { return estado.motor ? estado.motor.responder(consulta) : null; }
  function porIdAgora(id) { return estado.motor ? estado.motor.porId(id) : null; }

  return { criar: criar, carregar: carregar, responder: responderAgora, porId: porIdAgora, cartao: cartao, sugestoesHtml: quis, destino: destino, pronto: function () { return !!estado.motor; }, normalizar: normalizar, tipoDe: tipoDe, CFG: CFG, _estado: estado };
});
