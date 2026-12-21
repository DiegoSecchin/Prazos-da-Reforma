/* Calculadora de IBS e CBS · Prazos da Reforma Tributária */
(function(){
'use strict';
var M=window.MotorRTC;
var BASE='/classificacao-tributaria/dados/';
var cache={};
function carrega(n){if(!cache[n])cache[n]=fetch(BASE+n,{cache:'force-cache'}).then(function(r){if(!r.ok)throw new Error(n);return r.json();});return cache[n];}
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function hoje(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function br(s){var p=s.split('-');return p[2]+'/'+p[1]+'/'+p[0];}
function vig(i,f,d){return (!i||i<=d)&&(!f||f>=d);}
function semAcento(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function fmtNcm(c){c=String(c);if(c.length<=4)return c;if(c.length===5)return c.slice(0,4)+'.'+c[4];if(c.length===6)return c.slice(0,4)+'.'+c.slice(4);if(c.length===7)return c.slice(0,4)+'.'+c.slice(4,6)+'.'+c[6];return c.slice(0,4)+'.'+c.slice(4,6)+'.'+c.slice(6,8);}
function fmtNbs(c){c=String(c);var o=c[0];if(c.length>1)o+='.'+c.slice(1,5);if(c.length>5)o+='.'+c.slice(5,7);if(c.length>7)o+='.'+c.slice(7,9);return o;}
function moeda(f){var s=f.toFixed(2),neg=s[0]==='-';if(neg)s=s.slice(1);var p=s.split('.');p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.');return (neg?'-':'')+'R$ '+p[0]+','+p[1];}
function pct(f){if(!f)return '-';var s=f.mul(100).toFixed(4).replace(/0+$/,'').replace(/\.$/,'');return s.replace('.',',')+'%';}
function decimalBR(s){s=String(s||'').trim().replace(/\s|R\$/g,'');if(!s)return null;if(s.indexOf(',')>=0)s=s.replace(/\./g,'').replace(',','.');if(!/^\d+(\.\d+)?$/.test(s))return null;return s;}
var NOME={CBS:'CBS',IBSUF:'IBS estadual',IBSMun:'IBS municipal'};
var dicas={ncm:'Ex.: 1006.30.21 ou arroz',nbs:'Ex.: 1.1301.10.00 ou consultoria',lc:'Ex.: 17.14 ou advocacia',cct:'Ex.: 200028 ou educação'};
var tipo='ncm';
var elQ=$('cc-q'),elErro=$('cc-erro'),elAch=$('cc-achados'),elOp=$('cc-opcoes'),elRes=$('cc-res');
var dataInicial=hoje();try{var sd=sessionStorage.getItem('ct-data');if(sd&&/^\d{4}-\d{2}-\d{2}$/.test(sd))dataInicial=sd;}catch(e){}
$('cc-data').value=dataInicial;
function data(){var v=$('cc-data').value;return /^\d{4}-\d{2}-\d{2}$/.test(v)?v:hoje();}
function erro(t){elErro.textContent=t||'';}
function limpaLc(q){q=q.replace(/\s/g,'');var m;if((m=q.match(/^(\d{1,2})\.(\d{1,2})(?:\.\d+)?$/)))return parseInt(m[1],10)+'.'+m[2].padStart(2,'0');if(/^\d{3,4}$/.test(q))return parseInt(q.slice(0,-2),10)+'.'+q.slice(-2);if(/^\d{6}$/.test(q))return parseInt(q.slice(0,2),10)+'.'+q.slice(2,4);return null;}

function mostraOpcoes(cands,cls,cab,direto){
  var d=data();
  var lista=cands.filter(function(c){return cls[c]&&vig(cls[c].ini,cls[c].fim,d);});
  var temGeral=lista.indexOf('000001')>=0;
  var h=cab||'';
  h+='<p class="nota" style="margin:12px 0 0">'+(lista.length?(direto?'Código escolhido:':'Escolha o tratamento que se aplica à operação. Cada código tem requisitos próprios, indicados no dispositivo.'):'Não há tratamento específico vinculado a este código na tabela. Sem benefício, vale a tributação integral.')+'</p><ul class="opcoes">';
  if(!temGeral&&!direto)lista.unshift('000001');
  h+=lista.map(function(c,i){var it=cls[c];var r=c==='000001'&&!temGeral?'Regra geral, quando não se aplica tratamento específico':it.ref;
    return '<li><label><input type="radio" name="cc-cct" value="'+c+'"'+(lista.length===1?' checked':'')+'><span><span class="o-c">'+c+'</span> <span class="o-d">'+esc(it.d)+'</span><span class="o-r">CST '+esc(it.cst)+' · '+esc(r)+'</span></span></label></li>';}).join('');
  h+='</ul>';
  elOp.innerHTML=h;
}

function buscaCodigo(q,livre){
  var d=data(),dig=q.replace(/[\s.\-]/g,'');
  if(tipo==='ncm'){if(!/^\d+$/.test(dig)){erro('O NCM tem só números: 8 dígitos.');return;}if(dig.length!==8&&!livre){erro('NCM tem 8 dígitos.');return;}}
  else if(tipo==='nbs'){if(!/^\d+$/.test(dig)){erro('A NBS tem só números: 9 dígitos.');return;}if(dig.length!==9&&!livre){erro('NBS tem 9 dígitos.');return;}}
  else if(tipo==='lc'){var lc=limpaLc(q);if(!lc){erro('Informe o subitem da LC 116, por exemplo 17.14.');return;}dig=lc;}
  else if(tipo==='cct'){if(!/^\d{6}$/.test(dig)){erro('O cClassTrib tem 6 dígitos.');return;}}
  erro('');elAch.innerHTML='';elOp.innerHTML='<p class="nota">Buscando...</p>';
  if(tipo==='cct'){
    carrega('classificacoes.json').then(function(j){var cls={};j.itens.forEach(function(it){cls[it.c]=it;});
      if(!cls[dig]){elOp.innerHTML='';erro('Código não encontrado na tabela.');return;}
      mostraOpcoes([dig],cls,'',true);}).catch(falha);return;
  }
  var arq=tipo==='ncm'?'vinculos-ncm.json':tipo==='nbs'?'vinculos-nbs.json':'vinculos-lc116.json';
  Promise.all([carrega('classificacoes.json'),carrega(arq)]).then(function(r){
    var cls={};r[0].itens.forEach(function(it){cls[it.c]=it;});
    var v=r[1],c=[];
    v.itens.forEach(function(x){
      if(tipo==='lc'){if(x[0]===dig&&vig(x[3],x[4],d)&&c.indexOf(x[2])<0)c.push(x[2]);}
      else if(dig.indexOf(x[0])===0&&vig(x[3],x[4],d)&&c.indexOf(x[1])<0)c.push(x[1]);
    });
    c.sort();
    var cab='';
    if(tipo==='lc'&&v.lc[dig])cab='<p class="nota" style="margin:8px 0 0">Item <span class="mono">'+esc(dig)+'</span> '+esc(v.lc[dig])+'</p>';
    mostraOpcoes(c,cls,cab);
  }).catch(falha);
}
function falha(){elOp.innerHTML='<p class="vazio">Não foi possível carregar os dados. Verifique a conexão e tente de novo.</p>';}

function buscaTexto(q){
  var palavras=semAcento(q).split(/\s+/).filter(function(w){return w.length>1;});
  if(!palavras.length){erro('Digite um código ou uma palavra da descrição.');return;}
  erro('');elOp.innerHTML='';elAch.innerHTML='<p class="nota">Buscando...</p>';
  var arq=tipo==='ncm'?'ncm-descricoes.json':tipo==='nbs'?'nbs-descricoes.json':tipo==='lc'?'vinculos-lc116.json':'classificacoes.json';
  carrega(arq).then(function(j){
    var lista=tipo==='lc'?Object.keys(j.lc).filter(function(k){return k.indexOf('.')>0;}).map(function(k){return [k,j.lc[k]];}):tipo==='cct'?j.itens.map(function(it){return [it.c,it.d];}):j.itens;
    var achou=lista.filter(function(x){var t=semAcento(x[1]);return palavras.every(function(w){return t.indexOf(w)>=0;});});
    var total=achou.length;achou=achou.slice(0,40);
    if(!total){elAch.innerHTML='<p class="vazio">Nenhuma descrição encontrada. Tente outra palavra ou busque pelo código.</p>';return;}
    var f=tipo==='ncm'?fmtNcm:tipo==='nbs'?fmtNbs:function(s){return s;};
    elAch.innerHTML='<p class="nota" style="margin-top:12px">'+(total>40?'Primeiros 40 de '+total+'. Refine a busca se não achar.':total+(total===1?' resultado.':' resultados.'))+' Toque no item certo.</p><ul class="achados">'+
      achou.map(function(x){return '<li><button type="button" data-cod="'+esc(x[0])+'"><span class="mono">'+esc(f(x[0]))+'</span> '+esc(x[1])+'</button></li>';}).join('')+'</ul>';
    Array.prototype.forEach.call(elAch.querySelectorAll('[data-cod]'),function(b){
      b.addEventListener('click',function(){var c=this.getAttribute('data-cod');elQ.value=f(c);elAch.innerHTML='';buscaCodigo(c,true);});
    });
  }).catch(function(){elAch.innerHTML='<p class="vazio">Não foi possível carregar os dados. Verifique a conexão e tente de novo.</p>';});
}
function buscar(){var q=elQ.value.trim();if(!q){erro('Digite um código ou uma palavra da descrição.');return;}if(/^[\d.\s\-]+$/.test(q))buscaCodigo(q);else buscaTexto(q);}

function calcular(ev){
  if(ev)ev.preventDefault();
  var valor=decimalBR($('cc-valor').value);
  var sel=document.querySelector('input[name=cc-cct]:checked');
  if(!valor){elRes.innerHTML='<p class="vazio">Informe o valor da operação, por exemplo 1.000,00.</p>';$('cc-valor').focus();return;}
  if(!sel){elRes.innerHTML='<p class="vazio">Busque o produto ou o serviço e escolha o tratamento (passo 2).</p>';elQ.focus();return;}
  var nom={},algum=false;
  [['CBS','cc-nCBS'],['IBSUF','cc-nIBSUF'],['IBSMun','cc-nIBSMun']].forEach(function(p){var v=decimalBR($(p[1]).value);if(v!==null){nom[p[0]]=v;algum=true;}});
  var d=data();try{sessionStorage.setItem('ct-data',d);}catch(e){}
  Promise.all([carrega('classificacoes.json'),carrega('calculo.json'),carrega('aliquotas.json')]).then(function(r){
    var cls=null;r[0].itens.forEach(function(it){if(it.c===sel.value)cls=it;});
    var calc=r[1],al=r[2];
    var h='<section class="res">';
    h+='<p class="cab-res"><span><b>'+cls.c+'</b> '+esc(cls.d)+'</span><span class="nota">'+br(d)+' · base informada '+moeda(M.fr(valor))+'</span></p>';
    if(cls.reg){
      h+='<p class="vazio">Este código exige informar também a tributação regular da operação (o CST e o cClassTrib que valeriam sem o benefício). A calculadora não trata esse caso.</p></section>';
      elRes.innerHTML=h;return;
    }
    var out=M.calcular(cls,calc,al.periodos,{data:d,base:valor,quantidade:'0',nominais:algum?nom:null});
    var erros=['CBS','IBSUF','IBSMun'].filter(function(t){return out[t].erro;});
    if(erros.length<3)h+='<div class="total"><span>CBS + IBS a pagar</span><strong>'+moeda(out.total)+'</strong></div>';
    h+='<div class="tribs">';
    ['CBS','IBSUF','IBSMun'].forEach(function(t){
      var x=out[t];
      if(x.erro){h+='<div class="trib"><h3>'+NOME[t]+'</h3><p class="err">'+esc(x.erro)+'</p></div>';return;}
      h+='<div class="trib"><h3>'+NOME[t]+' <span class="vl">'+moeda(x.devido||x.calculado)+'</span></h3><dl>';
      h+='<dt>Alíquota</dt><dd>'+pct(x.aliquota)+'</dd>';
      if(x.reducao&&x.reducao.cmp(0)>0)h+='<dt>Redução</dt><dd>'+pct(x.reducao)+'</dd>';
      h+='<dt>Alíquota efetiva</dt><dd>'+pct(x.aliquotaEfetiva)+'</dd>';
      h+='<dt>Base de cálculo</dt><dd>'+moeda(x.base)+'</dd>';
      h+='<dt>Valor calculado</dt><dd>'+moeda(x.calculado)+'</dd>';
      if(x.vDif)h+='<dt>Diferido ('+pct(x.pDif)+')</dt><dd>'+moeda(x.vDif)+'</dd>';
      h+='</dl></div>';
    });
    h+='</div>';
    var ok=['CBS','IBSUF','IBSMun'].filter(function(t){return !out[t].erro;});
    if(ok.length){
      var x0=out[ok[0]];
      var fontes={};ok.forEach(function(t){if(out[t].fonte)(fontes[out[t].fonte]=fontes[out[t].fonte]||[]).push(NOME[t]);});
      h+='<details class="memoria"><summary>Memória de cálculo</summary><div class="lei">';
      h+='<p><b>Tratamento:</b> '+esc(x0.tratamento)+' (tipo de alíquota: '+esc(x0.tipo)+').</p>';
      h+='<p><b>Dispositivo do código:</b> '+esc(cls.ref)+'.</p>';
      Object.keys(fontes).forEach(function(f){h+='<p><b>Alíquota de '+fontes[f].join(', ')+':</b> '+esc(f)+'.</p>';});
      h+='<p><b>Alíquota efetiva:</b> <code>'+esc(x0.expr.aliquotaEfetiva)+'</code></p>';
      h+='<p><b>Base de cálculo:</b> <code>'+esc(x0.expr.base)+'</code></p>';
      h+='<p><b>Valor:</b> <code>'+esc(x0.expr.tributo)+'</code></p>';
      h+='<p>Valores com 2 casas e alíquotas com 4 casas, arredondados pela regra da calculadora da Receita. Sem Imposto Seletivo e sem redutor de compras governamentais.</p>';
      h+='</div></details>';
    }
    h+='<p class="nota" style="margin-top:12px"><a href="/classificacao-tributaria/'+cls.c+'/?data='+d+'">Ver a ficha do código '+cls.c+'</a></p></section>';
    elRes.innerHTML=h;
    elRes.scrollIntoView({behavior:'smooth',block:'start'});
  }).catch(function(e){elRes.innerHTML='<p class="vazio">Não foi possível calcular. Verifique a conexão e tente de novo.</p>';});
}

$('cc-form').addEventListener('submit',calcular);
$('cc-buscar').addEventListener('click',buscar);
elQ.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();buscar();}});
Array.prototype.forEach.call(document.querySelectorAll('input[name=cc-tipo]'),function(r){
  r.addEventListener('change',function(){tipo=this.value;elQ.placeholder=dicas[tipo];elQ.value='';erro('');elAch.innerHTML='';elOp.innerHTML='';});
});
$('cc-data').addEventListener('change',function(){elRes.innerHTML='';if(elQ.value.trim()&&elOp.innerHTML)buscar();});
elQ.placeholder=dicas[tipo];
})();
