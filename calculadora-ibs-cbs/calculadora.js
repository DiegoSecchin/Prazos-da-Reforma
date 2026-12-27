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
var cenarioAtual='';
var ultimoResumo='';
var ultimoLink='';
var perguntaNome='';
var CENARIOS={
 comum:{nome:'Produto comum (smartphone)',tipo:'ncm',codigo:'8517.13.00',cct:'000001'},
 arroz:{nome:'Arroz da cesta básica',tipo:'ncm',codigo:'1006.30.21',cct:'200003'},
 medicamento:{nome:'Medicamento registrado na Anvisa',tipo:'cct',codigo:'200032',cct:'200032'},
 escola:{nome:'Mensalidade escolar',tipo:'nbs',codigo:'1.2201.30.00',cct:'200028'},
 advocacia:{nome:'Honorários de advocacia',tipo:'lc',codigo:'17.14',cct:'200052'},
 aluguel:{nome:'Aluguel de imóvel',tipo:'lc',codigo:'99.03.01',cct:'200027'}
};
var SUGESTOES={
 ncm:['arroz','café','leite','smartphone','1006.30.21'],
 nbs:['educação','saúde','consultoria','restaurante'],
 lc:['advocacia','contabilidade','ensino','17.14'],
 cct:['educação','medicamentos','aluguel','200052']
};
var elQ=$('cc-q'),elErro=$('cc-erro'),elAch=$('cc-achados'),elOp=$('cc-opcoes'),elRes=$('cc-res');
var dataInicial=hoje();try{var sd=sessionStorage.getItem('ct-data');if(sd&&/^\d{4}-\d{2}-\d{2}$/.test(sd))dataInicial=sd;}catch(e){}
$('cc-data').value=dataInicial;
function data(){var v=$('cc-data').value;return /^\d{4}-\d{2}-\d{2}$/.test(v)?v:hoje();}
function erro(t){elErro.textContent=t||'';}
function limpaLc(q){q=q.replace(/\s/g,'');if(/^\d+\.\d+\.\d+$/.test(q))return q;var m;if((m=q.match(/^(\d{1,2})\.(\d{1,2})(?:\.\d+)?$/)))return parseInt(m[1],10)+'.'+m[2].padStart(2,'0');if(/^\d{3,4}$/.test(q))return parseInt(q.slice(0,-2),10)+'.'+q.slice(-2);if(/^\d{6}$/.test(q))return parseInt(q.slice(0,2),10)+'.'+q.slice(2,4);return null;}

function mostraOpcoes(cands,cls,cab,direto,preferido){
  var d=data();
  var lista=cands.filter(function(c){return cls[c]&&vig(cls[c].ini,cls[c].fim,d);});
  var temGeral=lista.indexOf('000001')>=0;
  var h=cab||'';
  h+='<p class="nota" style="margin:12px 0 0">'+(lista.length?(direto?'Código escolhido:':'Escolha o tratamento que se aplica à operação. Cada código tem requisitos próprios, indicados no dispositivo.'):'Não há tratamento específico vinculado a este código na tabela. Sem benefício, vale a tributação integral.')+'</p><ul class="opcoes">';
  if(!temGeral&&!direto)lista.unshift('000001');
  h+=lista.map(function(c,i){var it=cls[c];var r=c==='000001'&&!temGeral?'Regra geral, quando não se aplica tratamento específico':it.ref;
    return '<li><label><input type="radio" name="cc-cct" value="'+c+'"'+((preferido?c===preferido:lista.length===1)?' checked':'')+'><span><span class="o-c">'+c+'</span> <span class="o-d">'+esc(it.d)+'</span><span class="o-r">CST '+esc(it.cst)+' · '+esc(r)+'</span></span></label></li>';}).join('');
  h+='</ul>';
  elOp.innerHTML=h;
}

function buscaCodigo(q,livre,preferido,aoTerminar){
  var d=data(),dig=q.replace(/[\s.\-]/g,'');
  if(tipo==='ncm'){if(!/^\d+$/.test(dig)){erro('O NCM tem só números: 8 dígitos.');return;}if(dig.length!==8&&!livre){erro('NCM tem 8 dígitos.');return;}}
  else if(tipo==='nbs'){if(!/^\d+$/.test(dig)){erro('A NBS tem só números: 9 dígitos.');return;}if(dig.length!==9&&!livre){erro('NBS tem 9 dígitos.');return;}}
  else if(tipo==='lc'){var lc=limpaLc(q);if(!lc){erro('Informe o subitem da LC 116, por exemplo 17.14.');return;}dig=lc;}
  else if(tipo==='cct'){if(!/^\d{6}$/.test(dig)){erro('O cClassTrib tem 6 dígitos.');return;}}
  erro('');elAch.innerHTML='';elOp.innerHTML='<p class="nota">Buscando...</p>';
  if(tipo==='cct'){
    carrega('classificacoes.json').then(function(j){var cls={};j.itens.forEach(function(it){cls[it.c]=it;});
      if(!cls[dig]){elOp.innerHTML='';erro('Código não encontrado na tabela.');return;}
      mostraOpcoes([dig],cls,'',true,preferido);if(aoTerminar)aoTerminar();}).catch(falha);return;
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
    mostraOpcoes(c,cls,cab,false,preferido);if(aoTerminar)aoTerminar();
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

function calcular(ev,rolar){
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
      if(pct(x.aliquotaEfetiva)!==pct(x.aliquota))h+='<dt>Alíquota efetiva</dt><dd>'+pct(x.aliquotaEfetiva)+'</dd>';
      if(moeda(x.base)!==moeda(M.fr(valor)))h+='<dt>Base de cálculo</dt><dd>'+moeda(x.base)+'</dd>';
      if(moeda(x.calculado)!==moeda(x.devido||x.calculado))h+='<dt>Valor calculado</dt><dd>'+moeda(x.calculado)+'</dd>';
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
    var baseNum=M.fr(valor),taxaTotal=baseNum.cmp(0)>0?out.total.div(baseNum):null;
    if(cls.c!=='000001'&&erros.length<3){
      var integral=null;r[0].itens.forEach(function(it){if(it.c==='000001')integral=it;});
      if(integral){var outInt=M.calcular(integral,calc,al.periodos,{data:d,base:valor,quantidade:'0',nominais:algum?nom:null});
        var errosInt=['CBS','IBSUF','IBSMun'].filter(function(t){return outInt[t].erro;});
        if(errosInt.length<3){var diferenca=outInt.total.sub(out.total);
          h+='<p class="comparativo">Na tributação integral, seriam <strong>'+moeda(outInt.total)+'</strong>. Neste tratamento, a diferença é de <strong>'+moeda(diferenca)+'</strong> para '+moeda(baseNum)+'.</p>';}}
    }
    var nomeCenario=perguntaNome?perguntaNome+' · ':cenarioAtual&&CENARIOS[cenarioAtual]?CENARIOS[cenarioAtual].nome+' · ':'';
    ultimoResumo=nomeCenario+'Valor de '+moeda(baseNum)+' em '+br(d)+': CBS + IBS de '+moeda(out.total)+(taxaTotal?' ('+pct(taxaTotal)+' do valor informado)':'')+'. Código '+cls.c+' — '+cls.d+' ('+cls.ref+'). Cálculo pela base oficial V0074 da Calculadora de Tributos da Receita Federal, na página '+location.origin+location.pathname;
    h+='<div class="acoes-res"><button type="button" id="cc-ouvir">Ouvir a resposta</button><button type="button" id="cc-copiar-resumo">Copiar resumo</button><button type="button" id="cc-copiar-link">Copiar link desta simulação</button><button type="button" id="cc-comparar-2026">Comparar com 2026</button><button type="button" id="cc-comparar-2027">Ver março de 2027</button></div>';
    h+='<p class="fonte-res"><a href="https://github.com/ReceitaFederal/calculadora-rtc-regime-regular" target="_blank" rel="noopener">Fonte: Calculadora de Tributos da Receita Federal, base V0074</a> · o enquadramento precisa corresponder aos requisitos da operação.</p>';
    h+='<p class="nota" style="margin-top:12px"><a href="/classificacao-tributaria/'+cls.c+'/?data='+d+'">Ver a ficha do código '+cls.c+'</a></p></section>';
    try{var u=new URLSearchParams();u.set('valor',valor);u.set('data',d);u.set('tipo',tipo);u.set('codigo',elQ.value.trim());u.set('cct',cls.c);[['cbs','cc-nCBS'],['ibsuf','cc-nIBSUF'],['ibsmun','cc-nIBSMun']].forEach(function(par){var v=decimalBR($(par[1]).value);if(v!==null)u.set(par[0],v);});ultimoLink=location.origin+location.pathname+'?'+u.toString();}catch(e){ultimoLink='';}
    elRes.innerHTML=h;
    if(rolar!==false)elRes.scrollIntoView({behavior:'smooth',block:'start'});
  }).catch(function(e){elRes.innerHTML='<p class="vazio">Não foi possível calcular. Verifique a conexão e tente de novo.</p>';});
}

