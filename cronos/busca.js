/* ═══════════════════════════════════════════════════════════════════
   busca.js — Busca inteligente do prazosdareforma.com.br
   Fuse.js (fuzzy) + sinônimos editáveis + destaque de trecho +
   sugestões + agrupamento por seção. Sem IA generativa; zero chamada
   externa além do CDN do Fuse.js. Índice e sinônimos em /cronos/.
   A resposta direta e o "Você quis perguntar?" vêm do mesmo motor da Home
   (/busca-respostas/motor.js).
   Carregamento preguiçoso: nada é baixado antes da primeira abertura.
   ═══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';

var FUSE_CDN='https://cdnjs.cloudflare.com/ajax/libs/fuse.js/7.0.0/fuse.min.js';
var URL_INDEX='/cronos/busca_index.json';
var URL_SINONIMOS='/cronos/busca_sinonimos.json';
var DEBOUNCE_MS=200;
var MAX_POR_SECAO=5;
var MAX_SUGESTOES=5;

/* Ajuste fino da tolerância: threshold menor = resultados mais restritos; maior = mais amplos. */
var FUSE_OPTIONS={
  keys:[
    {name:'titulo',weight:0.4},
    {name:'conteudo',weight:0.3},
    {name:'termos',weight:0.2},
    {name:'secao',weight:0.1}
  ],
  threshold:0.35,
  includeScore:true,
  includeMatches:true,
  minMatchCharLength:3,
  ignoreLocation:true
};

var fuse=null, itens=[], gruposSin=[], sugestoesPool=[];
var carregando=null, aberto=false, timerDeb=null, ultimoFoco=null;
var gruposExpandidos={};

