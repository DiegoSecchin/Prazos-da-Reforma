/* Localizador de cClassTrib · Prazos da Reforma Tributária
   Roda só no navegador. Dados em /classificacao-tributaria/dados/. */
(function(){
'use strict';
var BASE='/classificacao-tributaria/dados/';
var cache={};
function carrega(n){
  if(!cache[n])cache[n]=fetch(BASE+n,{cache:'force-cache'}).then(function(r){if(!r.ok)throw new Error(n);return r.json();});
  return cache[n];
}
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function hoje(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function br(s){if(!s)return '';var p=s.slice(0,10).split('-');return p[2]+'/'+p[1]+'/'+p[0];}
function vig(i,f,d){return (!i||i<=d)&&(!f||f>=d);}
function pct(v){var s=(Math.round(v*10000)/10000).toFixed(4).replace(/0+$/,'').replace(/\.$/,'');return s.replace('.',',')+'%';}
function arred4(x){return Math.round((x+Number.EPSILON)*10000)/10000;}
function semAcento(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function fmtNcm(c){c=String(c);if(c.length<=4)return c;if(c.length===5)return c.slice(0,4)+'.'+c[4];if(c.length===6)return c.slice(0,4)+'.'+c.slice(4);if(c.length===7)return c.slice(0,4)+'.'+c.slice(4,6)+'.'+c[6];return c.slice(0,4)+'.'+c.slice(4,6)+'.'+c.slice(6,8);}
function fmtNbs(c){c=String(c);var o=c[0];if(c.length>1)o+='.'+c.slice(1,5);if(c.length>5)o+='.'+c.slice(5,7);if(c.length>7)o+='.'+c.slice(7,9);return o;}
var NOME={CBS:'CBS',IBSUF:'IBS estadual',IBSMun:'IBS municipal'};

var estado={tipo:'ncm',data:hoje()};
try{var sd=sessionStorage.getItem('ct-data');if(sd&&/^\d{4}-\d{2}-\d{2}$/.test(sd))estado.data=sd;}catch(e){}

var elQ=$('ct-q'),elErro=$('ct-erro'),elRes=$('ct-res'),elForm=$('ct-form');
var dicas={ncm:'Ex.: 1006.30.21 ou arroz',nbs:'Ex.: 1.1301.10.00 ou consultoria',lc:'Ex.: 17.14 ou advocacia'};

function mostraData(){
  $('ct-data-txt').textContent=br(estado.data);
  $('ct-data').value=estado.data;
}
function setData(d){estado.data=d;try{sessionStorage.setItem('ct-data',d);}catch(e){}mostraData();if(ultima)ultima();}
var ultima=null;

function redEm(it,t,d){var l=it.red[t]||[];for(var i=0;i<l.length;i++){if(vig(l[i][1],l[i][2],d))return l[i][0]||0;}return 0;}
function linhaReducao(it,d){
  var a=[redEm(it,'CBS',d),redEm(it,'IBSUF',d),redEm(it,'IBSMun',d)];
  if(a[0]===a[1]&&a[1]===a[2])return a[0]?('Redução de '+pct(a[0])):'Sem redução';
  return 'Redução: CBS '+pct(a[0])+' | IBS estadual '+pct(a[1])+' | IBS municipal '+pct(a[2]);
}
function linhaAliquota(it,al,d){
  if(it.tipo!=='Padrão'||it.reg)return esc(al.avisoNaoExibe);
  var p=null;for(var i=0;i<al.periodos.length;i++){if(vig(al.periodos[i].ini,al.periodos[i].fim,d)){p=al.periodos[i];break;}}
  if(!p){if(d>al.periodos[al.periodos.length-1].fim)return esc(al.avisoDepois);return '';}
  var partes=['CBS','IBSUF','IBSMun'].map(function(t){var x=p[t];if(x.aviso)return esc(x.aviso);return NOME[t]+' '+pct(arred4(x.v*(1-redEm(it,t,d)/100)));});
  var rot=/^\d/.test(p.rotulo)?p.rotulo:p.rotulo.charAt(0).toLowerCase()+p.rotulo.slice(1);
  return '<b>Em '+esc(rot)+':</b> '+partes.join(' | ');
}
function card(it,al,origens,tituloOrig){
  var h='<article class="card"><div class="topo-card"><a class="codigo" href="/classificacao-tributaria/'+it.c+'/?data='+estado.data+'">'+it.c+'</a><span class="eti">CST '+esc(it.cst)+'</span></div>';
  h+='<p class="desc">'+esc(it.d)+'</p>';
  h+='<p class="lin">'+esc(linhaReducao(it,estado.data))+'</p>';
  h+='<p class="lin"><b>Dispositivo:</b> '+esc(it.ref)+'</p>';
  var la=linhaAliquota(it,al,estado.data);if(la)h+='<p class="aliq-l">'+la+'</p>';
  if(origens&&origens.length){
    h+='<details><summary>'+esc(tituloOrig)+' ('+origens.length+')</summary><ul class="cod">'+origens.map(function(o){return '<li>'+o+'</li>';}).join('')+'</ul></details>';
  }
  h+='<a class="abrir" href="/classificacao-tributaria/'+it.c+'/?data='+estado.data+'">Abrir a ficha</a></article>';
  return h;
}
var LINHA='Estes são os códigos vinculados a este item na tabela de classificação. O enquadramento depende dos requisitos do dispositivo indicado em cada um.';
var SEM='Este código não aparece vinculado a uma classificação específica na tabela. Há tratamentos que dependem da natureza da operação, e não de lista de códigos. <a href="#todos">Veja todos os códigos.</a>';

function erro(t){elErro.textContent=t||'';}
function limpaLc(q){
  q=q.replace(/\s/g,'');
  var m;
  if((m=q.match(/^(\d{1,2})\.(\d{1,2})(?:\.\d+)?$/)))return parseInt(m[1],10)+'.'+m[2].padStart(2,'0');
  if(/^\d{3,4}$/.test(q))return parseInt(q.slice(0,-2),10)+'.'+q.slice(-2);
  if(/^\d{6}$/.test(q))return parseInt(q.slice(0,2),10)+'.'+q.slice(2,4);
  return null;
}

function buscaCodigo(q,livre){
  var tipo=estado.tipo;
  var d=estado.data;
  var dig=q.replace(/[\s.\-]/g,'');
  if(tipo==='ncm'){
    if(!/^\d+$/.test(dig)){erro('O NCM tem só números: 8 dígitos.');return;}
    if(dig.length!==8&&!livre){erro('NCM tem 8 dígitos.');return;}
  }else if(tipo==='nbs'){
    if(!/^\d+$/.test(dig)){erro('A NBS tem só números: 9 dígitos.');return;}
    if(dig.length!==9&&!livre){erro('NBS tem 9 dígitos.');return;}
  }else{
    var lc=limpaLc(q);
    if(!lc){erro('Informe o subitem da LC 116, por exemplo 17.14.');return;}
    dig=lc;
  }
  erro('');
  elRes.innerHTML='<p class="nota">Buscando...</p>';
  var arq=tipo==='ncm'?'vinculos-ncm.json':tipo==='nbs'?'vinculos-nbs.json':'vinculos-lc116.json';
  var precisa=[carrega('classificacoes.json'),carrega('aliquotas.json'),carrega(arq)];
  if(tipo!=='lc')precisa.push(carrega('anexos.json'));
  Promise.all(precisa).then(function(r){
    var cls={};r[0].itens.forEach(function(it){cls[it.c]=it;});
    var al=r[1],v=r[2],anx=r[3]?r[3].itens:{};
    var grupos={},ordem=[];
    var cab='';
    if(tipo==='lc'){
      v.itens.forEach(function(x){
        if(x[0]===dig&&vig(x[3],x[4],d)){
          if(!grupos[x[2]]){grupos[x[2]]=[];ordem.push(x[2]);}
          var t='<span class="mono">'+fmtNbs(x[1])+'</span> '+esc(v.nbs[x[1]]||'');
          if(grupos[x[2]].indexOf(t)<0)grupos[x[2]].push(t);
        }
      });
      var desc=v.lc[dig];
      cab='<p class="nota" style="margin:16px 0 0">Item <span class="mono">'+esc(dig)+'</span>'+(desc?' '+esc(desc):'')+'</p>';
    }else{
      v.itens.forEach(function(x){
        if(dig.indexOf(x[0])===0&&vig(x[3],x[4],d)){
          if(!grupos[x[1]]){grupos[x[1]]=[];ordem.push(x[1]);}
          var a=anx[String(x[2])];
          var t='Via <span class="mono">'+(tipo==='ncm'?fmtNcm(x[0]):fmtNbs(x[0]))+'</span>'+(a?': Anexo '+esc(a[0])+', item '+esc(a[1])+'. '+esc(a[2]):'');
          if(grupos[x[1]].indexOf(t)<0)grupos[x[1]].push(t);
        }
      });
    }
    ordem=ordem.filter(function(c){var it=cls[c];return it&&vig(it.ini,it.fim,d);}).sort();
    if(!ordem.length){elRes.innerHTML=cab+'<p class="vazio">'+SEM+'</p>';return;}
    var titulo=tipo==='lc'?'NBS vinculadas':'Origem do vínculo';
    elRes.innerHTML=cab+'<p class="funcional">'+LINHA+'</p><div class="cards">'+ordem.map(function(c){return card(cls[c],al,grupos[c],titulo);}).join('')+'</div>';
  }).catch(function(){elRes.innerHTML='<p class="vazio">Não foi possível carregar os dados. Verifique a conexão e tente de novo.</p>';});
}

function buscaTexto(q){
  var tipo=estado.tipo;
  var palavras=semAcento(q).split(/\s+/).filter(function(w){return w.length>1;});
  if(!palavras.length){erro('Digite um código ou uma palavra da descrição.');return;}
  erro('');
  elRes.innerHTML='<p class="nota">Buscando...</p>';
  var arq=tipo==='ncm'?'ncm-descricoes.json':tipo==='nbs'?'nbs-descricoes.json':'vinculos-lc116.json';
  carrega(arq).then(function(j){
    var lista=tipo==='lc'?Object.keys(j.lc).filter(function(k){return k.indexOf('.')>0;}).map(function(k){return [k,j.lc[k]];}):j.itens;
    var achou=lista.filter(function(x){
      var t=semAcento(x[1]);return palavras.every(function(w){return t.indexOf(w)>=0;});
    });
    var total=achou.length;achou=achou.slice(0,40);
    if(!total){elRes.innerHTML='<p class="vazio">Nenhuma descrição encontrada. Tente outra palavra ou busque pelo código.</p>';return;}
    var f=tipo==='ncm'?fmtNcm:tipo==='nbs'?fmtNbs:function(s){return s;};
    elRes.innerHTML='<p class="nota" style="margin-top:16px">'+(total>40?'Primeiros 40 de '+total+' resultados. Refine a busca se não achar.':total+(total===1?' resultado.':' resultados.'))+' Toque no código para ver os cClassTrib.</p><ul class="achados">'+
      achou.map(function(x){return '<li><button type="button" data-cod="'+esc(x[0])+'"><span class="mono">'+esc(f(x[0]))+'</span> '+esc(x[1])+'</button></li>';}).join('')+'</ul>';
    Array.prototype.forEach.call(elRes.querySelectorAll('[data-cod]'),function(b){
      b.addEventListener('click',function(){var c=this.getAttribute('data-cod');elQ.value=f(c);ultima=function(){buscaCodigo(c,true);};buscaCodigo(c,true);window.scrollTo({top:elForm.getBoundingClientRect().top+window.scrollY-10,behavior:'smooth'});});
    });
  }).catch(function(){elRes.innerHTML='<p class="vazio">Não foi possível carregar os dados. Verifique a conexão e tente de novo.</p>';});
}

function buscar(){
  var q=elQ.value.trim();
  if(!q){erro('Digite um código ou uma palavra da descrição.');elRes.innerHTML='';ultima=null;return;}
  ultima=buscar;
  if(/^[\d.\s\-]+$/.test(q)||(/^\d/.test(q)))buscaCodigo(q);else buscaTexto(q);
}

elForm.addEventListener('submit',function(e){e.preventDefault();buscar();});
Array.prototype.forEach.call(document.querySelectorAll('input[name=ct-tipo]'),function(r){
  r.addEventListener('change',function(){estado.tipo=this.value;elQ.placeholder=dicas[estado.tipo];erro('');elRes.innerHTML='';ultima=null;if(elQ.value.trim())buscar();});
});
elQ.addEventListener('input',function(){elQ.setAttribute('inputmode',/^\d/.test(elQ.value)?'decimal':'text');});
$('ct-data-btn').addEventListener('click',function(){var w=$('ct-data-wrap');w.hidden=!w.hidden;if(!w.hidden)$('ct-data').focus();});
$('ct-data').addEventListener('change',function(){if(/^\d{4}-\d{2}-\d{2}$/.test(this.value))setData(this.value);});
$('ct-data-hoje').addEventListener('click',function(){setData(hoje());});
var marcado=document.querySelector('input[name=ct-tipo]:checked');if(marcado)estado.tipo=marcado.value;
elQ.placeholder=dicas[estado.tipo];
mostraData();
})();