$('cc-form').addEventListener('submit',calcular);
$('cc-buscar').addEventListener('click',buscar);
elQ.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();buscar();}});
Array.prototype.forEach.call(document.querySelectorAll('input[name=cc-tipo]'),function(r){
  r.addEventListener('change',function(){marcaCenario('');defineTipo(this.value);elQ.value='';erro('');elAch.innerHTML='';elOp.innerHTML='';elRes.innerHTML='';});
});
$('cc-data').addEventListener('change',function(){atualizaReferencias();elRes.innerHTML='';if(elQ.value.trim()&&elOp.innerHTML)buscar();});
elQ.placeholder=dicas[tipo];
function marcaCenario(id){
  if(id)perguntaNome='';
  cenarioAtual=id||'';
  Array.prototype.forEach.call(document.querySelectorAll('[data-cenario]'),function(b){b.classList.toggle('ativo',b.getAttribute('data-cenario')===cenarioAtual);});
}
function mostraSugestoes(){
  var el=$('cc-sugestoes');if(!el)return;
  el.innerHTML='<span>Buscas frequentes:</span>'+SUGESTOES[tipo].map(function(q){return '<button type="button" data-sugestao="'+esc(q)+'">'+esc(q)+'</button>';}).join('');
  Array.prototype.forEach.call(el.querySelectorAll('[data-sugestao]'),function(b){b.addEventListener('click',function(){marcaCenario('');elQ.value=this.getAttribute('data-sugestao');buscar();});});
}
function defineTipo(novo){
  tipo=novo;
  Array.prototype.forEach.call(document.querySelectorAll('input[name=cc-tipo]'),function(r){r.checked=r.value===tipo;});
  elQ.placeholder=dicas[tipo];mostraSugestoes();
}
function atualizaReferencias(){
  carrega('aliquotas.json').then(function(al){
    var d=data(),periodo=null;
    al.periodos.forEach(function(p){if(vig(p.ini,p.fim,d))periodo=p;});
    [['CBS','cc-nCBS'],['IBSUF','cc-nIBSUF'],['IBSMun','cc-nIBSMun']].forEach(function(par){
      var x=periodo&&periodo[par[0]];
      $(par[1]).placeholder=x&&x.v!=null?'Ref. '+String(x.v).replace('.',',')+'%':'Não fixada';
    });
  }).catch(function(){});
}
function aplicaCenario(id,rolar){
  var c=CENARIOS[id];if(!c)return;
  marcaCenario(id);
  $('cc-valor').value='1.000,00';
  $('cc-data').value='2027-03-01';
  ['cc-nCBS','cc-nIBSUF','cc-nIBSMun'].forEach(function(x){$(x).value='';});
  defineTipo(c.tipo);elQ.value=c.codigo;erro('');elAch.innerHTML='';
  atualizaReferencias();
  buscaCodigo(c.codigo,true,c.cct,function(){calcular(null,rolar);});
}
Array.prototype.forEach.call(document.querySelectorAll('[data-cenario]'),function(b){
  b.addEventListener('click',function(){aplicaCenario(this.getAttribute('data-cenario'),true);});
});
Array.prototype.forEach.call(document.querySelectorAll('[data-valor]'),function(b){
  b.addEventListener('click',function(){$('cc-valor').value=this.getAttribute('data-valor');if(document.querySelector('input[name=cc-cct]:checked'))calcular(null,false);});
});
Array.prototype.forEach.call(document.querySelectorAll('[data-data]'),function(b){
  b.addEventListener('click',function(){
    $('cc-data').value=this.getAttribute('data-data')==='hoje'?hoje():this.getAttribute('data-data');
    atualizaReferencias();
    if(elQ.value.trim()&&/^[\d.\s\-]+$/.test(elQ.value.trim())){var sel=document.querySelector('input[name=cc-cct]:checked');buscaCodigo(elQ.value.trim(),true,sel?sel.value:null,function(){calcular(null,false);});}else{elRes.innerHTML='';}
  });
});
elOp.addEventListener('change',function(e){if(e.target&&e.target.name==='cc-cct')calcular(null,false);});
elRes.addEventListener('click',function(e){
  if(!e.target||!e.target.id)return;
  if(e.target.id==='cc-ouvir'){
    if('speechSynthesis' in window){speechSynthesis.cancel();var fala=new SpeechSynthesisUtterance(ultimoResumo);fala.lang='pt-BR';speechSynthesis.speak(fala);}
    else window.alert('Este navegador não lê a resposta em voz alta.');
    return;
  }
  if(e.target.id==='cc-comparar-2026'||e.target.id==='cc-comparar-2027'){
    $('cc-data').value=e.target.id==='cc-comparar-2026'?'2026-12-21':'2027-03-01';atualizaReferencias();
    var selAtual=document.querySelector('input[name=cc-cct]:checked');
    if(elQ.value.trim()&&/^[\d.\s\-]+$/.test(elQ.value.trim()))buscaCodigo(elQ.value.trim(),true,selAtual?selAtual.value:null,function(){calcular(null,true);});
    else calcular(null,true);
    return;
  }
  var texto=e.target.id==='cc-copiar-resumo'?ultimoResumo:e.target.id==='cc-copiar-link'?(ultimoLink||location.href):'';
  if(!texto)return;
  var botao=e.target,original=botao.textContent;
  function pronto(){botao.textContent='Copiado';setTimeout(function(){botao.textContent=original;},1600);}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(texto).then(pronto).catch(function(){window.prompt('Copie o texto:',texto);});
  else window.prompt('Copie o texto:',texto);
});
['cc-valor','cc-data'].forEach(function(id){$(id).addEventListener('input',function(){marcaCenario('');});});
elQ.addEventListener('input',function(){marcaCenario('');});
var RESPOSTAS=[
 [/aluguel de carro|locacao de veiculo|aluguel de maquina|locacao de equipamento|aluguel de bem movel/,'Aluguel de bem móvel','cct','000001','000001','Usei a tributação integral. Aluguel de imóvel tem redução própria.'],
 [/onibus urbano|transporte publico|transporte coletivo urbano/,'Transporte público coletivo urbano','cct','400001','400001','Usei transporte público coletivo rodoviário e metroviário, com alíquota zero.'],
 [/(comprar|compra|venda|vender).*taxista|taxista.*(comprar|compra|carro|automovel)|motorista profissional.*(comprar|compra|carro|automovel)/,'Automóvel para motorista profissional','cct','200015','200015','Usei venda de automóvel nacional para motorista profissional, com alíquota zero, cumpridos os requisitos.'],
 [/semente.*algodao|algodao.*semente/,'Semente de algodão','ncm','1207.29.00','200038','Usei o tratamento de insumo agropecuário. Se a operação for diferida, escolha essa opção abaixo.'],
 [/oleo.*algodao|algodao.*oleo/,'Óleo de algodão','ncm','1512.21.00','200034','Usei o tratamento de alimento destinado ao consumo humano.'],
 [/algodao/,'Algodão','ncm','5201.00.90','000001','Para o algodão em si, a base não indica redução específica, então usei a tributação integral. Produtor rural não contribuinte e operações com diferimento podem ter outro resultado.'],
 [/soja/,'Soja','ncm','1201.90.00','200038','Usei o tratamento de insumo agropecuário. Se a venda for para alimentação humana ou houver diferimento, escolha a opção correspondente abaixo.'],
 [/milho/,'Milho em grão','ncm','1005.90.10','200038','Usei o tratamento de insumo agropecuário. Se a venda for para alimentação humana ou houver diferimento, escolha a opção correspondente abaixo.'],
 [/arroz/,'Arroz da cesta básica','ncm','1006.30.21','200003','Usei o arroz beneficiado da cesta básica, com alíquota zero.'],
 [/feijao/,'Feijão da cesta básica','ncm','0713.33.19','200003','Usei o feijão da cesta básica, com alíquota zero.'],
 [/\bcafe\b/,'Café torrado','ncm','0901.21.00','200003','Usei o café da cesta básica, com alíquota zero.'],
 [/\bcarne\b|boi|bovina/,'Carne bovina','ncm','0201.30.00','200003','Usei a carne bovina da cesta básica, com alíquota zero.'],
 [/\bleite\b/,'Leite UHT','ncm','0401.20.10','200003','Usei o leite da cesta básica, com alíquota zero.'],
 [/\bovo\b|\bovos\b/,'Ovos','ncm','0407.21.00','200014','Usei o tratamento dos ovos, com alíquota zero.'],
 [/celular|smartphone|telefone/,'Celular','ncm','8517.13.00','000001','Usei a tributação integral.'],
 [/notebook|computador/,'Computador','ncm','8471.30.12','000001','Usei a tributação integral.'],
 [/carro|automovel|veiculo/,'Carro','ncm','8703.23.10','000001','A calculadora apura apenas IBS e CBS. Se houver Imposto Seletivo, inclua-o na base informada.'],
 [/cerveja/,'Cerveja','ncm','2203.00.00','000001','A calculadora apura apenas IBS e CBS. Se houver Imposto Seletivo, inclua-o na base informada.'],
 [/vacina|soro/,'Vacina ou soro','cct','200053','200053','Usei a alíquota zero prevista para soros e vacinas.'],
 [/remedio|medicamento/,'Medicamento','cct','200032','200032','Usei medicamento registrado na Anvisa com redução de 60%. Alguns medicamentos têm alíquota zero.'],
 [/mensalidade|escola|colegio|ensino|faculdade|universidade/,'Educação','nbs','1.2201.30.00','200028','Usei serviço de educação com redução de 60%.'],
 [/advogado|advocacia|honorario/,'Honorários de advocacia','lc','17.14','200052','Usei profissão intelectual com redução de 30%.'],
 [/contador|contabilidade/,'Serviço de contabilidade','lc','17.19','200052','Usei profissão intelectual com redução de 30%.'],
 [/plano de saude|plano.*saude/,'Plano de saúde','cct','011002','011002','Usei plano de assistência à saúde com redução de 60%.'],
 [/medico|consulta|hospital|clinica|saude/,'Serviço de saúde','lc','4.03','200029','Usei serviço de saúde com redução de 60%.'],
 [/restaurante|bar\b|refeicao/,'Restaurante','cct','200047','200047','Usei bares e restaurantes com redução de 40%.'],
 [/hotel|hospedagem|pousada/,'Hotelaria','cct','200048','200048','Usei hotelaria com redução de 40%.'],
 [/onibus|transporte coletivo|passagem/,'Transporte coletivo','cct','200049','200049','Usei transporte coletivo de passageiros com redução de 40%.'],
 [/aluguel|locacao.*imovel|arrendamento.*imovel/,'Aluguel de imóvel','lc','99.03.01','200027','Usei locação de imóvel com redução de 70%. Existe também a opção de alíquota sobre a receita bruta em contratos antigos.'],

 [/produtor rural nao contribuinte|produtor.*nao.*contribuinte/,'Produtor rural não contribuinte','cct','410014','410014','Usei a regra do produtor rural que não é contribuinte do IBS e da CBS. O limite e as condições precisam ser conferidos.'],
 [/nanoempreendedor/,'Nanoempreendedor','cct','410035','410035','Usei a regra do nanoempreendedor, sem incidência de IBS e CBS.'],
 [/exportacao|exportar|venda para fora do pais|vender para o exterior/,'Exportação','cct','410004','410004','Exportação de bens e serviços tem imunidade de IBS e CBS, cumpridos os requisitos.'],
 [/livro|jornal|revista|periodico/,'Livros, jornais e periódicos','cct','410008','410008','Livros, jornais, periódicos e o papel para impressão têm imunidade.'],
 [/absorvente|tampao higienico/,'Absorvente higiênico','cct','200013','200013','Usei a alíquota zero dos absorventes e tampões higiênicos.'],
 [/sabonete|shampoo|xampu|pasta de dente|creme dental|detergente|sabao|papel higienico|produto de limpeza|higiene pessoal/,'Higiene pessoal e limpeza','cct','200035','200035','Usei produto de higiene pessoal ou limpeza da lista legal, com redução de 60%. Nem todo produto de mercado entra nessa lista.'],
 [/banana|laranja|limao|mamao|manga|abacaxi|\bmaca\b|\buva\b|melancia|fruta|tomate|cebola|alface|verdura|hortalica|batata|cenoura|abobora|quiabo|maxixe|jerimum/,'Frutas, verduras e hortaliças','cct','200014','200014','Usei produto hortícola, fruta ou ovo da lista legal, com alíquota zero.'],
 [/mandioca|macaxeira|aipim|cana de acucar|\bcana\b|cacau|acai|castanha|pequi|buriti|babaçu|babacu|\bcoco\b|dende|borracha natural|madeira em tora|produto extrativista/,'Produto agropecuário ou extrativista in natura','cct','200036','200036','Usei produto agropecuário, florestal ou extrativista vegetal in natura, com redução de 60%. Se houver industrialização, o tratamento pode mudar.'],
 [/trigo|sorgo|aveia|cevada|centeio|amendoim|gergelim|girassol|canola|feijao caupi|\bfava\b|ervilha|lentilha|grao de bico/,'Grão ou alimento do campo','cct','200034','200034','Usei alimento destinado ao consumo humano da lista legal, com redução de 60%. Se a venda for como insumo agropecuário ou houver diferimento, escolha a opção correspondente abaixo.'],
 [/fertilizante|adubo|defensivo|agrotoxico|herbicida|fungicida|inseticida|racao|farelo|semente|muda|insumo agricola|insumo agropecuario/,'Insumo agropecuário','cct','200038','200038','Usei insumo agropecuário da lista legal, com redução de 60%. Se a operação for diferida, escolha essa opção abaixo.'],
 [/trator|maquina agricola|implemento agricola|colheitadeira|plantadeira/,'Máquina ou implemento agrícola','cct','200038','200038','Usei o tratamento de insumo agropecuário, com redução de 60%. Para produtor rural não contribuinte, pode haver alíquota zero.'],
 [/peixe|pescado|camarao|caranguejo|ostra|marisco|lagosta/,'Pescado','cct','200036','200036','Usei produto pesqueiro ou aquícola in natura, com redução de 60%. Alguns pescados da cesta básica podem ter alíquota zero.'],
 [/frango|galinha|ave abatida/,'Frango','cct','200003','200003','Usei carne de ave da cesta básica, com alíquota zero.'],
 [/porco|suino|carne de porco/,'Carne suína','cct','200003','200003','Usei carne suína da cesta básica, com alíquota zero.'],
 [/queijo|manteiga|iogurte|requeijao|doce de leite/,'Derivado do leite','cct','200034','200034','Usei alimento destinado ao consumo humano da lista legal, com redução de 60%. O produto exato pode mudar o enquadramento.'],
 [/acucar|farinha de trigo|farinha de mandioca|farinha|oleo de soja|azeite|macarrao|massa alimenticia|biscoito|bolacha|pao/,'Alimento de mercado','cct','200034','200034','Usei alimento destinado ao consumo humano da lista legal, com redução de 60%. Alguns itens da cesta básica têm alíquota zero.'],
 [/roupa|vestuario|camisa|calca|vestido|sapato|calcado|tenis|sandalia|chinelo/,'Roupa ou calçado','cct','000001','000001','Usei a tributação integral.'],
 [/geladeira|refrigerador|fogao|televisao|televisor|ar condicionado|maquina de lavar|micro ondas|movel|sofa|cama|colchao|guarda roupa/,'Eletrodoméstico ou móvel','cct','000001','000001','Usei a tributação integral.'],
 [/\bmoto\b|motocicleta/,'Motocicleta','cct','000001','000001','A calculadora apura apenas IBS e CBS. Se houver Imposto Seletivo, inclua-o na base informada.'],
 [/dentista|odontolog|fisioterapia|psicolog|fonoaudiolog|terapia ocupacional|exame de laboratorio|laboratorio|raio x|tomografia|ressonancia|ultrassom/,'Serviço de saúde','cct','200029','200029','Usei serviço de saúde humana da lista legal, com redução de 60%.'],
 [/cadeira de rodas|aparelho auditivo|protese|ortese|dispositivo de acessibilidade/,'Dispositivo de acessibilidade','cct','200031','200031','Usei dispositivo de acessibilidade da lista legal, com redução de 60%. Em compras pelo poder público, pode haver alíquota zero.'],
 [/oculos|lente de contato|aparelho medico|dispositivo medico|seringa|luva cirurgica|mascara cirurgica/,'Dispositivo médico','cct','200030','200030','Usei dispositivo médico da lista legal, com redução de 60%. O produto exato pode mudar o enquadramento.'],
 [/curso de idioma|curso de ingles|curso de espanhol|curso de frances|aula de ingles|escola de idiomas|curso livre|treinamento|aula particular|reforco escolar/,'Curso ou treinamento','cct','200028','200028','Usei serviço de educação da lista legal, com redução de 60%. Nem todo curso entra na lista.'],
 [/academia|educacao fisica|escolinha de futebol|aula de natacao|artes marciais/,'Atividade esportiva','cct','200041','200041','Usei serviço de educação desportiva, com redução de 60%.'],
 [/arquiteto|arquitetura|engenheiro|engenharia|economista|administrador|veterinario|quimico|bibliotecario|biologo|estatistico|museologo|relacoes publicas|tecnico agricola|tecnico industrial|assistente social/,'Profissão intelectual regulamentada','cct','200052','200052','Usei profissão intelectual submetida a conselho profissional, com redução de 30%.'],
 [/cabeleireiro|barbearia|manicure|pedicure|salao de beleza|estetica/,'Serviço de beleza','cct','000001','000001','Usei a tributação integral.'],
 [/conserto|manutencao|reparo|assistencia tecnica|encanador|eletricista|pedreiro|pintor|marceneiro|serralheiro/,'Conserto ou manutenção','cct','000001','000001','Usei a tributação integral. O serviço exato pode ter outro enquadramento.'],
 [/frete|transporte de carga|transportadora|caminhao|mudanca/,'Transporte de carga','cct','000001','000001','Usei a tributação integral. Transportador autônomo não contribuinte pode ter regra própria.'],
 [/motorista de aplicativo|entrega|delivery|motoboy|entregador/,'Entrega ou transporte por aplicativo','cct','000001','000001','Usei a tributação integral. A forma de contratação pode mudar o resultado.'],
 [/venda de casa|vender casa|venda de apartamento|vender apartamento|venda de imovel|vender imovel|compra de imovel|comprar imovel|terreno|\blote\b/,'Venda de imóvel','cct','200046','200046','Usei operação com bem imóvel, com redução de 50% das alíquotas. Pessoa física que não é contribuinte pode não pagar. A base de cálculo do imóvel tem regras próprias.'],
 [/construcao|reforma de casa|\bobra\b|incorporacao/,'Construção ou incorporação','cct','200046','200046','Usei operação com bem imóvel, com redução de 50% das alíquotas. Incorporação e construção têm regras próprias de base e crédito.'],
 [/agencia de viagem|pacote de viagem|excursao|turismo/,'Agência de turismo','cct','200051','200051','Usei agência de turismo, com redução de 40%.'],
 [/cinema|teatro|\bshow\b|espetaculo|evento cultural|producao audiovisual|filme nacional|musica nacional/,'Cultura e eventos','cct','200039','200039','Usei produção nacional artística, cultural, de eventos, jornalística ou audiovisual da lista legal, com redução de 60%.'],
 [/parque de diversao|parque tematico/,'Parque de diversão ou temático','cct','200048','200048','Usei parque de diversão ou temático, com redução de 40%.'],
 [/passagem aerea|voo regional|transporte aereo regional/,'Transporte aéreo regional','cct','200050','200050','Usei transporte aéreo regional coletivo, com redução de 40%.'],
 [/plano funerario|funeraria|assistencia funeraria/,'Plano funerário','cct','011001','011001','Usei plano de assistência funerária, com redução de 60%.'],
 [/plano.*animal|plano.*pet|assistencia.*animal/,'Plano de saúde animal','cct','011005','011005','Usei plano de assistência à saúde de animal doméstico, com redução de 30%.'],

 [/abacate|acerola|ameixa|amora|bergamota|tangerina|caju|caqui|figo|goiaba|jabuticaba|jaca|kiwi|lichia|maracuja|melão|melao|nectarina|pera|pessego|pitanga|romã|roma|tamarindo|umbu|fruta do conde|graviola|cupuacu|acai/,'Fruta','cct','200014','200014','Usei fruta da lista legal, com alíquota zero.'],
 [/abobrinha|aipo|alho|alho poro|aspargo|berinjela|beterraba|brocolis|couve|couve flor|chuchu|espinafre|gengibre|inhame|jilo|mandioquinha|nabo|pepino|pimentao|quiabo|rabanete|repolho|rucula|salsa|cebolinha|coentro|vagem/,'Verdura ou hortaliça','cct','200014','200014','Usei produto hortícola da lista legal, com alíquota zero.'],
 [/castanha de caju|castanha do para|nozes|amendoa|avelã|avela|pistache|macadamia/,'Castanha ou noz','cct','200034','200034','Usei alimento destinado ao consumo humano da lista legal, com redução de 60%.'],
 [/mel|propolis|geleia real/,'Mel e derivados','cct','200036','200036','Usei produto agropecuário in natura, com redução de 60%. Produto industrializado pode ter outro tratamento.'],
 [/farinha de milho|fuba|canjica|pipoca|amido de milho|maizena|tapioca|goma de tapioca|polvilho/,'Farinha e derivados','cct','200003','200003','Usei produto da cesta básica, com alíquota zero, conforme o item exato.'],
 [/sal|vinagre|molho de tomate|extrato de tomate|maionese|ketchup|mostarda|tempero|condimento/,'Tempero ou molho','cct','200034','200034','Usei alimento destinado ao consumo humano da lista legal, com redução de 60%.'],
 [/suco|refrigerante|agua mineral|agua com gas|bebida lactea|achocolatado|cha pronto|energetico/,'Bebida sem álcool','cct','000001','000001','Usei a tributação integral. Bebida açucarada pode ter Imposto Seletivo, que não está neste resultado.'],
 [/vinho|whisky|vodca|vodka|gin|rum|licor|aguardente|cachaca|bebida alcoolica/,'Bebida alcoólica','cct','000001','000001','A calculadora apura apenas IBS e CBS. Se houver Imposto Seletivo, inclua-o na base informada.'],
 [/cigarro|tabaco|charuto|vape|cigarro eletronico/,'Cigarro ou tabaco','cct','000001','000001','A calculadora apura apenas IBS e CBS. Se houver Imposto Seletivo, inclua-o na base informada.'],
 [/perfume|colonia|maquiagem|batom|esmalte|creme para pele|protetor solar|desodorante/,'Cosmético ou perfumaria','cct','000001','000001','Usei a tributação integral.'],
 [/fralda|lenco umedecido|algodao higienico|curativo|gaze|esparadrapo/,'Produto de cuidado pessoal','cct','200035','200035','Usei produto de higiene pessoal da lista legal, com redução de 60%. O item exato pode mudar o enquadramento.'],
 [/cimento|areia|brita|tijolo|bloco|telha|ferro|aco|vergalhao|tinta|argamassa|piso|azulejo|porta|janela|vidro|madeira serrada|compensado|mdf/,'Material de construção','cct','000001','000001','Usei a tributação integral para o material. A operação imobiliária ou a obra pode ter regra própria.'],
 [/pneu|bateria de carro|oleo lubrificante|peca de carro|autopeca|amortecedor|freio|embreagem/,'Peça ou acessório de veículo','cct','000001','000001','Usei a tributação integral.'],
 [/trator usado|carro usado|moto usada|veiculo usado|bem usado|revenda de usado/,'Bem usado','cct','410017','410017','Usei a regra de aquisição de bem móvel usado com crédito presumido para revenda. A conta final depende do crédito e das condições da revenda.'],
 [/software|programa de computador|aplicativo|app|licenca de software|assinatura digital|streaming|jogo eletronico|game/,'Software ou serviço digital','cct','000001','000001','Usei a tributação integral. O tipo de fornecimento pode mudar o enquadramento.'],
 [/internet|banda larga|telefone movel|plano de celular|tv por assinatura|telefonia/,'Telecomunicação','cct','000001','000001','Usei a tributação integral.'],
 [/agua encanada|conta de agua|esgoto|saneamento basico/,'Água e saneamento','cct','000001','000001','Usei a tributação integral como ponto de partida. O serviço exato e a forma de cobrança precisam ser conferidos.'],
 [/coleta de lixo|residuo solido|reciclagem|material reciclavel|sucata/,'Resíduo ou reciclagem','cct','410016','410016','Usei a regra de fornecimento ou aquisição de resíduos sólidos. As condições da operação precisam ser conferidas.'],
 [/seguranca privada|vigilancia|portaria|limpeza|faxina|diarista|jardinagem|paisagismo/,'Serviço de apoio','cct','000001','000001','Usei a tributação integral.'],
 [/publicidade|propaganda|marketing|design|fotografia|filmagem|edicao de video|social media|influenciador/,'Publicidade e criação','cct','000001','000001','Usei a tributação integral. Produção audiovisual nacional da lista legal pode ter redução de 60%.'],
 [/aluguel de carro|locacao de veiculo|aluguel de maquina|locacao de equipamento|aluguel de bem movel/,'Aluguel de bem móvel','cct','000001','000001','Usei a tributação integral. Aluguel de imóvel tem redução própria.'],
 [/corretagem|corretor de imovel|imobiliaria|administracao de imovel/,'Corretagem ou administração imobiliária','cct','000001','000001','Usei a tributação integral. A venda ou locação do imóvel tem regra separada.'],
 [/condominio|taxa de condominio/,'Condomínio','cct','410012','410012','Usei condomínio edilício não optante pelo regime regular. Se o condomínio optar pelo regime regular, o resultado muda.'],
 [/cartorio|tabelionato|registro de imovel|reconhecimento de firma|autenticacao/,'Cartório','cct','000001','000001','Usei a tributação integral como ponto de partida. Emolumentos e taxas podem ter tratamento próprio.'],
 [/passagem de onibus|onibus intermunicipal|onibus interestadual|trem|metro|barco de passageiro|balsa/,'Transporte coletivo','cct','200049','200049','Usei transporte coletivo de passageiros, com redução de 40%. Transporte público coletivo urbano pode ter alíquota zero.'],
 [/onibus urbano|transporte publico|transporte coletivo urbano/,'Transporte público coletivo urbano','cct','400001','400001','Usei transporte público coletivo rodoviário e metroviário, com alíquota zero.'],
 [/taxi|transporte por aplicativo|corrida de aplicativo/,'Táxi ou transporte por aplicativo','cct','000001','000001','Usei a tributação integral.'],
 [/pedagio|exploracao de via|rodovia pedagiada/,'Pedágio','cct','000002','000002','Usei exploração de via. A conta pode depender da forma de cobrança e do contrato.'],
 [/energia solar|painel solar|placa solar|inversor solar|geracao distribuida/,'Equipamento de energia solar','cct','000001','000001','Usei a tributação integral para o equipamento. A energia injetada na rede tem regra própria.'],
 [/carro eletrico|veiculo eletrico|hibrido/,'Veículo elétrico ou híbrido','cct','000001','000001','A calculadora apura apenas IBS e CBS. Se houver Imposto Seletivo, inclua-o na base informada.'],
 [/deficiente|pessoa com deficiencia|carro adaptado|automovel adaptado/,'Automóvel para pessoa com deficiência','cct','200015','200015','Usei venda de automóvel nacional para pessoa com deficiência ou motorista profissional, com alíquota zero, cumpridos os requisitos.'],
 [/taxista|motorista profissional/,'Automóvel para motorista profissional','cct','200015','200015','Usei venda de automóvel nacional para motorista profissional, com alíquota zero, cumpridos os requisitos.'],
 [/cooperativa agropecuaria|cooperativa de producao/,'Cooperativa agropecuária','cct','200054','200054','Usei fornecimento de cooperativa de produção agropecuária a associado não sujeito ao regime regular, com alíquota zero.'],
 [/zona franca|manaus|area de livre comercio/,'Zona Franca ou área de livre comércio','cct','200022','200022','Usei operação destinada à Zona Franca de Manaus, com alíquota zero. O destino e o tipo de bem precisam ser conferidos.'],
 [/pesquisa cientifica|desenvolvimento tecnologico|inovacao|ict\b/,'Pesquisa e desenvolvimento','cct','200016','200016','Usei serviço de pesquisa e desenvolvimento por instituição científica, tecnológica e de inovação, com alíquota zero.'],
 [/reflorestamento|conservacao ambiental|recuperacao de vegetacao|servico ambiental/,'Serviço ambiental','cct','200037','200037','Usei serviço ambiental de conservação ou recuperação da vegetação nativa, com redução de 60%.'],
 [/seguranca da informacao|ciberseguranca|seguranca cibernetica/,'Segurança da informação','cct','200044','200044','Usei serviço de segurança da informação ou cibernética da lista legal, com redução de 60%, cumprido o requisito societário.'],

 [/boi vivo|gado vivo|bezerro|novilha|vaca leiteira|gado de corte/,'Gado vivo','cct','200036','200036','Usei produto agropecuário in natura, com redução de 60%. Produtor rural não contribuinte e diferimento podem mudar o resultado.'],
 [/cavalo|egua|mula|burro|jumento|asno/,'Equino','cct','200036','200036','Usei produto agropecuário in natura, com redução de 60%. O enquadramento exato pode mudar conforme a finalidade.'],
 [/cabra|ovelha|carneiro|bode|caprino|ovino/,'Caprino ou ovino','cct','200036','200036','Usei produto agropecuário in natura, com redução de 60%.'],
 [/leite cru|leite in natura|leite de vaca|leite de cabra/,'Leite in natura','cct','200036','200036','Usei produto agropecuário in natura, com redução de 60%. Leite industrializado da cesta básica pode ter alíquota zero.'],
 [/queijo coalho|queijo minas|queijo mussarela|mussarela/,'Queijo','cct','200034','200034','Usei alimento destinado ao consumo humano da lista legal, com redução de 60%.'],
 [/carne moida|file|picanha|costela|linguica|salsicha|presunto|bacon|mortadela/,'Carne e embutidos','cct','200003','200003','Usei carne da cesta básica, com alíquota zero. Embutido ou produto preparado pode ter outro enquadramento.'],
 [/atum|sardinha|salmao|tilapia|bacalhau|peixe congelado/,'Peixe','cct','200036','200036','Usei produto pesqueiro in natura, com redução de 60%. Alguns pescados da cesta básica podem ter alíquota zero.'],
 [/pao frances|pao de forma|bolo|torta|pizza|lasanha|marmita|quentinha|comida pronta/,'Comida pronta','cct','200047','200047','Usei fornecimento de alimentação, com redução de 40%. Produto embalado de mercado pode ter outro tratamento.'],
 [/cafe em grao|cafe verde|cafe soluvel|capsula de cafe/,'Café','cct','200003','200003','Usei café da cesta básica, com alíquota zero, conforme o produto exato.'],
 [/cha|erva mate|terere|chimarrao/,'Chá e erva-mate','cct','200034','200034','Usei alimento destinado ao consumo humano da lista legal, com redução de 60%.'],
 [/chocolate|bombom|balas|doce|sorvete|picole|acai na tigela/,'Doce e sorvete','cct','000001','000001','Usei a tributação integral. Alimento da lista legal pode ter redução, conforme o produto exato.'],
 [/ração para cachorro|racao para gato|pet shop|banho e tosa|veterinario/,'Produto ou serviço para animal','cct','000001','000001','Usei a tributação integral. Plano de saúde animal tem regra própria.'],
 [/remedio generico|remedio de marca|antibiotico|anti inflamatorio|analgesico|vitamina|suplemento/,'Medicamento ou suplemento','cct','200032','200032','Usei medicamento registrado na Anvisa, com redução de 60%. Suplemento e alguns medicamentos podem ter outro tratamento.'],
 [/fralda geriatrica|absorvente pos parto|coletor menstrual|calcinha absorvente/,'Produto de higiene íntima','cct','200013','200013','Usei produto de higiene da lista legal, com alíquota zero, conforme o item exato.'],
 [/aparelho de pressao|termometro|glicosimetro|teste de gravidez|oxigenio medicinal/,'Produto de saúde','cct','200030','200030','Usei dispositivo médico da lista legal, com redução de 60%. O produto exato pode mudar o enquadramento.'],
 [/creche|educacao infantil|ensino fundamental|ensino medio|pre vestibular|vestibular|enem|concurso publico|curso preparatorio/,'Ensino e curso preparatório','cct','200028','200028','Usei serviço de educação da lista legal, com redução de 60%. Nem todo curso entra na lista.'],
 [/pos graduacao|mestrado|doutorado|mba|especializacao/,'Pós-graduação','cct','200028','200028','Usei serviço de educação da lista legal, com redução de 60%.'],
 [/material escolar|caderno|lapis|caneta|mochila|uniforme escolar/,'Material escolar','cct','000001','000001','Usei a tributação integral. Livro tem imunidade.'],
 [/brinquedo|boneca|bicicleta infantil|jogo de tabuleiro/,'Brinquedo','cct','000001','000001','Usei a tributação integral.'],
 [/bicicleta|patinete|skate|prancha de surf|equipamento esportivo/,'Artigo esportivo','cct','000001','000001','Usei a tributação integral.'],
 [/instrumento musical|violao|guitarra|piano|teclado musical|bateria musical/,'Instrumento musical','cct','000001','000001','Usei a tributação integral.'],
 [/relogio|oculos de sol|bolsa|carteira|cinto|chapeu|bone|joia|bijuteria/,'Acessório pessoal','cct','000001','000001','Usei a tributação integral.'],
 [/notebook gamer|tablet|iphone|android|smartwatch|fone de ouvido|caixa de som|camera fotografica|drone/,'Eletrônico','cct','000001','000001','Usei a tributação integral.'],
 [/impressora|monitor|teclado|mouse|hd externo|pendrive|roteador|modem/,'Informática','cct','000001','000001','Usei a tributação integral.'],
 [/sofa|mesa|cadeira|estante|escrivaninha|berco|armario/,'Móvel','cct','000001','000001','Usei a tributação integral.'],
 [/panela|frigideira|liquidificador|batedeira|air fryer|cafeteira|forno eletrico|aspirador de po|ventilador|aquecedor/,'Utilidade doméstica','cct','000001','000001','Usei a tributação integral.'],
 [/chuveiro|torneira|vaso sanitario|pia|box de banheiro|espelho|lampada|tomada|interruptor|fio eletrico|disjuntor/,'Material elétrico ou hidráulico','cct','000001','000001','Usei a tributação integral para o material.'],
 [/ferramenta|furadeira|parafusadeira|serra eletrica|martelo|chave de fenda|alicate|escada/,'Ferramenta','cct','000001','000001','Usei a tributação integral.'],
 [/tinta de parede|verniz|solvente|massa corrida|gesso|drywall|forro de pvc|calha|rufo/,'Acabamento de obra','cct','000001','000001','Usei a tributação integral para o material.'],
 [/placa de energia solar|bateria solar|gerador|nobreak|carregador de carro eletrico/,'Equipamento de energia','cct','000001','000001','Usei a tributação integral para o equipamento.'],
 [/caminhonete|pickup|suv|onibus usado|caminhao usado|trator usado/,'Veículo usado ou de trabalho','cct','000001','000001','Usei a tributação integral como ponto de partida. Revenda de bem usado pode ter crédito presumido.'],
 [/barco|lancha|jet ski|aviao|helicoptero|aeronave/,'Embarcação ou aeronave','cct','000001','000001','Usei a tributação integral. A calculadora apura apenas IBS e CBS. Se houver Imposto Seletivo, inclua-o na base informada.'],
 [/passagem de trem|passagem de metro|bilhete de onibus|vale transporte/,'Passagem de transporte coletivo','cct','200049','200049','Usei transporte coletivo de passageiros, com redução de 40%. Transporte público urbano pode ter alíquota zero.'],
 [/aluguel de temporada|airbnb|hospedagem por aplicativo|temporada na praia/,'Hospedagem de temporada','cct','200048','200048','Usei hospedagem em imóvel residencial por até noventa dias, com redução de 40%. Locação comum de imóvel tem redução de 70%.'],
 [/coworking|sala comercial|escritorio compartilhado|galpao|deposito|armazem/,'Imóvel comercial','cct','200027','200027','Usei locação de bem imóvel, com redução de 70%. Serviço agregado pode ter outro tratamento.'],
 [/arrendamento rural|aluguel de terra|arrendamento de fazenda|parceria rural/,'Arrendamento rural','cct','200027','200027','Usei locação ou arrendamento de bem imóvel, com redução de 70%. A forma do contrato pode mudar o resultado.'],
 [/servico domestico|empregada domestica|faxineira|babá|baba|cuidador de idoso/,'Serviço doméstico ou de cuidado','cct','000001','000001','Usei a tributação integral como ponto de partida. Relação de emprego não é fornecimento de serviço para IBS e CBS.'],
 [/seguranca|vigilante|porteiro|zelador|sindico profissional/,'Segurança e portaria','cct','000001','000001','Usei a tributação integral.'],
 [/traducao|interprete|revisao de texto|redacao|copywriting|roteiro/,'Tradução e texto','cct','000001','000001','Usei a tributação integral.'],
 [/aula de musica|aula de danca|aula de teatro|oficina cultural/,'Aula cultural','cct','200039','200039','Usei produção ou serviço cultural nacional da lista legal, com redução de 60%. O enquadramento exato pode mudar.'],
 [/ingresso|bilhete de cinema|ingresso de show|ingresso de teatro|festival/,'Ingresso cultural','cct','200039','200039','Usei evento cultural nacional da lista legal, com redução de 60%.'],
 [/jogo de futebol|ingresso de estadio|evento esportivo|competicao esportiva/,'Evento esportivo','cct','200041','200041','Usei serviço de educação desportiva, com redução de 60%. O evento exato pode ter outro enquadramento.'],
 [/museu|exposicao|biblioteca|arquivo historico/,'Museu e patrimônio cultural','cct','200039','200039','Usei serviço de museu, arquivo ou patrimônio cultural da lista legal, com redução de 60%.'],
 [/jornalismo|reportagem|assessoria de imprensa|producao de conteudo jornalistico/,'Jornalismo','cct','200039','200039','Usei produção jornalística nacional da lista legal, com redução de 60%.'],
 [/pesquisa de mercado|pesquisa de opiniao|levantamento estatistico/,'Pesquisa','cct','000001','000001','Usei a tributação integral. Pesquisa científica por instituição de inovação pode ter alíquota zero.'],
 [/desenvolvimento de software|programacao|criacao de site|criacao de aplicativo|suporte de ti|consultoria de ti/,'Serviço de tecnologia','cct','000001','000001','Usei a tributação integral. Segurança da informação da lista legal pode ter redução de 60%.'],
 [/hospedagem de site|servidor em nuvem|cloud|armazenamento em nuvem|backup em nuvem/,'Computação em nuvem','cct','000001','000001','Usei a tributação integral.'],
 [/logistica|armazenagem|distribuicao|centro de distribuicao|operador logistico/,'Logística','cct','000001','000001','Usei a tributação integral.'],
 [/importacao|produto importado|comprar da china|shopee internacional|aliexpress/,'Importação','cct','000001','000001','Usei a tributação integral como ponto de partida. Importação tem regras próprias de base, crédito e recolhimento.'],
 [/venda para o governo|licitacao|compra publica|orgao publico|prefeitura comprando|estado comprando/,'Compra pública','cct','000001','000001','Usei a tributação integral como ponto de partida. Compras públicas têm redutor e regras próprias conforme o ente, o bem ou serviço e o contrato.'],
 [/medicamento para o governo|remedio para prefeitura|compra de remedio pelo sus/,'Medicamento para o poder público','cct','200010','200010','Usei medicamento adquirido pela administração pública, com alíquota zero.'],
 [/dispositivo medico para o governo|equipamento hospitalar para prefeitura/,'Dispositivo médico para o poder público','cct','200005','200005','Usei dispositivo médico adquirido pela administração pública, com alíquota zero.'],
 [/transporte escolar|van escolar|onibus escolar/,'Transporte escolar','cct','200049','200049','Usei transporte coletivo de passageiros, com redução de 40%. Transporte público urbano pode ter alíquota zero.'],
 [/ambulancia|transporte de paciente|remocao hospitalar/,'Transporte de paciente','cct','200029','200029','Usei serviço de saúde humana da lista legal, com redução de 60%. O serviço exato pode mudar o enquadramento.'],
 [/home care|atendimento domiciliar|enfermagem domiciliar/,'Atendimento domiciliar de saúde','cct','200029','200029','Usei serviço de saúde humana da lista legal, com redução de 60%.'],
 [/cirurgia plastica|botox|harmonizacao facial|procedimento estetico/,'Procedimento estético','cct','000001','000001','Usei a tributação integral como ponto de partida. Serviço de saúde da lista legal pode ter redução de 60%.'],
 [/implante dentario|aparelho ortodontico|clareamento dental|protese dentaria/,'Tratamento dentário','cct','200029','200029','Usei serviço de saúde humana da lista legal, com redução de 60%.'],
 [/terapia|psicanalise|atendimento psicologico|consulta psicologica/,'Terapia psicológica','cct','200029','200029','Usei serviço de saúde humana da lista legal, com redução de 60%.'],
 [/personal trainer|treinador pessoal|aula de pilates|pilates|yoga|aula de yoga/,'Treinamento físico','cct','200041','200041','Usei serviço de educação desportiva, com redução de 60%.'],
 [/nutricionista|consulta nutricional|dieta|acompanhamento nutricional/,'Nutrição','cct','200029','200029','Usei serviço de saúde humana da lista legal, com redução de 60%.'],
 [/fonoaudiologia|terapia ocupacional|fisioterapeuta|reabilitacao/,'Reabilitação','cct','200029','200029','Usei serviço de saúde humana da lista legal, com redução de 60%.'],

 [/eucalipto|pinus|teca|mogno|cedro|ipe|madeira de lei|toras de madeira/,'Madeira','cct','200036','200036','Usei produto florestal in natura, com redução de 60%. Madeira serrada ou industrializada pode ter outro tratamento.'],
 [/carvao vegetal|lenha|biomassa|briquetes|pellet de madeira/,'Biomassa e lenha','cct','200036','200036','Usei produto florestal ou extrativista, com redução de 60%. O produto exato pode mudar o enquadramento.'],
 [/borracha|latex|seringueira|resina|oleo de copaiba|andiroba|murumuru|pracaxi/,'Produto extrativista','cct','200036','200036','Usei produto extrativista vegetal in natura, com redução de 60%.'],
 [/minerio|ferro gusa|aco bruto|aluminio|cobre|zinco|estanho|niquel|manganes|bauxita|ouro|prata/,'Minério e metal','cct','000001','000001','Usei a tributação integral. Exportação e regimes específicos podem mudar o resultado.'],
 [/petroleo|gas natural|querosene|oleo combustivel|nafta|asfalto|betume/,'Petróleo e derivados','cct','000001','000001','Usei a tributação integral como ponto de partida. Combustível tem tributação monofásica e regras próprias.'],
 [/plastico|resina plastica|polietileno|polipropileno|pvc|embalagem plastica|garrafa pet/,'Plástico e embalagem','cct','000001','000001','Usei a tributação integral.'],
 [/papel|papelao|celulose|embalagem de papelao|caixa de papelao|saco de papel/,'Papel e celulose','cct','000001','000001','Usei a tributação integral. Papel para livro, jornal e periódico pode ter imunidade.'],
 [/tecido|malha|jeans|algodao tecido|fibra sintetica|poliester|viscose|linho|la\b|fio textil/,'Tecido e fibra','cct','000001','000001','Usei a tributação integral.'],
 [/couro|pele bovina|curtume|couro curtido/,'Couro','cct','000001','000001','Usei a tributação integral como ponto de partida. Produto agropecuário in natura pode ter redução.'],
 [/vidro|garrafa de vidro|fibra de vidro|espelho industrial/,'Vidro','cct','000001','000001','Usei a tributação integral.'],
 [/ceramica|porcelana|louca|telha ceramica|tijolo ceramico/,'Cerâmica','cct','000001','000001','Usei a tributação integral.'],
 [/cimento|concreto|argamassa industrial|cal|gesso industrial|pre moldado/,'Cimento e concreto','cct','000001','000001','Usei a tributação integral para o material.'],
 [/maquina industrial|equipamento industrial|motor eletrico|compressor|gerador industrial|esteira industrial|robo industrial/,'Máquina industrial','cct','000001','000001','Usei a tributação integral.'],
 [/peca industrial|rolamento|valvula industrial|bomba industrial|correia industrial|engrenagem/,'Peça industrial','cct','000001','000001','Usei a tributação integral.'],
 [/produto quimico|solvente industrial|tinta industrial|adesivo|cola industrial|resina epoxi/,'Produto químico','cct','000001','000001','Usei a tributação integral. Insumo agropecuário da lista legal pode ter redução.'],
 [/loja|comercio varejista|venda no varejo|venda no balcao|ponto de venda/,'Comércio varejista','cct','000001','000001','Usei a tributação integral como regra geral. O produto vendido pode ter redução ou alíquota zero.'],
 [/atacado|distribuidor|venda por atacado|atacadista/,'Comércio atacadista','cct','000001','000001','Usei a tributação integral como regra geral. O produto pode ter tratamento próprio e o crédito segue a cadeia.'],
 [/e commerce|loja virtual|venda pela internet|marketplace|venda online/,'Venda pela internet','cct','000001','000001','Usei a tributação integral como regra geral. O produto ou serviço vendido define o tratamento.'],
 [/franquia|royalties|licenciamento de marca|cessao de marca/,'Franquia e royalties','cct','000001','000001','Usei a tributação integral como ponto de partida. A forma do contrato pode mudar o enquadramento.'],
 [/representante comercial|representacao comercial|comissao de venda|corretagem comercial/,'Representação comercial','cct','000001','000001','Usei a tributação integral.'],
 [/despachante|despacho aduaneiro|agente de carga|frete internacional/,'Despacho e comércio exterior','cct','000001','000001','Usei a tributação integral como ponto de partida. Exportação pode ter imunidade.'],
 [/pericia|perito|avaliacao de imovel|laudo tecnico|auditoria|auditor/,'Perícia e auditoria','cct','000001','000001','Usei a tributação integral. Profissão intelectual regulamentada pode ter redução de 30%.'],
 [/traducao juramentada|tradutor publico|interprete comercial/,'Tradução juramentada','cct','000001','000001','Usei a tributação integral.'],
 [/leilao|leiloeiro|arremate|bem leiloado/,'Leilão','cct','000001','000001','Usei a tributação integral como ponto de partida. A natureza do bem e de quem vende pode mudar o resultado.'],
 [/consignacao|venda consignada|produto consignado/,'Consignação','cct','000001','000001','Usei a tributação integral como regra geral. O produto consignado define o tratamento.'],
 [/permuta|troca de bem|troca de imovel|dação em pagamento|dacao em pagamento/,'Permuta','cct','000001','000001','Usei a tributação integral como ponto de partida. Permuta de imóvel tem regra própria de base e crédito.'],
 [/doacao|doar bem|doacao de imovel|doacao de produto/,'Doação','cct','000001','000001','Usei a tributação integral como ponto de partida. Doação sem contraprestação pode não ser operação tributada, conforme o caso.'],
 [/brinde|amostra gratis|bonificacao|produto gratis/,'Brinde e bonificação','cct','000001','000001','Usei a tributação integral como ponto de partida. Brinde e bonificação têm regras próprias conforme a operação.'],
 [/garantia|garantia estendida|seguro garantia|manutencao preventiva/,'Garantia e manutenção','cct','000001','000001','Usei a tributação integral como ponto de partida. Seguro tem regime específico.'],
 [/assinatura|mensalidade de servico|plano mensal|clube de assinatura/,'Assinatura','cct','000001','000001','Usei a tributação integral como regra geral. O serviço assinado define o tratamento.'],
 [/curso online|aula online|ead|ensino a distancia|plataforma de curso/,'Curso online','cct','200028','200028','Usei serviço de educação da lista legal, com redução de 60%. Nem todo curso entra na lista.'],
 [/livro digital|ebook|audiobook|livro eletronico/,'Livro digital','cct','410008','410008','Usei a imunidade de livros, conforme o enquadramento do produto digital.'],
 [/revista digital|jornal digital|assinatura de jornal|portal de noticias/,'Jornal e revista digital','cct','410008','410008','Usei a imunidade de jornais e periódicos, conforme o enquadramento do produto digital.'],
 [/musica|show musical|gravacao musical|producao musical|estudio de gravacao/,'Música','cct','200039','200039','Usei produção artística ou audiovisual nacional da lista legal, com redução de 60%.'],
 [/podcast|canal de video|youtube|criador de conteudo|influencer/,'Conteúdo digital','cct','000001','000001','Usei a tributação integral como regra geral. Produção audiovisual ou jornalística nacional da lista legal pode ter redução.'],
 [/jogo online|skin de jogo|item de jogo|moeda virtual|criptomoeda|bitcoin|ativo virtual/,'Ativo digital','cct','000001','000001','Usei a tributação integral como ponto de partida. Ativo virtual e serviço financeiro têm regras próprias.'],
 [/aposta|bet|aposta online|loteria|jogo de azar|bingo/,'Aposta e loteria','cct','011004','011004','Usei concursos e prognósticos. Apostas e loterias têm regime específico e podem ter Imposto Seletivo.'],
 [/previdencia privada|plano de previdencia|aposentadoria privada|fundo de pensao/,'Previdência privada','cct','010002','010002','Usei serviço financeiro. Previdência complementar tem redução e base própria conforme o plano.'],
 [/seguro de vida|seguro saude|seguro de carro|seguro residencial|seguro empresarial/,'Seguro','cct','010002','010002','Usei serviço financeiro. Seguro tem redução e base própria conforme a modalidade.'],
 [/capitalizacao|titulo de capitalizacao/,'Capitalização','cct','010002','010002','Usei serviço financeiro. Capitalização tem redução e base própria conforme a modalidade.'],
 [/consorcio|grupo de consorcio|administradora de consorcio/,'Consórcio','cct','000001','000001','Usei a tributação integral como ponto de partida. Consórcio tem regime específico de serviço financeiro.'],
 [/arrendamento mercantil|leasing|locacao financeira/,'Leasing','cct','000001','000001','Usei a tributação integral como ponto de partida. Arrendamento mercantil tem regras próprias.'],
 [/factoring|fomento mercantil|cessao de credito|desconto de duplicata/,'Factoring e cessão de crédito','cct','000001','000001','Usei a tributação integral como ponto de partida. Serviço financeiro tem regime específico.'],
 [/cambio|troca de moeda|remessa internacional|transferencia internacional/,'Câmbio e remessa','cct','000001','000001','Usei a tributação integral como ponto de partida. Câmbio tem regime específico.'],
 [/cartao de credito|maquininha|adquirente|meio de pagamento|pix empresarial/,'Meio de pagamento','cct','000001','000001','Usei a tributação integral como ponto de partida. Serviço financeiro e arranjo de pagamento têm regras próprias.'],
 [/saude ocupacional|medicina do trabalho|exame admissional|exame demissional|seguranca do trabalho/,'Saúde ocupacional','cct','200029','200029','Usei serviço de saúde humana da lista legal, com redução de 60%.'],
 [/plano odontologico|convenio odontologico/,'Plano odontológico','cct','011002','011002','Usei plano de assistência à saúde, com redução de 60%.'],
 [/farmacia de manipulacao|remedio manipulado|formula manipulada/,'Medicamento manipulado','cct','200032','200032','Usei medicamento com redução de 60%. O produto manipulado exato pode mudar o enquadramento.'],
 [/cosmetico profissional|produto para salao|tintura de cabelo|alisamento|progressiva capilar/,'Produto e serviço de beleza','cct','000001','000001','Usei a tributação integral.'],
 [/tatuagem|piercing|micropigmentacao|design de sobrancelha/,'Tatuagem e estética','cct','000001','000001','Usei a tributação integral.'],
 [/hotel para cachorro|creche para cachorro|adestramento|passeador de cachorro/,'Serviço para animal','cct','000001','000001','Usei a tributação integral.'],
 [/funeraria|velorio|sepultamento|cremacao|jazigo|cemiterio/,'Serviço funerário','cct','011001','011001','Usei plano ou serviço funerário com redução de 60%, conforme a operação.'],
 [/mudanca residencial|transporte de moveis|guarda moveis|self storage/,'Mudança e guarda-móveis','cct','000001','000001','Usei a tributação integral.'],
 [/aluguel de roupa|aluguel de fantasia|aluguel de vestido|locacao de roupa/,'Aluguel de roupa','cct','000001','000001','Usei a tributação integral.'],
 [/aluguel de festa|buffet|salao de festa|decoracao de festa|organizacao de evento/,'Festa e evento','cct','000001','000001','Usei a tributação integral como regra geral. Evento cultural nacional da lista legal pode ter redução.'],
 [/fotografia de casamento|filmagem de casamento|ensaio fotografico/,'Fotografia e filmagem','cct','000001','000001','Usei a tributação integral. Produção audiovisual nacional da lista legal pode ter redução.'],
 [/aula de reforco|professor particular|tutor|monitoria/,'Aula particular','cct','200028','200028','Usei serviço de educação da lista legal, com redução de 60%.'],
 [/intercambio|curso no exterior|estudar fora|agencia de intercambio/,'Intercâmbio','cct','200051','200051','Usei agência de turismo, com redução de 40%. O curso no exterior pode ter regra própria.'],
 [/passaporte|visto|documento de viagem|seguro viagem/,'Documento e seguro viagem','cct','000001','000001','Usei a tributação integral como ponto de partida. Seguro tem regime específico.'],
 [/aluguel de barco|passeio de barco|passeio turistico|city tour|guia de turismo/,'Passeio turístico','cct','200051','200051','Usei agência de turismo, com redução de 40%. O serviço exato pode mudar o enquadramento.'],
 [/transporte escolar|transporte de funcionario|fretamento|onibus fretado|van fretada/,'Fretamento','cct','200049','200049','Usei transporte coletivo de passageiros, com redução de 40%.'],
 [/entrega de encomenda|correio|sedex|pacote|postagem|transportadora de encomenda/,'Encomenda','cct','000001','000001','Usei a tributação integral.'],
 [/coleta de entulho|cacamba|remocao de entulho|limpeza de terreno|rocagem/,'Entulho e limpeza de terreno','cct','000001','000001','Usei a tributação integral.'],
 [/dedetizacao|controle de pragas|desinsetizacao|descupinizacao/,'Controle de pragas','cct','000001','000001','Usei a tributação integral.'],
 [/instalacao de ar condicionado|instalacao eletrica|instalacao hidraulica|instalacao de internet/,'Instalação','cct','000001','000001','Usei a tributação integral.'],
 [/reforma de apartamento|reforma comercial|pintura de imovel|impermeabilizacao|telhado/,'Reforma de imóvel','cct','200046','200046','Usei operação com bem imóvel, com redução de 50%. Serviço de manutenção isolado pode ter outro tratamento.'],
 [/loteamento|desmembramento|regularizacao fundiaria|usucapiao/,'Loteamento e regularização','cct','200046','200046','Usei operação com bem imóvel, com redução de 50%. A operação exata pode mudar o resultado.'],
 [/financiamento imobiliario|credito imobiliario|emprestimo para casa/,'Financiamento imobiliário','cct','000001','000001','Usei a tributação integral como ponto de partida. Serviço financeiro tem regime específico.'],
 [/energia eolica|turbina eolica|usina solar|usina hidreletrica|termelétrica|termeletrica/,'Geração de energia','cct','000001','000001','Usei a tributação integral como ponto de partida. Energia elétrica tem diferimento nas etapas anteriores ao consumo.'],
 [/saneamento|tratamento de agua|tratamento de esgoto|rede de agua|rede de esgoto/,'Saneamento','cct','000001','000001','Usei a tributação integral como ponto de partida. O serviço exato precisa ser conferido.'],
 [/reciclagem de plastico|reciclagem de papel|reciclagem de vidro|reciclagem de metal|ferro velho/,'Reciclagem','cct','410016','410016','Usei a regra de resíduos sólidos. As condições da operação precisam ser conferidas.'],
 [/transferencia entre (filiais|lojas|estabelecimentos)|mandar mercadoria para (outra filial|outra loja)|transferir estoque/,'Transferência entre estabelecimentos do mesmo contribuinte','cct','410002','410002','Transferência entre estabelecimentos do mesmo contribuinte não tem incidência de IBS e CBS.'],
 [/bonificacao.*nota|produto bonificado|bonificacao de mercadoria/,'Bonificação constante do documento fiscal','cct','410001','410001','Bonificação que consta do documento fiscal e não depende de evento posterior não integra a base.'],
 [/amostra gratis|amostra gratuita|doacao sem contrapartida/,'Doação ou amostra grátis sem contraprestação','cct','410003','410003','Doação e amostra grátis sem contraprestação em benefício do doador não têm incidência, observadas as regras de crédito.'],
 [/venda feita pela prefeitura|fornecimento pelo municipio|fornecimento pelo estado|fornecimento pela uniao|servico prestado pela prefeitura/,'Fornecimento realizado pelo poder público','cct','410005','410005','Fornecimento realizado diretamente por União, estado, Distrito Federal ou município tem imunidade, nas condições da lei.'],
 [/igreja|templo|entidade religiosa/,'Fornecimento por entidade religiosa','cct','410006','410006','Fornecimento por entidade religiosa ou templo tem imunidade, nas condições da lei.'],
 [/partido politico|sindicato|instituicao de assistencia social|entidade social sem fins lucrativos/,'Fornecimento por partido, sindicato ou instituição social','cct','410007','410007','Partidos, sindicatos e instituições de educação e assistência social têm imunidade nas condições da lei.'],
 [/transportador autonomo nao contribuinte|caminhoneiro autonomo|frete de autonomo/,'Transportador autônomo não contribuinte','cct','410015','410015','Usei a regra do transportador autônomo não contribuinte; o comprador contribuinte pode ter crédito presumido.'],
 [/residuo solido|material reciclavel|catador|sucata para reciclagem/,'Resíduos sólidos para reciclagem','cct','410016','410016','Aquisição de resíduos sólidos de pessoa física, cooperativa ou catador pode ter crédito presumido e regra própria.'],
 [/venda de imovel por pessoa fisica|pessoa fisica vendendo (casa|apartamento|imovel)|aluguel.*pessoa fisica nao contribuinte/,'Imóvel de pessoa física não contribuinte','cct','410028','410028','Operação com imóvel por pessoa física não considerada contribuinte não tem incidência; quantidade e receita podem mudar o enquadramento.'],
 [/prouni|bolsa do prouni|faculdade pelo prouni/,'Educação pelo Prouni','cct','200025','200025','No Prouni, a CBS fica zerada e o IBS segue a redução da educação; para R$ 1.000,00 em março de 2027, são R$ 0,40 de IBS.'],
 [/comunicacao institucional.*governo|publicidade institucional para prefeitura|campanha institucional do governo/,'Comunicação institucional para a administração pública','cct','200040','200040','Comunicação institucional à administração pública tem redução de 60%.'],
 [/bem.*soberania|servico.*soberania|defesa nacional.*governo/,'Bens e serviços de soberania para o poder público','cct','200043','200043','Bens e serviços relativos à soberania fornecidos à administração pública têm redução de 60%.'],
 [/reabilitacao urbana|zona historica|centro historico.*reforma|imovel.*area de reabilitacao/,'Reabilitação urbana','cct','200045','200045','Projeto de reabilitação urbana pode ter redução de 60%; locação em zona reabilitada tem regra própria.'],
 [/profissional autonomo.*(saude|educacao)|medico autonomo|dentista autonomo|professor autonomo/,'Serviço de saúde ou educação por autônomo','cct','200055','200055','Serviço com redução de 60% prestado por autônomo segue o código próprio da base oficial.'],
 [/advogado autonomo|contador autonomo|engenheiro autonomo|arquiteto autonomo/,'Profissão intelectual por autônomo','cct','200056','200056','Serviço de profissão intelectual prestado por autônomo tem redução de 30% e código próprio.'],
 [/insumo.*produtor rural nao contribuinte|venda para produtor rural nao contribuinte|fornecimento para tac|transportador autonomo de carga.*insumo/,'Fornecimento para produtor rural não contribuinte ou TAC','cct','200002','200002','Fornecimento para produtor rural não contribuinte ou transportador autônomo de carga tem alíquota zero nas hipóteses da lei.'],
 [/ouro.*ativo financeiro|ouro.*investimento|comprar ouro no banco/,'Ouro como ativo financeiro','cct','410011','410011','Ouro definido em lei como ativo financeiro ou instrumento cambial tem imunidade.'],
 [/radio gratuita|tv aberta|radiodifusao gratuita|emissora de radio|emissora de tv/,'Radiodifusão gratuita','cct','410010','410010','Comunicação por radiodifusão de recepção livre e gratuita tem imunidade.'],
 [/condominio nao optante|condominio residencial.*taxa|taxa de condominio/,'Condomínio edilício não optante','cct','410012','410012','Condomínio edilício não optante pelo regime regular não é contribuinte nessa operação.'],
 [/gorjeta|taxa de servico.*restaurante|dez por cento do garcom/,'Gorjeta em alimentação','cct','410019','410019','A gorjeta repassada ao trabalhador pode ficar fora da base do fornecimento de alimentação, nas condições da lei.'],
 [/taxa de intermediacao.*comida|comissao do aplicativo.*restaurante|intermediacao.*delivery/,'Intermediação em alimentação','cct','410020','410020','O valor de intermediação pode ficar fora da base do fornecimento de alimentação, nas condições da lei.'],
 [/desconto financeiro|desconto.*pagamento antecipado|abatimento financeiro/,'Desconto financeiro','cct','410036','410036','Desconto financeiro não integra a base de cálculo, nas condições da lei.'],
 [/devolucao de mercadoria|produto devolvido|devolver compra|troca de produto/,'Devolução ou troca de mercadoria','cct','000001','000001','Devolução e troca ajustam a operação original; o imposto acompanha o valor que realmente fica na venda, com documento fiscal próprio.'],
 [/venda cancelada|cancelamento da venda|compra cancelada/,'Cancelamento da operação','cct','000001','000001','Se a operação é cancelada de verdade, o imposto é ajustado pelo documento fiscal de cancelamento.'],
 [/cliente nao pagou|inadimplencia|calote|fiado nao pago/,'Cliente que não pagou','cct','000001','000001','Não pagar não apaga automaticamente o imposto da operação; a recuperação segue regra própria e precisa ser conferida.'],
 [/venda parcelada|parcelamento da compra|pagar em parcelas|credito parcelado/,'Venda parcelada','cct','000001','000001','Parcelar o pagamento não muda, por si só, o enquadramento do produto ou serviço; juros e encargos podem ter regra própria.'],
 [/taxa da maquininha|taxa do cartao|venda no cartao|receber no pix|pagamento no pix/,'Pagamento por cartão ou Pix','cct','000001','000001','Cartão ou Pix é meio de pagamento. O imposto segue o produto ou serviço vendido; a taxa da maquininha é outra operação.'],
 [/frete incluso|frete cobrado|entrega cobrada|valor do frete na nota/,'Frete cobrado na operação','cct','000001','000001','Frete ligado à venda pode integrar o valor da operação conforme quem contrata e como é cobrado; transporte autônomo tem regra própria.'],
 [/estoque parado|mercadoria vencida|produto estragado|perda de estoque|roubo de mercadoria/,'Perda, roubo ou perecimento de estoque','cct','410030','410030','Perecimento, roubo, furto ou extravio pode exigir estorno do crédito apropriado.'],
 [/venda para empresa|venda b2b|comprador contribuinte|cliente empresa/,'Venda para empresa contribuinte','cct','000001','000001','Empresa compradora pode aproveitar crédito se for contribuinte e a compra der direito a crédito; isso não muda a alíquota da venda.'],
 [/venda para consumidor|consumidor final|cliente pessoa fisica/,'Venda para consumidor final','cct','000001','000001','Consumidor final suporta o imposto no preço e não aproveita crédito.'],
 [/compra para revender|mercadoria para revenda|estoque para revenda/,'Compra para revenda','cct','000001','000001','Quem compra para revender pode creditar o imposto da compra se for contribuinte do regime regular.'],
 [/compra para uso proprio|uso e consumo|material de escritorio da empresa/,'Compra para uso próprio da empresa','cct','000001','000001','Compra para uso da empresa pode gerar crédito no regime regular, salvo vedação específica.'],
 [/consultoria|assessoria/,'Consultoria','lc','17.01','000001','Usei a tributação integral. Profissões intelectuais regulamentadas podem ter redução de 30%.']
];
var EXPLICACOES=[
 [/split payment|pagamento dividido|separacao do imposto/,'Split payment','É a separação do imposto no momento do pagamento. Em vez de o vendedor receber tudo e recolher depois, o sistema de pagamento separa a parte do IBS e da CBS e manda esse valor ao Fisco. A ideia é reduzir sonegação e dar crédito com mais segurança a quem comprou.'],
 [/o que e (a )?cbs|que e (a )?cbs|significa cbs/,'CBS','A CBS é a Contribuição sobre Bens e Serviços, o imposto federal novo que substitui principalmente PIS e Cofins. Em março de 2027, a alíquota de referência usada nesta calculadora é 10,4%, antes das reduções de cada produto ou serviço.'],
 [/o que e (o )?ibs|que e (o )?ibs|significa ibs/,'IBS','O IBS é o Imposto sobre Bens e Serviços de estados e municípios. Ele substitui principalmente ICMS e ISS. Nesta calculadora, ele aparece separado em IBS estadual e IBS municipal.'],
 [/cesta basica/,'Cesta básica','Os produtos da Cesta Básica Nacional relacionados na lei têm alíquota zero de IBS e CBS. Arroz, feijão, leite, café e carnes, por exemplo, podem entrar nessa regra conforme o produto exato. Pergunte pelo nome do alimento para ver a conta.'],
 [/quando comeca|quando entra em vigor|qual.*prazo|calendario da reforma/,'Quando começa','2026 é o ano de teste, com CBS de 0,9% e IBS estadual de 0,1%. Em janeiro e fevereiro de 2027, esse teste continua. A partir de março de 2027, a CBS de referência passa a 10,4%, com IBS estadual e municipal de 0,05% cada. As alíquotas seguintes ainda dependem de fixação.'],
 [/simples nacional|mei|microempreendedor/,'Simples Nacional e MEI','Esta calculadora faz a conta do regime regular do IBS e da CBS. Quem está no Simples Nacional ou é MEI tem regra própria e não deve usar este resultado como se fosse a guia do mês. Pergunte pelo produto para ver a tributação fora do Simples.'],
 [/gasolina|diesel|etanol|combustivel|gas de cozinha|glp/,'Combustível','Combustível tem tributação monofásica: a cobrança se concentra numa etapa da cadeia e costuma ser calculada por quantidade, não simplesmente por uma porcentagem do preço na bomba. Por isso, esta calculadora não transforma gasolina, diesel ou etanol numa conta comum de IBS e CBS sobre o valor.'],
 [/conta de luz|energia eletrica|conta de energia/,'Energia elétrica','Na energia elétrica, o recolhimento é diferido nas etapas de geração, transmissão e distribuição e acontece no fornecimento para consumo ou para quem não está no regime regular. A conta final também envolve outras parcelas, por isso não é só aplicar uma porcentagem ao total da fatura.'],
 [/emprestimo|financiamento|juros|cartao de credito|seguro|consorcio|banco/,'Serviço financeiro','Banco, seguro, empréstimo e consórcio têm regime específico. A base não é simplesmente o valor total da operação, então esta calculadora não deve aplicar a alíquota comum sobre juros, prêmio ou parcela.'],
 [/credito.*imposto|imposto.*credito|credito tributario/,'Crédito do imposto','Na regra geral, a empresa que compra um bem ou serviço para sua atividade pode aproveitar como crédito o IBS e a CBS pagos na compra, abatendo do imposto devido na venda. É isso que evita cobrar imposto sobre imposto ao longo da cadeia. Há exceções, como uso pessoal e alguns regimes específicos.'],
 [/imposto seletivo|seletivo/,'Imposto Seletivo','O Imposto Seletivo é um imposto adicional sobre produtos e serviços considerados prejudiciais à saúde ou ao meio ambiente, como cigarro e bebida alcoólica. O IS integra a base do IBS e da CBS. A calculadora apura apenas IBS e CBS. Se houver Imposto Seletivo, inclua-o na base informada.'],
[/cashback|devolucao do imposto|imposto de volta/,'Cashback','É a devolução de parte do IBS e da CBS para famílias de baixa renda, em compras definidas na lei. A devolução é personalizada e não significa que o produto seja vendido sem imposto na prateleira.'],
 [/diferimento|adiamento do imposto|pagar depois/,'Diferimento','É o adiamento do recolhimento para uma etapa seguinte da cadeia. O imposto não desaparece: ele é cobrado depois, quando acontece a operação seguinte prevista na regra.'],
 [/credito presumido/,'Crédito presumido','É um crédito criado pela lei mesmo quando não houve pagamento anterior correspondente. Ele serve para reduzir a carga em situações específicas, como algumas aquisições de produtor rural ou de bem usado para revenda.'],
 [/monofasico|monofasica|uma etapa so/,'Tributação monofásica','É a cobrança concentrada numa única etapa da cadeia, comum em combustíveis. Nas etapas seguintes, não se cobra de novo da mesma forma.'],
 [/aliquota zero|imposto zero|sem imposto/,'Alíquota zero','Significa que a alíquota do IBS e da CBS é zero naquela operação. É diferente de imunidade e de não incidência, embora o valor pago possa ser zero nos três casos.'],
 [/reducao de aliquota|desconto no imposto|aliquota reduzida/,'Redução de alíquota','É um desconto legal sobre a alíquota de referência. Redução de 60%, por exemplo, faz a pessoa pagar 40% da alíquota cheia, antes de considerar créditos.'],
 [/regime regular|regime normal/,'Regime regular','É a regra geral do IBS e da CBS: cobra-se o imposto na venda e aproveita-se crédito do imposto pago nas compras da atividade. Regimes específicos e o Simples Nacional têm regras próprias.'],
 [/nao cumulatividade|imposto sobre imposto|efeito cascata/,'Não cumulatividade','É a regra que evita imposto sobre imposto. A empresa abate, como crédito, o IBS e a CBS pagos nas compras ligadas à sua atividade.'],
 [/principio do destino|imposto no destino|onde consome/,'Princípio do destino','O IBS fica, em regra, para o lugar onde o bem ou serviço é consumido, não para o lugar de onde ele saiu. Isso muda a disputa entre estados e municípios.'],
 [/nota fiscal|documento fiscal|nf e|nfe|nfs e|nfse/,'Nota fiscal','A nota fiscal passa a trazer os campos do IBS, da CBS e, quando houver, do Imposto Seletivo. Ela é a base para calcular o imposto, separar o pagamento e reconhecer crédito.'],
 [/cst|codigo de situacao tributaria/,'CST','É o código de situação tributária. Ele indica a situação da operação para fins do IBS e da CBS e trabalha junto com o cClassTrib.'],
 [/cclasstrib|codigo de classificacao tributaria/,'cClassTrib','É o código de classificação tributária. Ele identifica o tratamento da operação: tributação integral, redução, alíquota zero, imunidade, diferimento ou regime específico.'],
 [/ncm|codigo do produto/,'NCM','É a Nomenclatura Comum do Mercosul, o código que classifica mercadorias. A pessoa comum não precisa decorar esse código para usar a calculadora: ela pode perguntar pelo nome do produto.'],
 [/nbs|codigo do servico/,'NBS','É a Nomenclatura Brasileira de Serviços, o código que classifica serviços. A pessoa comum pode perguntar pelo nome do serviço, sem saber o código.'],
 [/pessoa fisica|particular|venda entre pessoas/,'Pessoa física','Pessoa física só paga IBS e CBS quando a lei a considera contribuinte, por exemplo pela habitualidade ou pelo volume de operações. Venda ocasional de bem próprio, em regra, não é operação tributada.'],
 [/autonomo|profissional liberal|trabalhador por conta propria/,'Autônomo','Autônomo pode ser contribuinte do IBS e da CBS conforme a atividade e o regime. Algumas profissões intelectuais regulamentadas têm redução de 30%, e há regras para autônomo não contribuinte em situações específicas.'],
 [/contribuinte|quem paga o imposto novo/,'Contribuinte','Contribuinte é quem a lei coloca como responsável pelo IBS e pela CBS na operação. Em regra, é quem fornece bem ou serviço no exercício de atividade econômica, com exceções como produtor rural não contribuinte e nanoempreendedor.'],
 [/base de calculo|sobre qual valor/,'Base de cálculo','É o valor sobre o qual a alíquota é aplicada. Em regra, é o valor da operação, com ajustes previstos na lei. Em imóveis e serviços financeiros, a base tem regras próprias.'],
 [/fato gerador|quando o imposto nasce/,'Fato gerador','É o acontecimento que faz nascer a obrigação de pagar o imposto. No IBS e na CBS, em regra, é o fornecimento de bem ou serviço.'],
 [/comite gestor|cgibs/,'Comitê Gestor do IBS','É a entidade que administra o IBS de estados e municípios, edita regras comuns, arrecada, distribui a receita e coordena a fiscalização.'],
[/guerra fiscal|beneficio fiscal estadual|incentivo fiscal/,'Guerra fiscal','É a disputa entre estados e municípios usando benefícios fiscais para atrair empresas. Com o IBS no destino e alíquota uniforme, essa disputa perde força.'],
 [/fundo de compensacao|fcbf|compensacao de beneficio fiscal/,'Fundo de Compensação','É o fundo criado para compensar, durante a transição, empresas que tinham benefícios fiscais de ICMS concedidos por prazo certo e sob condições.'],
 [/fundo de desenvolvimento regional|fdr/,'Fundo de Desenvolvimento Regional','É o fundo para reduzir desigualdades regionais e sociais, financiando infraestrutura, inovação e atividades produtivas.'],
 [/reforma tributaria|novo sistema tributario/,'Reforma tributária','É a troca dos tributos atuais sobre consumo por um modelo com CBS federal, IBS de estados e municípios e Imposto Seletivo para produtos prejudiciais à saúde ou ao meio ambiente.'],
 [/iva dual|imposto sobre valor agregado/,'IVA dual','É o modelo com dois impostos sobre valor agregado: a CBS, da União, e o IBS, de estados e municípios, com regras parecidas e cobrança no destino.'],
 [/aliquota de referencia|aliquota padrao/,'Alíquota de referência','É a alíquota usada como ponto de partida para manter a arrecadação. Produtos e serviços com redução pagam uma fração dela; alíquota zero paga zero.'],
 [/periodo de transicao|transicao da reforma/,'Período de transição','É o caminho de 2026 a 2032 para sair dos tributos antigos e chegar ao regime permanente em 2033, com testes, redução gradual de ICMS e ISS e subida do IBS.'],
 [/regime permanente|sistema definitivo/,'Regime permanente','Em 2033, o IBS substitui integralmente o ICMS e o ISS. PIS e Cofins dão lugar à CBS antes disso. A redução do IPI a zero tem exceções.'],
 [/credito acumulado|saldo credor|credito parado/,'Crédito acumulado','É o crédito de IBS ou CBS que sobra porque a empresa comprou mais do que vendeu, exportou ou vendeu com alíquota menor. A lei prevê compensação e ressarcimento em prazos definidos.'],
 [/ressarcimento|devolucao de credito|reembolso do imposto/,'Ressarcimento','É a devolução em dinheiro do crédito acumulado que não foi usado para abater imposto. O prazo e o procedimento dependem do tipo de operação.'],
 [/apuracao assistida|declaracao pre preenchida/,'Apuração assistida','É a apuração montada pelo Fisco com os documentos fiscais eletrônicos, para a empresa conferir, ajustar e pagar ou compensar.'],
 [/obrigacao acessoria|declaracao fiscal|escrituracao/,'Obrigação acessória','É o dever de informar, emitir documento, escriturar e declarar. Não é o imposto em si, mas descumprir pode gerar multa e perda de benefício.'],
 [/documento fiscal eletronico|nota eletronica/,'Documento fiscal eletrônico','É o registro eletrônico da operação, como nota fiscal de produto ou serviço. Ele alimenta cálculo, crédito, split payment e apuração.'],
 [/local da operacao|onde o imposto e devido|destino da operacao/,'Local da operação','É o lugar que a lei escolhe para cobrar o IBS. Em regra, é o destino do bem ou o domicílio de quem consome o serviço, com exceções para imóveis, transporte e outros casos.'],
 [/exportacao de servico|servico para fora do pais/,'Exportação de serviço','Serviço exportado tem imunidade de IBS e CBS quando o resultado é verificado no exterior e os requisitos são cumpridos.'],
 [/importacao de servico|servico do exterior/,'Importação de serviço','Serviço importado pode pagar IBS e CBS no Brasil, conforme o local de consumo e a regra de importação.'],
 [/venda para outro estado|vender para outro estado|cliente em outro estado|mercadoria para outro estado/,'Venda para outro estado','Na venda para outro estado, o IBS segue o princípio do destino: em regra, fica para o estado e o município onde o bem é consumido. A alíquota do produto não muda só porque atravessou a divisa.'],
 [/venda para outra cidade|cliente em outra cidade|servico para outra cidade/,'Venda para outra cidade','O IBS municipal segue, em regra, o município de destino ou de consumo. A cidade do vendedor, sozinha, não decide onde o imposto fica.'],
 [/importacao de produto|comprar produto do exterior|produto importado|importar mercadoria/,'Importação de produto','Produto importado pode pagar IBS e CBS na importação, além de outros tributos e despesas. O enquadramento segue o produto e a finalidade.'],
 [/lucro presumido|lucro real/,'Lucro presumido e lucro real','Lucro presumido e lucro real são regimes do imposto de renda. Para IBS e CBS, a empresa em regra segue o regime regular, com débito na venda e crédito nas compras.'],
 [/regime especifico|regime diferenciado/,'Regime específico','É um conjunto de regras próprias para setores como financeiro, imóveis, combustíveis, saúde, educação, hotelaria, restaurantes e transporte. A base de cálculo e a alíquota podem fugir da regra geral.'],
 [/quem tem direito.*cashback|cashback.*familia|devolucao.*baixa renda/,'Quem tem direito ao cashback','O cashback é voltado a famílias de baixa renda inscritas nos cadastros sociais, para compras definidas na lei. Não é desconto automático para todo comprador.'],
 [/quem fixa.*aliquota|quem decide.*aliquota|aliquota.*senado/,'Quem fixa a alíquota','A alíquota de referência é calculada para manter a arrecadação e fixada por resolução do Senado. Estados e municípios podem fixar suas alíquotas do IBS dentro do desenho da lei.'],
 [/para quem vai o ibs|quem fica com o ibs|dinheiro do ibs/,'Para quem vai o IBS','O IBS é dos estados e municípios. A arrecadação é administrada de forma integrada e distribuída conforme o destino do consumo.'],
 [/para quem vai a cbs|quem fica com a cbs|dinheiro da cbs/,'Para quem vai a CBS','A CBS é federal, da União. Ela substitui principalmente PIS e Cofins no novo desenho.'],
 [/quais produtos.*seletivo|seletivo.*quais|bebida.*seletivo|cigarro.*seletivo/,'Produtos do Imposto Seletivo','O Imposto Seletivo mira bens e serviços prejudiciais à saúde ou ao meio ambiente, como bebidas alcoólicas, produtos fumígenos, bebidas açucaradas, veículos, embarcações, aeronaves, bens minerais e apostas, conforme a lei.'],
 [/nota fiscal.*quem emite|preciso emitir nota|emitir nota fiscal/,'Quem emite nota fiscal','Quem fornece bem ou serviço como contribuinte emite o documento fiscal eletrônico da operação. A nota alimenta crédito, apuração e split payment.'],
 [/credito.*compra.*empresa|empresa.*credito.*compra|aproveitar credito/,'Crédito nas compras da empresa','No regime regular, a empresa aproveita crédito do IBS e da CBS pagos nas compras ligadas à atividade, salvo vedações. É isso que evita imposto sobre imposto.'],
 [/produtor rural.*imposto|imposto.*produtor rural|pequeno produtor/,'Produtor rural','Produtor rural pode ser contribuinte ou não, conforme receita e opção. O não contribuinte tem regra própria e o comprador contribuinte pode ter crédito presumido.'],
 [/mei.*imposto novo|microempreendedor.*ibs|mei.*cbs/,'MEI no imposto novo','O MEI continua em regime próprio e simplificado. A conta do regime regular desta calculadora não é a conta do MEI.'],
 [/simples.*credito|empresa do simples.*credito|comprar de empresa do simples/,'Crédito ao comprar do Simples','Comprar de empresa do Simples Nacional pode gerar crédito para o comprador do regime regular em valor equivalente ao imposto cobrado na operação, conforme a regra aplicável.'],
 [/preco.*subir|preco.*baixar|imposto.*preco|reforma.*preco/,'Efeito no preço','O efeito no preço depende do produto, da alíquota, do crédito da cadeia e da concorrência. Produto com alíquota zero tende a aliviar; serviço hoje pouco tributado pode ficar mais caro.'],
 [/imposto por fora|por dentro|preco com imposto/,'Imposto por fora','No modelo novo, IBS e CBS são calculados por fora: o imposto não entra na própria base. É diferente do cálculo por dentro de tributos atuais.'],
 [/uniformidade do ibs|aliquota unica para tudo|mesma aliquota para tudo/,'Uniformidade do IBS','O IBS tem alíquota uniforme para bens e serviços, com reduções e regimes específicos previstos na lei. Não é cada produto com uma alíquota inventada.'],
 [/quais impostos acabam|impostos que acabam|tributos extintos|cinco tributos/,'Tributos que acabam','Em 2033, o IBS substitui integralmente o ICMS e o ISS. PIS e Cofins dão lugar à CBS antes disso. A redução do IPI a zero tem exceções.'],
 [/icms.*acaba|fim do icms|icms.*reforma/,'ICMS na reforma','O ICMS é reduzido durante a transição e substituído pelo IBS estadual e municipal. Não some de um dia para outro.'],
 [/iss.*acaba|fim do iss|iss.*reforma/,'ISS na reforma','O ISS é reduzido durante a transição e substituído pelo IBS. Serviço passa a seguir a lógica do destino e do crédito.'],
 [/pis.*cofins|fim do pis|fim da cofins/,'PIS e Cofins na reforma','PIS e Cofins são substituídos pela CBS federal no novo desenho, com transição prevista na lei.'],
 [/ipi.*acaba|fim do ipi|ipi.*reforma/,'IPI na reforma','O IPI perde o papel geral de imposto sobre produtos industrializados e fica concentrado em situações ligadas à Zona Franca de Manaus, conforme a transição.'],
 [/iptu.*reforma|iptu.*continua|iptu.*ibs/,'IPTU continua','IPTU continua sendo imposto municipal sobre imóvel urbano. Ele não vira IBS e não é calculado nesta calculadora.'],
 [/ipva.*reforma|ipva.*continua|ipva.*ibs/,'IPVA continua','IPVA continua sendo imposto estadual sobre veículo. Ele não vira IBS; a compra do veículo é outra operação.'],
 [/itbi.*reforma|itbi.*continua|imposto.*transferencia.*imovel/,'ITBI continua','ITBI continua municipal na transmissão onerosa de imóvel entre vivos. IBS e CBS sobre operação imobiliária são outra análise.'],
 [/itcmd|heranca.*imposto|imposto.*heranca|doacao.*itcmd/,'Herança e ITCMD','Herança e doação seguem o ITCMD estadual, com regras próprias. Não são IBS nem CBS.'],
 [/imposto de renda.*reforma|irpf.*reforma|irpj.*reforma/,'Imposto de renda continua','A reforma do consumo não acaba com imposto de renda de pessoa física ou jurídica. IBS e CBS incidem sobre consumo; renda segue outra legislação.'],
 [/inss.*reforma|contribuicao.*folha|encargo.*folha|previdencia.*empresa/,'INSS e folha continuam','INSS e contribuições sobre folha continuam fora do IBS e da CBS. A reforma tratada aqui é a tributação do consumo.'],
 [/fgts.*reforma|fgts.*continua/,'FGTS continua','FGTS continua sendo depósito trabalhista. Operações relacionadas ao FGTS têm regra própria no IBS e na CBS, mas o FGTS não vira imposto de consumo.'],
 [/iof.*reforma|iof.*continua/,'IOF continua','IOF continua existindo nas operações financeiras previstas em lei. Serviço financeiro no IBS e na CBS tem regime específico e não se confunde com IOF.'],
 [/taxa.*lixo|taxa.*iluminacao|contribuicao.*iluminacao|cosip/,'Taxas e iluminação pública','Taxa de lixo e contribuição de iluminação pública são cobranças municipais próprias. Não são IBS nem CBS.'],
 [/simples nacional.*acaba|fim do simples|simples.*continua/,'Simples Nacional continua','O Simples Nacional continua, com adaptação ao IBS e à CBS. A empresa pode avaliar o regime regular para fins de crédito, conforme a lei.'],
 [/zona franca.*continua|zona franca.*acaba|manaus.*reforma/,'Zona Franca continua','A Zona Franca de Manaus foi preservada no desenho da reforma, com regras próprias para manter o diferencial competitivo.'],
 [/beneficio fiscal.*acaba|incentivo.*transicao|beneficio.*compensacao/,'Benefícios fiscais na transição','Benefícios fiscais de ICMS são reduzidos na transição e empresas podem ser compensadas pelo fundo próprio, nas condições da lei.'],
 [/previdencia.*reforma tributaria|aposentadoria.*reforma/,'Previdência fora desta reforma','Aposentadoria e previdência não são o objeto desta calculadora. Aqui a conta é IBS e CBS sobre bens e serviços.'],
 [/ano teste|2026.*reforma|imposto novo em 2026|ibs.*2026|cbs.*2026/,'Ano-teste de 2026','2026 é o ano de teste: CBS de 0,9% e IBS estadual de 0,1%, com IBS municipal de 0%. Para R$ 1.000,00 na tributação integral, são R$ 10,00.'],
 [/janeiro.*2027|fevereiro.*2027|comeco de 2027|inicio de 2027/,'Janeiro e fevereiro de 2027','Em janeiro e fevereiro de 2027, os dados atuais mantêm CBS de 0,9%, IBS estadual de 0,1% e IBS municipal de 0%, conforme o acordo registrado na base.'],
 [/marco.*2027|imposto novo em 2027|cbs.*2027|ibs.*2027/,'Março de 2027','Em março de 2027, na regra geral, a CBS é de 10,4% e o IBS soma 0,05% estadual e 0,05% municipal. Sobre uma base de R$ 1.000,00, o total é R$ 105,00. A calculadora apura apenas IBS e CBS. Se houver Imposto Seletivo, inclua-o na base informada.'],
 [/imposto novo em 2028|ibs.*2028|cbs.*2028|ano de 2028/,'Ano de 2028','Em 2028, o IBS de teste segue em 0,05% estadual e 0,05% municipal nos dados atuais. A CBS de referência desse ano ainda depende de fixação.'],
 [/2029.*reforma|imposto novo em 2029|ibs.*2029/,'Ano de 2029','Em 2029 começa a redução gradual de ICMS e ISS e a subida do IBS. As alíquotas finais ainda dependem de fixação.'],
 [/2030.*reforma|imposto novo em 2030|ibs.*2030/,'Ano de 2030','Em 2030 a transição avança: ICMS e ISS seguem caindo e o IBS segue subindo, conforme os percentuais da Constituição.'],
 [/2031.*reforma|imposto novo em 2031|ibs.*2031/,'Ano de 2031','Em 2031 a transição está perto do fim, com ICMS e ISS bem reduzidos e IBS assumindo a maior parte da tributação estadual e municipal do consumo.'],
 [/2032.*reforma|imposto novo em 2032|ibs.*2032/,'Ano de 2032','2032 é o último ano da transição. ICMS e ISS chegam à fração final antes da extinção no regime permanente.'],
 [/2033.*reforma|imposto novo em 2033|regime.*2033|sistema.*2033/,'Ano de 2033','Em 2033 vale o regime permanente: CBS, IBS e Imposto Seletivo no lugar dos tributos substituídos, com alíquotas de referência fixadas.'],
 [/quando.*pis.*acaba|quando.*cofins.*acaba/,'Quando PIS e Cofins acabam','PIS e Cofins são extintos com a entrada plena da CBS no desenho da transição. A calculadora usa março de 2027 como marco da CBS de referência nos dados atuais.'],
 [/quando.*icms.*acaba|quando.*iss.*acaba/,'Quando ICMS e ISS acabam','ICMS e ISS são reduzidos de 2029 a 2032 e extintos no regime permanente de 2033.'],
 [/contrato.*transicao|contrato antigo.*reforma|preco.*contrato.*imposto/,'Contrato durante a transição','Contrato antigo pode precisar de ajuste de preço quando a carga muda na transição. A lei prevê mecanismos de reequilíbrio em situações específicas.'],
 [/estoque.*transicao|credito.*estoque|mercadoria em estoque/,'Estoque na transição','Mercadoria em estoque na virada pode gerar crédito presumido ou aproveitamento conforme a regra de transição e o tributo antigo pago.'],
 [/saldo credor.*icms|credito.*icms.*transicao|icms acumulado/,'Saldo credor de ICMS','Saldo credor de ICMS existente na transição tem regra própria de aproveitamento e compensação ao longo dos anos seguintes.']
];