/* ── utilitários ─────────────────────────────────────────────────── */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(m){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'})[m];});}
function normalizar(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
/* normaliza preservando o mapeamento de índices para destacar no original */
function normalizarComMapa(s){
  s=String(s||'');var norm='',mapa=[];
  for(var i=0;i<s.length;i++){
    var d=s[i].normalize('NFD');
    for(var j=0;j<d.length;j++){
      var c=d[j];
      if(/[\u0300-\u036f]/.test(c))continue;
      norm+=c.toLowerCase();mapa.push(i);
    }
  }
  return {norm:norm,mapa:mapa,orig:s};
}
function ocorrencias(nm,termos){
  var faixas=[];
  for(var t=0;t<termos.length;t++){
    var q=normalizar(termos[t]);
    if(q.length<2)continue;
    var i=0;
    while((i=nm.norm.indexOf(q,i))>=0){
      var a=nm.mapa[i],b=nm.mapa[Math.min(i+q.length-1,nm.mapa.length-1)]+1;
      faixas.push([a,b]);i+=q.length;
      if(faixas.length>40)break;
    }
  }
  faixas.sort(function(x,y){return x[0]-y[0];});
  var out=[];
  for(var k=0;k<faixas.length;k++){
    if(out.length&&faixas[k][0]<=out[out.length-1][1]){
      out[out.length-1][1]=Math.max(out[out.length-1][1],faixas[k][1]);
    }else out.push(faixas[k].slice());
  }
  return out;
}
function marcarHTML(texto,termos,janela){
  var nm=normalizarComMapa(texto);
  var fx=ocorrencias(nm,termos);
  var ini=0,fim=texto.length;
  if(janela&&texto.length>janela){
    var centro=fx.length?fx[0][0]:0;
    ini=Math.max(0,centro-Math.floor(janela*0.3));
    fim=Math.min(texto.length,ini+janela);
    ini=Math.max(0,fim-janela);
  }
  var html='',pos=ini;
  for(var i=0;i<fx.length;i++){
    var a=Math.max(fx[i][0],ini),b=Math.min(fx[i][1],fim);
    if(b<=ini||a>=fim||b<=a)continue;
    html+=esc(texto.slice(pos,a))+'<mark class="busca-hl">'+esc(texto.slice(a,b))+'</mark>';
    pos=b;
  }
  html+=esc(texto.slice(pos,fim));
  if(ini>0)html='…'+html;
  if(fim<texto.length)html+='…';
  return html;
}
/* Textos do índice que terminam no meio da frase recebem reticências, sem palavra partida. */
function semCorte(t){
  t=String(t||'').replace(/\s+$/,'');
  if(!t||/[.!?:;)\]»"”…]$/.test(t))return t;
  var k=t.lastIndexOf(' ');
  if(k>t.length*0.6)t=t.slice(0,k);
  return t.replace(/[\s,;:.\-\u2013\u2014]+$/,'')+'\u2026';
}
function debounce(fn){
  return function(){
    var args=arguments,ctx=this;
    clearTimeout(timerDeb);
    timerDeb=setTimeout(function(){fn.apply(ctx,args);},DEBOUNCE_MS);
  };
}

/* ── carregamento preguiçoso ─────────────────────────────────────── */
function carregarFuse(){
  return new Promise(function(res,rej){
    if(window.Fuse)return res();
    var s=document.createElement('script');
    s.src=FUSE_CDN;s.async=true;
    s.onload=function(){res();};
    s.onerror=function(){rej(new Error('Falha ao carregar o Fuse.js'));};
    document.head.appendChild(s);
  });
}
function carregarDados(){
  if(carregando)return carregando;
  carregando=Promise.all([
    carregarFuse(),
    fetch(URL_INDEX).then(function(r){if(!r.ok)throw new Error('índice');return r.json();}),
    fetch(URL_SINONIMOS).then(function(r){if(!r.ok)throw new Error('sinônimos');return r.json();}).catch(function(){return {};})
  ]).then(function(res){
    itens=(res[1]&&res[1].itens)||[];
    var sin=res[2]||{};
    gruposSin=[];
    Object.keys(sin).forEach(function(k){
      if(k.charAt(0)==='_')return;
      var vals=Array.isArray(sin[k])?sin[k]:[];
      gruposSin.push([k].concat(vals).map(function(t){return String(t);}));
    });
    fuse=new window.Fuse(itens,FUSE_OPTIONS);
    montarSugestoes();
  });
  return carregando;
}
function montarSugestoes(){
  var vistos={};sugestoesPool=[];
  function add(rotulo,grupo){
    var k=normalizar(rotulo);
    if(!k||vistos[k])return;
    vistos[k]=1;
    sugestoesPool.push({rotulo:rotulo,norm:k,grupo:grupo||null});
  }
  itens.forEach(function(it){
    add(it.titulo,null);
    (it.termos||[]).forEach(function(t){add(t,null);});
  });
  gruposSin.forEach(function(g){g.forEach(function(t){add(t,g);});});
}

/* ── respostas diretas (mesmo motor e mesmo cartão da Home) ──────── */
var URL_MOTOR='/busca-respostas/motor.js';
var motorPedido=false, respostaAtual=null;
function carregarMotor(){
  function indice(){
    window.PrazoRespostas.carregar(function(){if(aberto&&input&&input.value)executar(input.value);});
  }
  if(window.PrazoRespostas){indice();return;}
  if(motorPedido)return;
  motorPedido=true;
  var s=document.createElement('script');
  s.src=URL_MOTOR;s.async=true;
  s.onload=function(){if(window.PrazoRespostas)indice();};
  s.onerror=function(){motorPedido=false;}; /* sem o motor, fica a busca comum */
  document.head.appendChild(s);
}
function blocoResposta(q){
  respostaAtual=null;
  var m=window.PrazoRespostas,n=normalizar(q).trim();
  if(!m||!m.pronto()||n.length<4)return '';
  var r=null;
  try{r=m.responder(q);}catch(_){}
  if(r&&r.item){respostaAtual=r.item;return m.cartao(r.item);}
  var sugestoes=r&&m.sugestoesHtml(r.sugestoes);
  if(sugestoes)return sugestoes;
  return palavrasDe(q).length<2?'':'<div class="site-search-empty" data-sem-resposta="1">Não encontrei uma resposta direta. Veja os resultados da busca do site.</div>';
}
function ligarResposta(){
  overlay.classList.toggle('com-resposta',!!respostaAtual);
  Array.prototype.forEach.call(elRes.querySelectorAll('[data-rel]'),function(b){
    b.addEventListener('click',function(){
      var it=window.PrazoRespostas.porId(b.getAttribute('data-rel'));
      if(!it)return;
      input.value=it.pergunta;executar(it.pergunta);elRes.scrollTop=0;
      var ler=elRes.querySelector('.site-search-ler');
      if(ler)ler.focus({preventScroll:true});
    });
  });
  var ler=elRes.querySelector('.site-search-ler');
  if(ler)ler.addEventListener('click',function(e){
    var it=respostaAtual;
    if(!it)return;
    if(/^\/(imoveis|reforma-tributaria-adiada|documentos-fiscais\/(?:erros-nfs-e|rejeicoes-1101-1170|rejeicoes-nfe-nfce|rejeicao-1085-cte-globalizado|rejeicao-370-nf3e-parana)|guias-praticos\/cnpj-tecnico)/.test(it.pagina)||(PAGINA_PROPRIA.test(it.pagina)&&limpo(it.pagina)!==limpo(location.pathname))){fechar();return;} /* abrem por link comum */
    e.preventDefault();
    var d=window.PrazoRespostas.destino(it);
    irPara({rota:d.rota,ancora:d.slug?'gloss:'+d.slug:it.ancora,titulo:it.pergunta});
  });
}

/* ── expansão por sinônimos ──────────────────────────────────────── */
function contemPalavra(texto,frase){
  var t=' '+texto+' ',f=' '+frase+' ';
  return t.indexOf(f)>=0;
}
function expandirConsulta(q){
  var nq=normalizar(q).trim();
  var extras=[],rotulos=[];
  gruposSin.forEach(function(g){
    var ativa=g.some(function(m){
      var nm=normalizar(m);
      return nm===nq||contemPalavra(nq,nm);
    });
    if(!ativa)return;
    g.forEach(function(m){
      var nm=normalizar(m);
      if(nm!==nq&&!contemPalavra(nq,nm)&&extras.indexOf(m)<0){extras.push(m);rotulos.push(m);}
    });
  });
  return {original:q,extras:extras,rotulos:rotulos};
}

/* ── busca ───────────────────────────────────────────────────────── */
var cacheBusca={};
/* Palavra inteira (rodada de 15/10/2026): o Fuse tolera erro de digitação,
   mas uma palavra curta da busca (até 5 letras) só vale se aparecer inteira
   no item, no singular ou no plural. Assim "DeRE" não encontra "poderes" e
   "IS" não encontra "isenção". Palavras de 6 letras ou mais seguem com a
   tolerância do Fuse. A mesma redução ao singular é usada na busca do topo. */
var PARADAS_PI={'a':1,'o':1,'as':1,'os':1,'da':1,'de':1,'do':1,'das':1,'dos':1,'e':1,'em':1,'na':1,'no':1,'nas':1,'nos':1,'para':1,'por':1,'com':1,'um':1,'uma':1,'ao':1,'aos':1};
function singularPI(w){
  var n=w.length;
  if(n<=3||/^\d+$/.test(w))return w;
  if(/[oa]es$/.test(w))return w.slice(0,-3)+'ao';
  if(n>4&&/ais$/.test(w))return w.slice(0,-2)+'l';
  if(n>4&&/eis$/.test(w))return w.slice(0,-3)+'el';
  if(n>4&&/ois$/.test(w))return w.slice(0,-2)+'l';
  if(/ns$/.test(w))return w.slice(0,-2)+'m';
  if(/[rz]es$/.test(w))return w.slice(0,-2);
  if(/s$/.test(w)&&!/(ss|us|is)$/.test(w))return w.slice(0,-1);
  return w;
}
function palavrasPI(t){
  var out=[];
  normalizar(t).split(/[^a-z0-9]+/).forEach(function(w){if(w)out.push(w);});
  (normalizar(t).match(/[a-z0-9]+(?:-[a-z0-9]+)+/g)||[]).forEach(function(h){out.push(h.replace(/-/g,''));});
  return out;
}
function chavesItem(item){
  if(item._pi)return item._pi;
  var set={},raw=' ';
  palavrasPI([item.titulo,item.conteudo,Array.isArray(item.termos)?item.termos.join(' '):(item.termos||''),item.secao].join(' ')).forEach(function(w){set[singularPI(w)]=1;raw+=w+' ';});
  item._pi={set:set,raw:raw};
  return item._pi;
}
/* Rodada v13 (19/10/2026): consulta curta (até 3 caracteres) ou sigla só vale
   como palavra inteira no título ou no texto do item; termos e seção não contam. */
var SIGLAS_PI={is:1,ibs:1,cbs:1,iss:1,cst:1,cib:1,dere:1,icms:1,cgibs:1,cgsn:1,fcbf:1,dps:1,roc:1,psp:1,pis:1,ipi:1,iof:1,itbi:1,itcmd:1,iptu:1,ipva:1,mei:1,ncm:1,cfop:1,nfe:1,nfse:1,cte:1,nfce:1,dte:1,stf:1,stj:1,carf:1,lc:1,ec:1,ato:1};
function curtaPI(t){return t.length<=3||!!SIGLAS_PI[t];}
function visiveisItem(item){
  if(item._vis)return item._vis;
  var set={};
  palavrasPI([item.titulo,item.conteudo].join(' ')).forEach(function(w){set[singularPI(w)]=1;});
  item._vis=set;return set;
}
function consultaCurta(q){
  var toks=palavrasPI(q).filter(function(t){return !PARADAS_PI[t];});
  return toks.length===1&&curtaPI(toks[0]);
}
function passaPalavraInteira(item,consulta){
  var toks=palavrasPI(consulta).filter(function(t){return !PARADAS_PI[t]&&(t.length>1||/\d/.test(t));});
  var k=chavesItem(item);
  for(var i=0;i<toks.length;i++){
    var t=toks[i];
    if(curtaPI(t)){if(visiveisItem(item)[singularPI(t)])continue;return false;}
    if(t.length>=6)continue;
    if(k.set[singularPI(t)])continue;
    if(t.length===5&&k.raw.indexOf(' '+t)>=0)continue;
    return false;
  }
  return true;
}
function fuseSearch(consulta){
  var k=normalizar(consulta);
  if(k in cacheBusca)return cacheBusca[k];
  var r=fuse.search(consulta).filter(function(x){return passaPalavraInteira(x.item,consulta);});
  /* limita o cache para não crescer indefinidamente numa sessão longa */
  var chaves=Object.keys(cacheBusca);
  if(chaves.length>120)delete cacheBusca[chaves[0]];
  cacheBusca[k]=r;
  return r;
}
/* Busca em duas fases para manter a resposta abaixo de 100ms:
   - fase 1 (síncrona): apenas a consulta literal, uma única chamada ao
     Fuse; renderiza de imediato;
   - fase 2 (assíncrona, opcional): expande os sinônimos e devolve a
     lista aumentada num tique seguinte, sem travar a digitação.
   Se `comSinonimos` for true (uso de teste/benchmark), roda tudo junto. */
function montarLista(mapa,viaSinonimo,rotulos,extras){
  var lista=Object.keys(mapa).map(function(id){
    var e=mapa[id];
    return {item:e.item,score:e.score,sinonimo:viaSinonimo[id]||null};
  });
  lista.sort(function(a,b){return a.score-b.score;});
  var sinonimosUteis=rotulos.filter(function(r){
    return lista.some(function(e){return e.sinonimo===r;});
  });
  return {resultados:lista,termosDestaque:[extras.original].concat(extras.lista),sinonimosUteis:sinonimosUteis};
}
/* Palavras de ligação ignoradas nas consultas com mais de uma palavra. */
var PARADAS={'a':1,'o':1,'as':1,'os':1,'da':1,'de':1,'do':1,'das':1,'dos':1,'e':1,'em':1,'na':1,'no':1,'nas':1,'nos':1,'para':1,'por':1,'com':1,'um':1,'uma':1,'ao':1,'aos':1};
function palavrasDe(q){
  return normalizar(q).split(/\s+/).filter(function(t){return t&&t.length>2&&!PARADAS[t];});
}
/* Consulta com duas ou mais palavras: cada palavra é buscada em separado.
   Itens com todas as palavras entram com nota melhor; sem nenhum assim, valem os que têm a maioria delas. */
function buscarPorPalavras(q,mapa){
  var pal=palavrasDe(q);
  if(pal.length<2)return;
  var cont={},soma={},itemPor={};
  pal.forEach(function(t){
    var vistos={};
    fuseSearch(t).forEach(function(r){
      var id=r.item.id;
      if(vistos[id])return;
      vistos[id]=1;itemPor[id]=r.item;
      cont[id]=(cont[id]||0)+1;soma[id]=(soma[id]||0)+r.score;
    });
  });
  var ids=Object.keys(cont),alvo=pal.length;
  if(!ids.some(function(id){return cont[id]===alvo;}))alvo=Math.ceil(pal.length/2);
  ids.forEach(function(id){
    if(cont[id]<alvo)return;
    var nota=(soma[id]/cont[id])*0.5-(cont[id]===pal.length?0.05:0);
    if(nota<0)nota=0;
    if(!(id in mapa)||nota<mapa[id].score)mapa[id]={score:nota,item:itemPor[id]};
  });
}
function buscarLiteral(q){
  var mapa={},viaSinonimo={};
  fuseSearch(q).forEach(function(r){
    mapa[r.item.id]={score:r.score,item:r.item};
  });
  buscarPorPalavras(q,mapa);
  return {mapa:mapa,viaSinonimo:viaSinonimo};
}
function aplicarSinonimos(estado,exp){
  var soTitulo=consultaCurta(exp.original);
  exp.extras.forEach(function(t){
    var nt=' '+palavrasPI(t).join(' ')+' ';
    fuseSearch(t).forEach(function(r){
      /* Sigla: a forma por extenso só traz o item quando aparece no título. */
      if(soTitulo&&(' '+palavrasPI(r.item.titulo).join(' ')+' ').indexOf(nt)<0)return;
      var id=r.item.id;
      if(!(id in estado.mapa)||r.score<estado.mapa[id].score){estado.mapa[id]={score:r.score,item:r.item};}
      if(!(id in estado.viaSinonimo))estado.viaSinonimo[id]=t;
    });
  });
}
function buscar(q,comSinonimos){
  var exp=expandirConsulta(q);
  var estado=buscarLiteral(exp.original);
  if(comSinonimos!==false)aplicarSinonimos(estado,exp);
  var r=montarLista(estado.mapa,estado.viaSinonimo,exp.rotulos,{original:exp.original,lista:exp.extras});
  r._exp=exp;r._estado=estado;
  return r;
}

/* ── navegação até o item ────────────────────────────────────────── */
function tentar(fn,vezes,intervalo){
  var n=0;
  (function passo(){
    var ok=false;
    try{ok=fn();}catch(_){}
    if(ok)return;
    if(++n<(vezes||25))setTimeout(passo,intervalo||120);
  })();
}
/* Páginas com HTML próprio, sem a casca da página inicial. */
var PAGINA_PROPRIA=/^\/(?:contador-de-prazos|contencioso-tributario|guias-praticos\/(?:split-payment|obrigacoes-acessorias))(?:[\/?#]|$)/;
function limpo(rota){return String(rota||'').split(/[?#]/)[0].replace(/\/+$/,'')||'/';}
/* Endereço completo, já com o trecho, quando o resultado não pode ser aberto dentro da página atual. */
function enderecoDireto(item){
  var r=String(item.rota||''),a=String(item.ancora||''),p=limpo(r);
  if(r.charAt(0)!=='/'||r.charAt(1)==='/'||p===limpo(location.pathname))return '';
  if(typeof window.routeOpenTarget==='function'&&!PAGINA_PROPRIA.test(r))return ''; /* a casca abre a seção */
  if(a.indexOf('gloss:')===0)return '/glossario/?termo='+encodeURIComponent(a.slice(6));
  if(a.indexOf(':')>=0)a='';
  return (p==='/'?'/':p+'/')+(a?'#'+a:'');
}
function ativarSecao(rota){
  try{
    /* Mesma abertura da busca do topo: guia pelo endereço do guia, seção pela rota da seção. */
    if(typeof window.routeOpenTarget==='function'){
      var r0=window.routeOpenTarget(rota);
      if(r0)return r0;
    }else if(typeof window.routeForTarget==='function'&&typeof window.routeOpenSection==='function'){
      var r=window.routeForTarget(rota);
      if(r){window.routeOpenSection(r,true,false);return r;}
    }
    /* Destino fora das seções desta página: navegação normal, como na busca do topo. */
    var alvo=String(rota||'');
    if(alvo.charAt(0)==='/'){
      var atual=(location.pathname+location.search).replace(/\/+$/,'')||'/';
      if((alvo.split('#')[0].replace(/\/+$/,'')||'/')!==atual)location.href=alvo;
    }
  }catch(_){}
  return null;
}
function expandirAncestrais(el){
  var node=el;
  while(node&&node!==document.body){
    var oculto=false;
    try{oculto=getComputedStyle(node).display==='none';}catch(_){}
    if(oculto&&node.id){
      var trig=document.querySelector('[aria-controls="'+node.id+'"]');
      if(trig&&trig.getAttribute('aria-expanded')!=='true'){try{trig.click();}catch(_){}}
    }
    node=node.parentElement;
  }
}
function flash(el){
  el.classList.remove('busca-flash');
  void el.offsetWidth;
  el.classList.add('busca-flash');
  setTimeout(function(){el.classList.remove('busca-flash');},2600);
}
function rolarAte(el){
  expandirAncestrais(el);
  setTimeout(function(){
    try{el.scrollIntoView({behavior:'smooth',block:'center'});}catch(_){el.scrollIntoView();}
    var top=el.closest?el.closest('[role="button"][aria-expanded]'):null;
    if(top&&top.getAttribute('aria-expanded')==='false'){try{top.click();}catch(_){}}
    flash(el);
  },80);
}
function localizarPorTitulo(titulo,raiz){
  var alvoN=normalizar(titulo).replace(/…$/,'').trim();
  if(alvoN.length<3)return null;
  var esc2=raiz||document.body;
  var todos=esc2.querySelectorAll('h2,h3,h4,h5,.card-id,.pl-id,.dn-item-name,.inn-card-name,.gloss-card h3,.rep-toggle,.cd-mini-id');
  var melhor=null;
  for(var i=0;i<todos.length;i++){
    var t=normalizar(todos[i].textContent).trim();
    if(!t)continue;
    if(t===alvoN||t.indexOf(alvoN)===0||alvoN.indexOf(t)===0){melhor=todos[i];break;}
  }
  if(melhor)return melhor;
  /* varredura genérica em folhas de texto */
  var w=document.createTreeWalker(esc2,NodeFilter.SHOW_ELEMENT,null,false);
  var node;
  while((node=w.nextNode())){
    if(node.childElementCount>0)continue;
    var tt=normalizar(node.textContent).trim();
    if(tt&&(tt===alvoN||tt.indexOf(alvoN)===0)&&tt.length<alvoN.length+40)return node;
  }
  return null;
}
function irPara(item){
  fechar();
  /* Páginas da área educacional abrem por navegação normal. */
  if(item.externo&&String(item.rota||'').charAt(0)==='/'&&String(item.rota).charAt(1)!=='/'){location.href=item.rota;return;}
  var direto=enderecoDireto(item);
  if(direto){location.href=direto;return;}
  var a=String(item.ancora||'');
  /* Página própria já aberta: o trecho que ainda não está na tela (prazo passado, cartão de guia) é mostrado pela âncora. */
  if(a&&a.indexOf(':')<0&&PAGINA_PROPRIA.test(location.pathname)&&!document.getElementById(a)){location.hash='#'+a;return;}
  var rota=ativarSecao(item.rota);
  if(a.indexOf('gloss:')===0){
    var slug=a.slice(6);
    tentar(function(){
      if(typeof window.glossGoTo==='function'){window.glossGoTo(slug);return true;}
      return false;
    });
    return;
  }
  if(a.indexOf('qcg:')===0){
    var n=parseInt(a.slice(4),10);
    tentar(function(){
      if(typeof window.qcGameGo==='function'){window.qcGameGo(n-1);return true;}
      return false;
    });
    return;
  }
  if(a.indexOf('imv:')===0){
    var iSlide=a.slice(4);
    tentar(function(){
      var b=document.querySelector('#imvPicker [data-i="'+iSlide+'"]');
      if(b){b.click();b.scrollIntoView({block:'center'});return true;}
      return false;
    });
    return;
  }
  if(a.indexOf('cof:')===0){
    var resto=a.slice(4),sep=resto.indexOf('|');
    var cat=resto.slice(0,sep),termo=resto.slice(sep+1);
    tentar(function(){
      var sel=document.getElementById('cof-cat'),inp=document.getElementById('cof-q');
      if(!sel||!inp)return false;
      sel.value=cat;
      try{sel.dispatchEvent(new Event('change',{bubbles:true}));}catch(_){}
      inp.value=termo;
      try{inp.dispatchEvent(new Event('input',{bubbles:true}));}catch(_){}
      var lista=document.getElementById('cof-list');
      if(lista)rolarAte(lista);
      return true;
    });
    return;
  }
  /* genérico: id declarado -> localizar por título -> topo da seção */
  tentar(function(){
    var el=a?document.getElementById(a):null;
    if(!el){
      var raiz=rota?document.getElementById(rota.bodyId):null;
      el=localizarPorTitulo(item.titulo,raiz);
    }
    if(!el)return false;
    rolarAte(el);
    return true;
  },20,150);
}

/* ── interface ───────────────────────────────────────────────────── */
var overlay,input,elSug,elStatus,elRes;
var sugAtivas=[],sugIndice=-1;

function css(){
  var s=document.createElement('style');
  s.textContent=
'#busca-nav-btn{display:inline-flex;align-items:center;gap:6px;background:none;border:0;cursor:pointer;font:inherit;color:inherit}'+
'#busca-nav-btn svg{width:14px;height:14px;flex:none}'+
'#busca-overlay{position:fixed;inset:0;z-index:10000;background:rgba(6,13,22,.72);backdrop-filter:blur(3px);display:flex;align-items:flex-start;justify-content:center;padding:9vh 16px 16px}'+
'#busca-overlay[hidden]{display:none}'+
'.busca-caixa{width:100%;max-width:720px;background:var(--bg2,#12233a);border:1px solid var(--bd2,rgba(245,240,232,.2));border-radius:var(--rl,11px);box-shadow:0 24px 64px rgba(0,0,0,.55);overflow:hidden;display:flex;flex-direction:column;max-height:82vh}'+
'.busca-campo{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--bd,rgba(245,240,232,.1))}'+
'.busca-campo svg{width:18px;height:18px;color:var(--gold,#c9a84c);flex:none}'+
'#busca-input{flex:1;background:none;border:0;outline:0;color:var(--tx,#f5f0e8);font:400 1.05rem/1.4 var(--font-body,sans-serif)}'+
'#busca-input::placeholder{color:var(--tx3,#76828e)}'+
'.busca-esc{flex:none;border:1px solid var(--bd2,rgba(245,240,232,.2));border-radius:5px;background:none;color:var(--tx3,#76828e);font:600 .68rem/1 var(--font-mono,monospace);padding:5px 8px;cursor:pointer}'+
'.busca-esc:hover{color:var(--tx,#f5f0e8);border-color:var(--gold,#c9a84c)}'+
'#busca-sugestoes{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 0}'+
'#busca-sugestoes:empty{display:none}'+
'.busca-sug{border:1px solid var(--bd2,rgba(245,240,232,.2));background:var(--bg3,#1e2d3d);color:var(--tx2,#a8b4c0);border-radius:999px;padding:4px 12px;font:600 .78rem/1.3 var(--font-body,sans-serif);cursor:pointer}'+
'.busca-sug:hover,.busca-sug.ativa{border-color:var(--gold,#c9a84c);color:var(--tx,#f5f0e8)}'+
'#busca-status{padding:10px 16px 4px;color:var(--tx3,#76828e);font:400 .8rem/1.4 var(--font-body,sans-serif)}'+
'#busca-status:empty{display:none}'+
'#busca-status b{color:var(--gold,#c9a84c);font-weight:600}'+
'#busca-resultados{overflow-y:auto;padding:8px 16px 16px}'+
'.busca-grupo{margin:14px 0 4px}'+
'.busca-grupo-titulo{font:700 .72rem/1 var(--font-body,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:var(--gold,#c9a84c);margin:0 0 8px;display:flex;align-items:baseline;gap:8px}'+
'.busca-grupo-n{color:var(--tx3,#76828e);letter-spacing:0;text-transform:none;font-weight:400}'+
'.busca-item{display:block;width:100%;text-align:left;background:var(--bg3,#1e2d3d);border:1px solid var(--bd,rgba(245,240,232,.1));border-radius:var(--r,7px);padding:10px 12px;margin:0 0 8px;cursor:pointer;color:inherit;font:inherit}'+
'.busca-item:hover,.busca-item:focus-visible{border-color:var(--gold,#c9a84c)}'+
'.busca-item-titulo{font:600 .95rem/1.35 var(--font-body,sans-serif);color:var(--tx,#f5f0e8);margin:0 0 3px}'+
'.busca-item-trecho{font:400 .84rem/1.5 var(--font-body,sans-serif);color:var(--tx2,#a8b4c0);margin:0}'+
'.busca-item-meta{font:400 .72rem/1.4 var(--font-body,sans-serif);color:var(--tx3,#76828e);margin:4px 0 0}'+
'mark.busca-hl{background:#f5d76e;color:#1c1a14;border-radius:2px;padding:0 1px}'+
'.busca-vermais{background:none;border:1px dashed var(--bd2,rgba(245,240,232,.2));border-radius:var(--r,7px);color:var(--tx2,#a8b4c0);font:600 .78rem/1 var(--font-body,sans-serif);padding:8px 12px;width:100%;cursor:pointer;margin:0 0 8px}'+
'.busca-vermais:hover{border-color:var(--gold,#c9a84c);color:var(--tx,#f5f0e8)}'+
'.busca-vazio{padding:22px 4px;color:var(--tx2,#a8b4c0);font:400 .92rem/1.6 var(--font-body,sans-serif)}'+
'.busca-vazio-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}'+
'.busca-flash{outline:2px solid var(--gold,#c9a84c);outline-offset:3px;transition:outline-color 1.2s ease}'+
'#busca-resultados .site-search-direct{display:flex;flex-direction:column;gap:.3rem;margin:4px 0 8px;padding:.75rem .92rem;background:var(--pr-fundo,#fff);border:2px solid var(--pr-cab,#142843);text-align:left}'+
'#busca-resultados div.site-search-empty:not(.site-search-direct){padding:4px 0 8px;color:var(--tx2,#a8b4c0)!important;font:400 .84rem/1.5 var(--font-body,sans-serif)}'+
'#busca-overlay.com-resposta{padding-top:8px;padding-bottom:8px}'+
'#busca-overlay.com-resposta .busca-caixa{max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px)}'+
'#busca-overlay.com-resposta #busca-sugestoes{display:none}'+
'.pdr-barra .pdr-barra-buscar{order:9;margin-left:auto;display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;border:1px solid #fdf8ec;border-radius:999px;background:#fdf8ec;color:#14365e;font:inherit;padding:.2rem .8rem;cursor:pointer}'+
'.pdr-barra .pdr-barra-buscar svg{width:13px;height:13px;flex:none}'+
'@media(max-width:640px){#busca-overlay{padding:4vh 8px 8px}.busca-campo{padding:12px}.pdr-barra .pdr-barra-buscar{order:0;margin-left:0;padding:.14rem .6rem}}';
  document.head.appendChild(s);
}
function svgLupa(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="16.5" y1="16.5" x2="21" y2="21"></line></svg>';}

function montarBotao(){
  var nav=document.querySelector('.site-nav');
  if(!nav||document.getElementById('busca-nav-btn'))return;
  var sep=document.createElement('span');
  sep.className='site-nav-sep';sep.setAttribute('aria-hidden','true');
  var btn=document.createElement('button');
  btn.type='button';btn.id='busca-nav-btn';btn.className='site-nav-link';
  btn.setAttribute('aria-label','Buscar no site (atalho: Ctrl+K ou /)');
  btn.innerHTML=svgLupa()+'<span class="site-nav-full">Buscar</span>';
  btn.addEventListener('click',abrir);
  nav.appendChild(sep);nav.appendChild(btn);
}
/* A barra do topo das páginas internas é criada depois; o botão entra quando ela aparece.
   Na Home não entra nada: a busca dela fica no topo da página. */
function montarBotaoBarra(){
  var barra=document.querySelector('.pdr-barra');
  if(!barra)return false;
  if(location.pathname==='/'||barra.querySelector('.pdr-barra-buscar'))return true;
  var campo=barra.querySelector('input[type=search]');
  if(campo){ /* barra que já tem campo: ele abre esta busca */
    var usar=function(e){e.preventDefault();e.stopImmediatePropagation();var v=campo.value.trim();abrir();if(v){input.value=v;executar(v);}campo.value='';};
    campo.addEventListener('click',usar);
    campo.form.addEventListener('submit',usar,true);
    return true;
  }
  var btn=document.createElement('button');
  btn.type='button';btn.className='pdr-barra-buscar';
  btn.setAttribute('aria-label','Buscar no site (atalho: Ctrl+K ou /)');
  btn.innerHTML=svgLupa()+'<span>Buscar</span>';
  btn.addEventListener('click',abrir);
  var nome=barra.querySelector('.pdr-barra-nome');
  barra.insertBefore(btn,nome?nome.nextSibling:barra.firstChild);
  return true;
}
function montarOverlay(){
  if(document.getElementById('busca-overlay'))return;
  overlay=document.createElement('div');
  overlay.id='busca-overlay';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-label','Busca no site');
  overlay.hidden=true;
  overlay.innerHTML=
    '<div class="busca-caixa">'+
      '<div class="busca-campo">'+svgLupa()+
        '<input id="busca-input" type="search" autocomplete="off" spellcheck="false" placeholder="Buscar em todo o site — IBS, CBS, split payment, cashback…" aria-label="Termo de busca">'+
        '<button type="button" class="busca-esc" aria-label="Fechar busca">ESC</button>'+
      '</div>'+
      '<div id="busca-sugestoes" role="listbox" aria-label="Sugestões de termos"></div>'+
      '<div id="busca-status" aria-live="polite"></div>'+
      '<div id="busca-resultados"></div>'+
    '</div>';
  document.body.appendChild(overlay);
  input=overlay.querySelector('#busca-input');
  elSug=overlay.querySelector('#busca-sugestoes');
  elStatus=overlay.querySelector('#busca-status');
  elRes=overlay.querySelector('#busca-resultados');
  overlay.addEventListener('mousedown',function(e){if(e.target===overlay)fechar();});
  overlay.addEventListener('keydown',function(e){
    if(e.key!=='Tab')return;
    var foc=overlay.querySelectorAll('button,input,[href],[tabindex]:not([tabindex="-1"])');
    foc=Array.prototype.filter.call(foc,function(el){return el.offsetParent!==null&&!el.disabled;});
    if(!foc.length)return;
    var first=foc[0],last=foc[foc.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  });
  overlay.querySelector('.busca-esc').addEventListener('click',fechar);
  input.addEventListener('input',debounce(function(){executar(input.value);}));
  input.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      if(!sugAtivas.length)return;
      e.preventDefault();
      sugIndice=(sugIndice+(e.key==='ArrowDown'?1:-1)+sugAtivas.length)%sugAtivas.length;
      pintarSugestoes();
    }else if(e.key==='Enter'&&sugIndice>=0&&sugAtivas[sugIndice]){
      e.preventDefault();
      aplicarSugestao(sugAtivas[sugIndice].rotulo);
    }
  });
}
function abrir(){
  ultimoFoco=document.activeElement;
  montarOverlay();
  overlay.hidden=false;aberto=true;
  input.focus();input.select();
  carregarMotor();
  if(!fuse){
    elStatus.textContent='Carregando o índice de busca…';
    carregarDados().then(function(){
      elStatus.textContent='';
      if(input.value)executar(input.value);
    }).catch(function(){
      elStatus.textContent='Não foi possível carregar a busca. Verifique a conexão e tente novamente.';
    });
  }
}
function fechar(){
  if(!overlay)return;
  overlay.hidden=true;aberto=false;
  if(ultimoFoco&&ultimoFoco.focus)try{ultimoFoco.focus();}catch(_){}
}
function aplicarSugestao(rotulo){
  input.value=rotulo;
  input.focus();
  executar(rotulo);
}
function pintarSugestoes(){
  elSug.innerHTML=sugAtivas.map(function(s,i){
    return '<button type="button" role="option" aria-selected="'+(i===sugIndice)+'" class="busca-sug'+(i===sugIndice?' ativa':'')+'" data-i="'+i+'">'+esc(s.rotulo)+'</button>';
  }).join('');
  Array.prototype.forEach.call(elSug.children,function(b){
    b.addEventListener('click',function(){aplicarSugestao(sugAtivas[+this.getAttribute('data-i')].rotulo);});
  });
}
function calcularSugestoes(q){
  var nq=normalizar(q).trim();
  if(nq.length<2)return [];
  var comeca=[],contem=[],vistos={};
  function add(lista,s){
    if(vistos[s.norm])return;
    vistos[s.norm]=1;lista.push(s);
  }
  for(var i=0;i<sugestoesPool.length;i++){
    var s=sugestoesPool[i];
    if(s.norm===nq)continue;
    if(s.norm.indexOf(nq)===0)add(comeca,s);
    else if(s.norm.indexOf(nq)>0)add(contem,s);
  }
  var base=comeca.concat(contem);
  /* expande: se a sugestão pertence a um grupo de sinônimos, oferece
     também os demais membros do grupo (digitar "fracion" sugere
     "split payment") */
  var out=[],outV={};
  for(var j=0;j<base.length&&out.length<MAX_SUGESTOES;j++){
    var s2=base[j];
    if(!outV[s2.norm]){outV[s2.norm]=1;out.push(s2);}
    if(s2.grupo){
      for(var k=0;k<s2.grupo.length&&out.length<MAX_SUGESTOES;k++){
        var m=s2.grupo[k],nm=normalizar(m);
        if(nm!==nq&&!outV[nm]){outV[nm]=1;out.push({rotulo:m,norm:nm,grupo:s2.grupo});}
      }
    }
  }
  return out.slice(0,MAX_SUGESTOES);
}
function executar(q){
  q=String(q||'').trim();
  gruposExpandidos={};
  sugIndice=-1;
  if(!fuse){return;}
  elRes.scrollTop=0;
  if(q.length<2){
    sugAtivas=[];elSug.innerHTML='';elStatus.textContent='';elRes.innerHTML='';overlay.classList.remove('com-resposta');
    return;
  }
  sugAtivas=calcularSugestoes(q);
  pintarSugestoes();
  /* fase 1: literal, imediata */
  var exp=expandirConsulta(q);
  var estado=buscarLiteral(exp.original);
  var r1=montarLista(estado.mapa,estado.viaSinonimo,exp.rotulos,{original:exp.original,lista:exp.extras});
  pintarResultados(q,r1);
  /* fase 2: sinônimos, num tique seguinte, só se houver expansão */
  if(exp.extras.length){
    var qFixo=q;
    setTimeout(function(){
      if(input.value.trim()!==qFixo)return; /* usuário já digitou outra coisa */
      aplicarSinonimos(estado,exp);
      var r2=montarLista(estado.mapa,estado.viaSinonimo,exp.rotulos,{original:exp.original,lista:exp.extras});
      pintarResultados(qFixo,r2);
    },0);
  }
}
function pintarResultados(q,r){
  var topo=blocoResposta(q);
  if(!r.resultados.length){
    elStatus.textContent='Nenhum resultado para \u201c'+q+'\u201d';
    elRes.innerHTML=respostaAtual?topo:topo+
      '<div class="busca-vazio">Nenhum resultado para &ldquo;<b>'+esc(q)+'</b>&rdquo;. Tente uma palavra só, como anterioridade, imunidade ou IBS.'+
      '<div class="busca-vazio-links">'+
        [['Material para Concursos','/material-para-concursos-publicos/'],['Glossário','/glossario'],['Contador de Prazos','/contador-de-prazos'],['Guias Práticos','/guias-praticos']].map(function(l){
          return '<button type="button" class="busca-sug" data-rota="'+l[1]+'">'+l[0]+'</button>';
        }).join('')+
      '</div></div>';
    Array.prototype.forEach.call(elRes.querySelectorAll('[data-rota]'),function(b){
      b.addEventListener('click',function(){fechar();ativarSecao(this.getAttribute('data-rota'));});
    });
    ligarResposta();
    return;
  }
  var st=r.resultados.length+(r.resultados.length===1?' resultado':' resultados')+' para \u201c'+q+'\u201d';
  elStatus.innerHTML=esc(st)+(r.sinonimosUteis.length?' &middot; Também encontrado em: <b>'+r.sinonimosUteis.map(esc).join('</b>, <b>')+'</b>':'');
  /* agrupar por seção, ordenado pelo melhor resultado de cada grupo */
  var grupos={},ordem=[];
  r.resultados.forEach(function(e){
    var s=e.item.secao||'Outros';
    if(!grupos[s]){grupos[s]=[];ordem.push(s);}
    grupos[s].push(e);
  });
  var html='';
  ordem.forEach(function(s){
    var lst=grupos[s];
    var mostrar=gruposExpandidos[s]?lst.length:Math.min(lst.length,MAX_POR_SECAO);
    html+='<div class="busca-grupo"><h3 class="busca-grupo-titulo">'+esc(s)+' <span class="busca-grupo-n">'+lst.length+'</span></h3>';
    for(var i=0;i<mostrar;i++){
      var it=lst[i].item;
      var tituloHTML=marcarHTML(it.titulo,r.termosDestaque,0);
      var trechoHTML=marcarHTML(semCorte(it.conteudo),r.termosDestaque,170);
      var via=lst[i].sinonimo?'<p class="busca-item-meta">via sinônimo: '+esc(lst[i].sinonimo)+'</p>':'';
      html+='<button type="button" class="busca-item" data-id="'+esc(it.id)+'">'+
        '<p class="busca-item-titulo">'+tituloHTML+'</p>'+
        (trechoHTML?'<p class="busca-item-trecho">'+trechoHTML+'</p>':'')+via+
      '</button>';
    }
    if(lst.length>mostrar){
      html+='<button type="button" class="busca-vermais" data-grupo="'+esc(s)+'">ver mais '+(lst.length-mostrar)+' em '+esc(s)+'</button>';
    }
    html+='</div>';
  });
  elRes.innerHTML=topo+html;
  ligarResposta();
  var porId={};
  r.resultados.forEach(function(e){porId[e.item.id]=e.item;});
  Array.prototype.forEach.call(elRes.querySelectorAll('.busca-item'),function(b){
    b.addEventListener('click',function(){
      var it=porId[this.getAttribute('data-id')];
      if(it)irPara(it);
    });
  });
  Array.prototype.forEach.call(elRes.querySelectorAll('.busca-vermais'),function(b){
    b.addEventListener('click',function(){
      gruposExpandidos[this.getAttribute('data-grupo')]=true;
      pintarResultados(q,r);
    });
  });
}

/* ── atalhos e inicialização ─────────────────────────────────────── */
function atalhos(e){
  if(e.key==='Escape'&&aberto){fechar();return;}
  var alvo=e.target;
  var digitando=alvo&&(alvo.tagName==='INPUT'||alvo.tagName==='TEXTAREA'||alvo.isContentEditable);
  if((e.ctrlKey||e.metaKey)&&(e.key==='k'||e.key==='K')){e.preventDefault();aberto?fechar():abrir();return;}
  if(e.key==='/'&&!digitando&&!aberto){e.preventDefault();abrir();}
}
function iniciar(){
  css();
  montarBotao();
  tentar(montarBotaoBarra,25,200);
  document.addEventListener('keydown',atalhos);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);
else iniciar();

/* Autodiagnóstico simples, no padrão window.cronosAbrirCard */
window.buscaAbrir=abrir;
/* Uso exclusivo de teste: mede o custo do pipeline (Fuse + sinônimos +
   agrupamento) sem o debounce nem a renderização do DOM. */
window.__buscaBench=function(q,comSinonimos){
  if(!fuse)return -1;
  var r=buscar(q,comSinonimos);
  var grupos={};
  r.resultados.forEach(function(e){var s=e.item.secao||'Outros';(grupos[s]=grupos[s]||[]).push(e);});
  return r.resultados.length;
};
window.buscaDiagnostico=function(){
  return {
    botao:!!document.getElementById('busca-nav-btn'),
    fuseCarregado:!!window.Fuse,
    itensIndexados:itens.length,
    gruposSinonimos:gruposSin.length
  };
};
})();
