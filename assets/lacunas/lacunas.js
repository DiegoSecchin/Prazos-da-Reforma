/* Lacunas Normativas (v43). Monta placar, filtros e cartões a partir de
   /assets/lacunas/lacunas-dados.json (endereço em data-fonte). Atualizações
   futuras mexem só no JSON. Os dados só são lidos quando a seção aparece.
   Âncoras estáveis: #lacuna-<id> (cartão) e lc-d-<id> (detalhe, usado pela busca). */
(function(){
  'use strict';
  var raiz=document.getElementById('lacunas');
  if(!raiz) return;
  var ROTA='/delegacoes-normativas';

  var ICONES={
    cumprida:'<svg class="lc-ico lc-ico--cumprida" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M5.8 10.3l2.7 2.7 5.7-5.9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    parcial:'<svg class="lc-ico lc-ico--parcial" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 1.8a8.2 8.2 0 0 0 0 16.4z" fill="currentColor"/></svg>',
    pendente:'<svg class="lc-ico lc-ico--pendente" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3.2 2.6"/><path d="M10 5.6v4.8l3 1.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };
  var MAIS='<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.5v11M2.5 8h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  var el={
    placar:raiz.querySelector('.lc-placar'),
    busca:document.getElementById('lc-busca'),
    norma:document.getElementById('lc-norma'),
    contagem:document.getElementById('lc-contagem'),
    limpar:document.getElementById('lc-limpar'),
    lista:document.getElementById('lc-lista'),
    criterios:document.getElementById('lc-criterios-lista')
  };
  var dados=null,estado={situacao:'',norma:'',texto:''},pedido=false,cartoes=[];

  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function norm(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();}
  function sit(id){for(var i=0;i<dados.situacoes.length;i++){if(dados.situacoes[i].id===id)return dados.situacoes[i];}return null;}
  function naRota(){return location.pathname.replace(/\/+$/,'')===ROTA;}
  function hashLacuna(){var h=(location.hash||'').slice(1);return /^lacuna-/.test(h)?decodeURIComponent(h):'';}

  /* Carga sob demanda: rota da seção, link #lacuna-... ou seção aberta em outra página. */
  function visivel(){return !!(raiz.offsetParent||raiz.getClientRects().length);}
  function carregar(){
    if(pedido) return;
    pedido=true;
    var url=raiz.getAttribute('data-fonte');
    var falha=function(){el.lista.innerHTML='<p class="lc-vazio">Não foi possível carregar as lacunas.</p>';};
    if(!window.fetch){falha();return;}
    fetch(url,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}).then(iniciar).catch(falha);
  }
  function vigiar(){
    if(naRota()||hashLacuna()||visivel()){carregar();return;}
    if(!window.MutationObserver) {carregar();return;}
    var obs=new MutationObserver(function(){if(visivel()){obs.disconnect();carregar();}});
    var corpo=document.getElementById('dn-sec-body');
    if(corpo) obs.observe(corpo,{attributes:true,attributeFilter:['style','class','hidden']});
    obs.observe(document.body,{attributes:true,attributeFilter:['class','data-gaveta']});
    window.addEventListener('hashchange',function(){if(hashLacuna())carregar();});
  }

  function iniciar(d){
    dados=d;
    dados.itens.forEach(function(it){
      it._busca=norm([it.titulo,it.dispositivo,it.descricao,it.proximo_passo||''].join(' '));
    });
    montarPlacar(); montarNormas(); montarCriterios(); montarLista();
    lerUrl(); aplicar();
    el.busca.addEventListener('input',function(){clearTimeout(el._t);el._t=setTimeout(function(){estado.texto=el.busca.value;aplicar();},120);});
    el.norma.addEventListener('change',function(){estado.norma=el.norma.value;aplicar();});
    el.limpar.addEventListener('click',function(){limparFiltros();el.busca.focus();});
    el.lista.addEventListener('click',function(e){
      var b=e.target.closest('.lc-abrir');if(!b)return;
      var art=b.closest('.lc-cartao'),aberto=b.getAttribute('aria-expanded')==='true';
      /* Aberto pela busca do site enquanto um filtro o escondia: volta a mostrar tudo. */
      var escondido=art&&art.hidden;
      if(escondido) limparFiltros();
      alternar(b,!aberto);
      if(escondido){try{art.scrollIntoView({block:'center'});}catch(_){}}
    });
    abrirPeloHash();
    window.addEventListener('hashchange',abrirPeloHash);
  }

  function alternar(b,abrir){
    b.setAttribute('aria-expanded',abrir?'true':'false');
    var d=document.getElementById(b.getAttribute('aria-controls'));
    if(d) d.hidden=!abrir;
  }

  function abrirPeloHash(){
    var id=hashLacuna();if(!id)return;
    var art=document.getElementById(id);if(!art)return;
    if(art.hidden) limparFiltros();
    var b=art.querySelector('.lc-abrir');
    if(b&&b.getAttribute('aria-expanded')!=='true') alternar(b,true);
    if(typeof window.prazoRolarAncora==='function') window.prazoRolarAncora(id);
  }

  function limparFiltros(){
    estado={situacao:'',norma:'',texto:''};el.busca.value='';el.norma.value='';aplicar();
  }

  function contar(id){return dados.itens.filter(function(it){return it.situacao===id;}).length;}

  function montarPlacar(){
    el.placar.innerHTML=dados.situacoes.map(function(s){
      var n=contar(s.id),curto=s.rotulo_curto||s.rotulo;
      return '<button type="button" class="lc-placar-btn" data-situacao="'+s.id+'" aria-pressed="false" aria-label="'+esc(s.rotulo)+': '+n+'. Mostrar só esta situação">'+
        '<span class="lc-placar-topo">'+ICONES[s.id]+'<span class="lc-placar-num">'+n+'</span></span>'+
        '<span class="lc-placar-rot" aria-hidden="true">'+(curto!==s.rotulo?'<span class="lc-curto">'+esc(curto)+'</span><span class="lc-longo">'+esc(s.rotulo)+'</span>':esc(s.rotulo))+'</span></button>';
    }).join('');
    el.placar.addEventListener('click',function(e){
      var b=e.target.closest('.lc-placar-btn');if(!b)return;
      var s=b.getAttribute('data-situacao');
      estado.situacao=(estado.situacao===s)?'':s;
      aplicar();
    });
  }

  function montarNormas(){
    dados.normas.forEach(function(n){
      var q=dados.itens.filter(function(it){return it.normas.indexOf(n.id)!==-1;}).length;
      if(!q) return;
      var o=document.createElement('option');o.value=n.id;o.textContent=n.rotulo+' ('+q+')';el.norma.appendChild(o);
    });
  }

  function montarCriterios(){
    el.criterios.innerHTML=dados.situacoes.map(function(s){
      return '<dt>'+ICONES[s.id]+esc(s.rotulo)+'</dt><dd>'+esc(s.criterio)+'</dd>';
    }).join('');
  }

  function cartao(it){
    var s=sit(it.situacao),id=esc(it.id);
    var disp='<ul>'+it.dispositivos.map(function(d){return '<li>'+esc(d)+'</li>';}).join('')+'</ul>';
    var aviso=(s&&s.aviso)?'<p class="lc-aviso">'+ICONES[it.situacao]+'<span>'+esc(s.aviso)+'</span></p>':'';
    var prox=it.proximo_passo?'<h4>Próximo passo</h4><p>'+esc(it.proximo_passo)+'</p>':'';
    return '<article class="lc-cartao" data-situacao="'+it.situacao+'" id="lacuna-'+id+'">'+
      '<h3 class="lc-cartao-h"><button type="button" class="lc-abrir" aria-expanded="false" aria-controls="lc-d-'+id+'" aria-labelledby="lc-t-'+id+' lc-s-'+id+'">'+
        '<span class="lc-abrir-corpo">'+
          '<span class="lc-selo lc-selo--'+it.situacao+'" id="lc-s-'+id+'">'+ICONES[it.situacao]+esc(s?s.rotulo_item:it.situacao)+'</span>'+
          '<span class="lc-cartao-titulo" id="lc-t-'+id+'">'+esc(it.titulo)+'</span>'+
          '<span class="lc-disp">'+esc(it.dispositivos[0])+'</span>'+
          '<span class="lc-resumo">'+esc(it.descricao)+'</span>'+
        '</span>'+
        '<span class="lc-mais">'+MAIS+'</span>'+
      '</button></h3>'+
      '<div class="lc-detalhe" id="lc-d-'+id+'" role="region" aria-labelledby="lc-t-'+id+'" hidden>'+
        aviso+'<h4>Dispositivos</h4>'+disp+prox+
      '</div>'+
    '</article>';
  }

  /* Todos os cartões ficam no documento; o filtro só os esconde. Assim as âncoras valem sempre. */
  function montarLista(){
    el.lista.innerHTML=dados.itens.map(cartao).join('')+'<p class="lc-vazio" hidden>Nenhuma lacuna encontrada com esses filtros.</p>';
    cartoes=Array.prototype.slice.call(el.lista.querySelectorAll('.lc-cartao'));
    el.vazio=el.lista.querySelector('.lc-vazio');
  }

  function aplicar(){
    var t=norm(estado.texto).trim(),termos=t?t.split(/\s+/):[],n=0;
    dados.itens.forEach(function(it,i){
      var ok=true;
      if(estado.situacao&&it.situacao!==estado.situacao) ok=false;
      if(ok&&estado.norma&&it.normas.indexOf(estado.norma)===-1) ok=false;
      for(var k=0;ok&&k<termos.length;k++){if(it._busca.indexOf(termos[k])===-1)ok=false;}
      cartoes[i].hidden=!ok;
      if(ok)n++;
    });
    el.vazio.hidden=n>0;
    Array.prototype.forEach.call(el.placar.querySelectorAll('.lc-placar-btn'),function(b){
      b.setAttribute('aria-pressed',b.getAttribute('data-situacao')===estado.situacao?'true':'false');
    });
    var total=dados.itens.length;
    el.contagem.textContent=(n===total)?total+' lacunas':n+' de '+total+' lacunas';
    el.limpar.hidden=!(estado.situacao||estado.norma||estado.texto);
    gravarUrl();
  }

  /* Filtros no endereço só na rota da seção (?situacao=parcial&norma=lc-214);
     os demais parâmetros e o trecho depois de # ficam como estão. */
  function lerUrl(){
    if(!naRota()||!window.URLSearchParams) return;
    var p=new URLSearchParams(location.search),s=p.get('situacao'),n=p.get('norma');
    if(s&&sit(s)) estado.situacao=s;
    if(n&&dados.normas.some(function(x){return x.id===n;})){estado.norma=n;el.norma.value=n;}
  }
  function gravarUrl(){
    if(!naRota()||!window.URLSearchParams||!history.replaceState) return;
    var p=new URLSearchParams(location.search);
    if(estado.situacao)p.set('situacao',estado.situacao);else p.delete('situacao');
    if(estado.norma)p.set('norma',estado.norma);else p.delete('norma');
    var q=p.toString(),novo=location.pathname+(q?'?'+q:'')+location.hash;
    if(novo!==location.pathname+location.search+location.hash){
      try{history.replaceState(history.state,'',novo);}catch(_){}
    }
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',vigiar);else vigiar();
})();