function formataValorPergunta(n){
  var partes=String(n).split('.');
  return partes[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+(partes[1]||'00').padEnd(2,'0').slice(0,2);
}
function entendePergunta(texto){
  var q=semAcento(texto),ano=null,valor=null,m;
  if((m=q.match(/\b(202[6-9]|203[0-3])\b/)))ano=parseInt(m[1],10);
  if((m=q.match(/r\$\s*([\d.]+(?:,\d{1,2})?)/)))valor=decimalBR(m[1]);
  else if((m=q.match(/([\d.]+(?:,\d{1,2})?)\s*(mil|milhao|milhoes)?\s*(?:de\s*)?reais/))){
    valor=parseFloat(decimalBR(m[1]));if(m[2]==='mil')valor*=1000;else if(m[2])valor*=1000000;valor=String(valor);
  }else if((m=q.match(/(?:vendi|venda de|valor de|por)\s+([\d.]+(?:,\d{1,2})?)\s*(mil|milhao|milhoes)?\b/))&&!/^20\d\d$/.test(m[1])){
    valor=parseFloat(decimalBR(m[1]));if(m[2]==='mil')valor*=1000;else if(m[2])valor*=1000000;valor=String(valor);
  }
  var meses={janeiro:'01',fevereiro:'02',marco:'03',abril:'04',maio:'05',junho:'06',julho:'07',agosto:'08',setembro:'09',outubro:'10',novembro:'11',dezembro:'12'};
  var mes=null;Object.keys(meses).forEach(function(nome){if(q.indexOf(nome)>=0)mes=meses[nome];});
  var dataPergunta=null;
  if(ano===2027&&!mes)dataPergunta='2027-03-01';
  else if(ano)dataPergunta=ano+'-'+(mes||'01')+'-01';
  return {q:q,ano:ano,valor:valor||'1000',data:dataPergunta||'2027-03-01'};
}
function aplicaResposta(r,ent,notaExtra){
  perguntaNome=r[1];marcaCenario('');
  $('cc-valor').value=formataValorPergunta(ent.valor);
  $('cc-data').value=ent.data;
  ['cc-nCBS','cc-nIBSUF','cc-nIBSMun'].forEach(function(x){$(x).value='';});
  defineTipo(r[2]);elQ.value=r[3];erro('');elAch.innerHTML='';atualizaReferencias();
  $('cc-entendimento').innerHTML='<div class="entendimento"><strong>Entendi:</strong> '+esc(r[1])+', '+moeda(M.fr(ent.valor))+' em '+br(ent.data)+'. '+(r[5]?esc(r[5])+' ':'')+(notaExtra?esc(notaExtra):'')+'</div>';
  buscaCodigo(r[3],true,r[4],function(){calcular(null,true);});
}
function buscaGenerica(ent){
  var parar={quanto:1,vou:1,pagar:1,pago:1,imposto:1,novo:1,venda:1,vendi:1,comprar:1,compra:1,sobre:1,para:1,com:1,sem:1,uma:1,uns:1,umas:1,que:1,qual:1,valor:1,reais:1,real:1,mil:1,ano:1,anos:1,em:1,de:1,do:1,da:1,dos:1,das:1,no:1,na:1,nos:1,nas:1,ao:1,aos:1,por:1,pelo:1,pela:1,meu:1,minha:1,me:1,e:1,o:1,a:1,os:1,as:1,um:1};
  var sinonimos={macaxeira:'mandioca',aipim:'mandioca',remedio:'medicamento',celular:'smartphone',carro:'automovel',moto:'motocicleta',geladeira:'refrigerador',tv:'televisor',roupa:'vestuario',sapato:'calcado',boi:'bovino',porco:'suino',frango:'aves',algudao:'algodao',soija:'soja',alugel:'aluguel',advogadu:'advocacia',mensalidadi:'mensalidade',escolinha:'educacao',onibus:'transporte coletivo'};
  Object.keys(sinonimos).forEach(function(k){ent.q=ent.q.replace(new RegExp('\\b'+k+'\\b','g'),sinonimos[k]);});
  var palavras=ent.q.replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(function(w){return w.length>2&&!parar[w]&&!/^20\d\d$/.test(w)&&!/^\d+$/.test(w);});
  if(!palavras.length){$('cc-pergunta-erro').textContent='Escreva o produto ou serviço. Por exemplo: “venda de algodão em 2027”.';return;}
  $('cc-entendimento').innerHTML='<div class="entendimento">Procurando “'+esc(palavras.join(' '))+'” nas tabelas oficiais...</div>';
  Promise.all([carrega('ncm-descricoes.json'),carrega('nbs-descricoes.json'),carrega('classificacoes.json'),carrega('vinculos-lc116.json')]).then(function(rs){
    var achados=[];
    var itensLc=Object.keys(rs[3].lc).filter(function(k){return k.indexOf('.')>0;}).map(function(k){return [k,rs[3].lc[k]];});
    var itensCct=rs[2].itens.map(function(x){return [x.c,x.d];});
    [['ncm',rs[0].itens],['nbs',rs[1].itens],['lc',itensLc],['cct',itensCct]].forEach(function(par){
      par[1].forEach(function(x){
        var d=semAcento(x[1]),pontos=0;
        palavras.forEach(function(w){if(d===w)pontos+=20;else if(d.indexOf(w+' ')===0)pontos+=12;else if(d.indexOf(' '+w+' ')>=0||d.indexOf(' '+w+';')>=0)pontos+=8;else if(d.indexOf(w)>=0)pontos+=3;});
        if(pontos>=8)achados.push({tipo:par[0],codigo:x[0],desc:x[1],pontos:pontos- Math.min(6,x[1].length/30)+(x[0].length>=8?2:0)});
      });
    });
    achados.sort(function(a,b){return b.pontos-a.pontos;});
    var vistos={},lista=[];
    achados.forEach(function(x){var k=x.tipo+x.desc;if(!vistos[k]&&lista.length<8){vistos[k]=1;lista.push(x);}});
    if(!lista.length){$('cc-entendimento').innerHTML='<div class="entendimento">Não encontrei esse nome nas tabelas. Tente uma palavra mais simples, como “arroz”, “soja”, “escola” ou “aluguel”.</div>';return;}
    $('cc-entendimento').innerHTML='<div class="entendimento"><strong>Qual destas opções é a sua?</strong><ul class="achados">'+lista.map(function(x,i){
      var f=x.tipo==='ncm'?fmtNcm:x.tipo==='nbs'?fmtNbs:function(c){return c;};
      return '<li><button type="button" data-achado="'+i+'"><span class="mono">'+esc(f(x.codigo))+'</span> '+esc(x.desc)+'</button></li>';
    }).join('')+'</ul></div>';
    Array.prototype.forEach.call($('cc-entendimento').querySelectorAll('[data-achado]'),function(b){
      b.addEventListener('click',function(){
        var x=lista[parseInt(this.getAttribute('data-achado'),10)];
        perguntaNome=x.desc;marcaCenario('');$('cc-valor').value=formataValorPergunta(ent.valor);$('cc-data').value=ent.data;
        defineTipo(x.tipo);elQ.value=(x.tipo==='ncm'?fmtNcm:x.tipo==='nbs'?fmtNbs:function(c){return c;})(x.codigo);atualizaReferencias();
        $('cc-entendimento').innerHTML='<div class="entendimento"><strong>Você escolheu:</strong> '+esc(x.desc)+'. Agora confira o tratamento abaixo.</div>';
        buscaCodigo(x.codigo,true,null,function(){var sel=document.querySelector('input[name=cc-cct]:checked');if(sel)calcular(null,true);});
      });
    });
  }).catch(function(){$('cc-entendimento').innerHTML='<div class="entendimento">Não foi possível carregar as tabelas. Verifique a conexão e tente de novo.</div>';});
}
function combinaResposta(r,ent){
  var q=ent.q;
  function troca(nome,cct,nota){return [r[0],nome,'cct',cct,cct,nota];}
  if(/exportacao|exportar|para fora do pais|para o exterior|venda externa|cliente no exterior/.test(q))
    return troca(r[1]+' para exportação','410004','Exportação tem imunidade de IBS e CBS, cumpridos os requisitos. O crédito das compras anteriores segue a regra de ressarcimento.');
  if(/zona franca|manaus|area de livre comercio/.test(q))
    return troca(r[1]+' para a Zona Franca','200022','Usei operação destinada à Zona Franca de Manaus, com alíquota zero. O destino e o tipo de bem precisam ser conferidos.');
  if(/(prefeitura|governo|sus|orgao publico|administracao publica|hospital publico)/.test(q)&&/(remedio|medicamento|vacina)/.test(q))
    return troca('Medicamento para o poder público','200010','Medicamento adquirido pela administração pública tem alíquota zero.');
  if(/(prefeitura|governo|sus|orgao publico|administracao publica|hospital publico)/.test(q)&&/(dispositivo|equipamento hospitalar|aparelho medico)/.test(q))
    return troca('Dispositivo médico para o poder público','200005','Dispositivo médico adquirido pela administração pública tem alíquota zero.');
  if(/(prefeitura|governo|sus|orgao publico|administracao publica)/.test(q)&&/(cadeira de rodas|acessibilidade|aparelho auditivo)/.test(q))
    return troca('Dispositivo de acessibilidade para o poder público','200008','Dispositivo de acessibilidade adquirido pela administração pública tem alíquota zero.');
  if(/produtor rural nao contribuinte|produtor.*nao.*contribuinte|sou produtor rural/.test(q))
    return troca(r[1]+' por produtor rural não contribuinte','410014','Usei a regra do produtor rural não contribuinte. O limite e as condições precisam ser conferidos; comprador contribuinte pode ter crédito presumido.');
  if(/nanoempreendedor|sou nano/.test(q))
    return troca(r[1]+' por nanoempreendedor','410035','Usei a regra do nanoempreendedor, sem incidência de IBS e CBS.');
  if(/cooperativa/.test(q)&&/(agro|produtor|associado|leite|soja|milho|cafe)/.test(q))
    return troca(r[1]+' por cooperativa agropecuária','200054','Usei fornecimento de cooperativa de produção agropecuária a associado não sujeito ao regime regular, com alíquota zero.');
  return r;
}

function responderPergunta(){
  var texto=$('cc-pergunta').value.trim();
  $('cc-pergunta-erro').textContent='';
  if(!texto){$('cc-pergunta-erro').textContent='Escreva sua pergunta do seu jeito. Por exemplo: “venda de algodão em 2027”.';$('cc-pergunta').focus();return;}
  var ent=entendePergunta(texto),r=null;
  for(var j=0;j<EXPLICACOES.length;j++){if(EXPLICACOES[j][0].test(ent.q)){
    perguntaNome=EXPLICACOES[j][1];
    $('cc-entendimento').innerHTML='<div class="entendimento"><strong>'+esc(EXPLICACOES[j][1])+':</strong> '+esc(EXPLICACOES[j][2])+'</div>';
    $('cc-entendimento').scrollIntoView({behavior:'smooth',block:'center'});
    return;
  }}
  for(var i=0;i<RESPOSTAS.length;i++){if(RESPOSTAS[i][0].test(ent.q)){r=RESPOSTAS[i];break;}}
  if(r)aplicaResposta(combinaResposta(r,ent),ent,ent.ano&&ent.ano>2027?'As alíquotas desse ano ainda não estão todas fixadas, por isso o resultado pode pedir uma alíquota simulada.':'');
  else buscaGenerica(ent);
}
$('cc-perguntar').addEventListener('click',responderPergunta);
$('cc-pergunta').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();responderPergunta();}});
Array.prototype.forEach.call(document.querySelectorAll('[data-pergunta]'),function(b){
  b.addEventListener('click',function(){$('cc-pergunta').value=this.getAttribute('data-pergunta');responderPergunta();});
});

