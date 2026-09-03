/* ═══════════════════════════════════════════════════════════════════
   busca.js — Busca inteligente do prazosdareforma.com.br
   Fuse.js (fuzzy) + sinônimos editáveis + destaque de trecho +
   sugestões + agrupamento por seção. Sem IA generativa; zero chamada
   externa além do CDN do Fuse.js. Índice e sinônimos em /cronos/.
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
function fuseSearch(consulta){
  var k=normalizar(consulta);
  if(k in cacheBusca)return cacheBusca[k];
  var r=fuse.search(consulta);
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
function buscarLiteral(q){
  var mapa={},viaSinonimo={};
  fuseSearch(q).forEach(function(r){
    mapa[r.item.id]={score:r.score,item:r.item};
  });
  return {mapa:mapa,viaSinonimo:viaSinonimo};
}
function aplicarSinonimos(estado,exp){
  exp.extras.forEach(function(t){
    fuseSearch(t).forEach(function(r){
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
function ativarSecao(rota){
  try{
    if(typeof window.routeForTarget==='function'&&typeof window.routeOpenSection==='function'){
      var r=window.routeForTarget(rota);
      if(r){window.routeOpenSection(r,true,false);return r;}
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
  var a=String(item.ancora||'');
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
'#busca-overlay{position:fixed;inset:0;z-index:9000;background:rgba(6,13,22,.72);backdrop-filter:blur(3px);display:flex;align-items:flex-start;justify-content:center;padding:9vh 16px 16px}'+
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
'@media(max-width:560px){#busca-overlay{padding:4vh 8px 8px}.busca-campo{padding:12px}}';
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
  if(q.length<2){
    sugAtivas=[];elSug.innerHTML='';elStatus.textContent='';elRes.innerHTML='';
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
  if(!r.resultados.length){
    elStatus.textContent='Nenhum resultado para \u201c'+q+'\u201d';
    elRes.innerHTML=
      '<div class="busca-vazio">Nenhum resultado para &ldquo;<b>'+esc(q)+'</b>&rdquo;. Tente: IBS, CBS, split payment, FCBF.'+
      '<div class="busca-vazio-links">'+
        [['Glossário','/glossario'],['Contador de Prazos','/contador-de-prazos'],['Guias Práticos','/guias-praticos'],['Calculadora Oficial','/calculadoraoficial']].map(function(l){
          return '<button type="button" class="busca-sug" data-rota="'+l[1]+'">'+l[0]+'</button>';
        }).join('')+
      '</div></div>';
    Array.prototype.forEach.call(elRes.querySelectorAll('[data-rota]'),function(b){
      b.addEventListener('click',function(){fechar();ativarSecao(this.getAttribute('data-rota'));});
    });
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
      var trechoHTML=marcarHTML(it.conteudo||'',r.termosDestaque,170);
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
  elRes.innerHTML=html;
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