var SETORES={
 agro:['Algodão','Soja','Milho','Mandioca','Café','Banana','Trator','Fertilizante','Ração','Peixe','Frango','Leite'],
 mercado:['Arroz','Feijão','Carne','Ovo','Sabonete','Detergente','Absorvente','Remédio','Celular','Roupa','Geladeira','Livro'],
 saude:['Consulta médica','Dentista','Plano de saúde','Remédio','Vacina','Exame de laboratório','Cadeira de rodas','Óculos'],
 educacao:['Mensalidade escolar','Faculdade','Curso de inglês','Academia','Livro','Escolinha de futebol'],
 casa:['Aluguel','Venda de casa','Condomínio','Material de construção','Reforma de casa','Móvel','Conta de luz','Internet'],
 servicos:['Advogado','Contador','Cabeleireiro','Manicure','Encanador','Eletricista','Consultoria','Restaurante','Hotel','Cinema'],
 transporte:['Ônibus','Passagem aérea','Frete','Táxi','Carro','Moto','Pedágio','Combustível']
};
Array.prototype.forEach.call(document.querySelectorAll('[data-setor]'),function(b){
  b.addEventListener('click',function(){
    var itens=SETORES[this.getAttribute('data-setor')]||[];
    $('cc-setor-itens').innerHTML='<div class="sugestoes"><span>Toque numa opção:</span>'+itens.map(function(nome){
      return '<button type="button" data-item-setor="'+esc(nome)+'">'+esc(nome)+'</button>';
    }).join('')+'</div>';
    Array.prototype.forEach.call($('cc-setor-itens').querySelectorAll('[data-item-setor]'),function(x){
      x.addEventListener('click',function(){
        $('cc-pergunta').value='Quanto vou pagar de imposto novo em '+this.getAttribute('data-item-setor').toLowerCase()+' em 2027?';
        responderPergunta();
      });
    });
  });
});
$('cc-falar').addEventListener('click',function(){
  var Reconhecimento=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Reconhecimento){$('cc-pergunta-erro').textContent='Este navegador não ouve a pergunta por voz. Você pode digitar ou tocar numa opção abaixo.';return;}
  var rec=new Reconhecimento();rec.lang='pt-BR';rec.interimResults=true;
  $('cc-pergunta-erro').textContent='Ouvindo... fale sua pergunta.';
  rec.onresult=function(e){
    var texto='';
    for(var i=0;i<e.results.length;i++)texto+=e.results[i][0].transcript;
    $('cc-pergunta').value=texto;
    if(e.results[e.results.length-1].isFinal){$('cc-pergunta-erro').textContent='';responderPergunta();}
  };
  rec.onerror=function(){$('cc-pergunta-erro').textContent='Não consegui ouvir. Tente de novo ou toque numa opção abaixo.';};
  rec.start();
});

mostraSugestoes();atualizaReferencias();
(function inicia(){
  var q=new URLSearchParams(location.search);
  if(q.get('codigo')&&q.get('cct')){
    if(q.get('valor')){var partes=q.get('valor').split('.');$('cc-valor').value=partes[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+(partes[1]||'00').padEnd(2,'0').slice(0,2);}
    if(q.get('data'))$('cc-data').value=q.get('data');
    defineTipo(q.get('tipo')||'ncm');elQ.value=q.get('codigo');[['cbs','cc-nCBS'],['ibsuf','cc-nIBSUF'],['ibsmun','cc-nIBSMun']].forEach(function(par){if(q.get(par[0]))$(par[1]).value=q.get(par[0]).replace('.',',');});atualizaReferencias();
    buscaCodigo(q.get('codigo'),true,q.get('cct'),function(){calcular(null,false);});
  }
})();

})();

/* Um caminho principal por vez: perguntar, situação conhecida ou ajustar. */
(function(){
  var botoes=document.querySelectorAll('[data-caminho]');
  var paineis=document.querySelectorAll('[data-painel]');
  function mostrar(nome){
    botoes.forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-caminho')===nome?'true':'false');});
    paineis.forEach(function(p){p.hidden=p.getAttribute('data-painel')!==nome;});
  }
  botoes.forEach(function(b){b.addEventListener('click',function(){mostrar(b.getAttribute('data-caminho'));});});
  var campo=document.getElementById('cc-pergunta');
  var caixa=document.getElementById('cc-sugestoes-pergunta');
  function norm(x){return x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
  if(campo&&caixa){
    var carregando=false;
    function carregarBase(){
      if(window.CC_PERGUNTAS||carregando)return;carregando=true;
      var sc=document.createElement('script');sc.src='/calculadora-ibs-cbs/perguntas-sugestoes.js';
      sc.onload=function(){campo.dispatchEvent(new Event('input'));};
      document.head.appendChild(sc);
    }
    campo.addEventListener('focus',carregarBase);
    campo.addEventListener('input',function(){
      carregarBase();
      var q=norm(campo.value.trim());
      if(q.length<3){caixa.hidden=true;caixa.innerHTML='';return;}
      var base=window.CC_PERGUNTAS||[];var achadas=[];
      for(var i=0;i<base.length&&achadas.length<6;i++){
        var n=norm(base[i]);
        var palavras=q.split(' ');var ok=palavras.every(function(w){return n.split(' ').some(function(p){return p.indexOf(w)===0;});});if(ok)achadas.push(base[i]);
      }
      if(!achadas.length){caixa.hidden=true;caixa.innerHTML='';return;}
      caixa.innerHTML='';
      achadas.forEach(function(pergunta){
        var b=document.createElement('button');b.type='button';b.textContent=pergunta;
        b.addEventListener('click',function(){
          campo.value=pergunta;caixa.hidden=true;
          var r=document.getElementById('cc-perguntar');if(r)r.click();
        });
        caixa.appendChild(b);
      });
      caixa.hidden=false;
    });
    campo.addEventListener('blur',function(){setTimeout(function(){caixa.hidden=true;},150);});
  }
  mostrar('pergunta');
})();
