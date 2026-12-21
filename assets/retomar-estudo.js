/* Retomar estudo: lê apenas a chave prazo-retomar-estudo-v1, gravada no navegador pelos livretos, pelo RLM e pelos leitores de conceitos.
   Sem rede e sem cookie. O endereço só é seguido quando corresponde a um destino da lista; qualquer falha mantém o acesso oculto.
   Usado pelas páginas que têm o contêiner #retomar-estudo e carregam antes /assets/retomar-estudo-materiais.js.
   Tipos aceitos: capitulo (#capitulo-NN), conceito (#conceito-N) e verbete (#identificador-do-conceito, título "Conceito N. ...").
   Ao acrescentar, renomear ou remover capítulos ou conceitos, atualizar a lista em /assets/retomar-estudo-materiais.js. */
(function(){
'use strict';
var caixa=document.getElementById('retomar-estudo');
if(!caixa)return;
var CHAVE='prazo-retomar-estudo-v1',RAIZ='/material-para-concursos-publicos/';
var MATERIAIS=window.PRAZO_MATERIAIS;
if(!MATERIAIS||typeof MATERIAIS!=='object')return;
function destino(){
var bruto,r,m,base,ancora,n,titulo,prefixo,mt;
try{bruto=window.localStorage.getItem(CHAVE);}catch(e){return null;}
if(typeof bruto!=='string'||bruto.length>1000)return null;
try{r=JSON.parse(bruto);}catch(e){return null;}
if(!r||typeof r!=='object'||typeof r.material!=='string'||typeof r.titulo!=='string'||typeof r.endereco!=='string'||typeof r.data!=='string')return null;
if(!Object.prototype.hasOwnProperty.call(MATERIAIS,r.material))return null;
m=MATERIAIS[r.material];
base=RAIZ+m[1]+'#';
if(r.endereco.slice(0,base.length)!==base)return null;
ancora=r.endereco.slice(base.length);
titulo=r.titulo.replace(/\s+/g,' ').trim();
if(titulo.length>200||/[\u0000-\u001f\u007f<>]/.test(titulo))return null;
if(m[2]==='verbete'){
if(!/^[a-z0-9]+(?:-[a-z0-9]+){0,11}$/.test(ancora)||ancora.length>80)return null;
mt=/^Conceito ([1-9]\d?)\. \S/.exec(titulo);
if(!mt)return null;
n=parseInt(mt[1],10);
}else{
if(m[2]==='capitulo'){if(!/^capitulo-\d{2}$/.test(ancora))return null;prefixo='Capítulo ';}
else{if(!/^conceito-[1-9]\d?$/.test(ancora))return null;prefixo='Conceito ';}
n=parseInt(ancora.slice(9),10);
if(titulo.indexOf(prefixo+n+'. ')!==0)return null;
}
if(!(n>=1&&n<=m[3]))return null;
if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(r.data)||isNaN(Date.parse(r.data)))return null;
return{href:base+ancora,material:m[0],titulo:titulo};
}
function mostrar(){
try{
var d=destino();
if(!d){caixa.hidden=true;return;}
var a=caixa.querySelector('.retomar-estudo__link');
a.setAttribute('href',d.href);
a.setAttribute('aria-label','Retomar estudo: '+d.material+', '+d.titulo);
caixa.querySelector('.retomar-estudo__material').textContent=d.material;
caixa.querySelector('.retomar-estudo__ponto').textContent=d.titulo;
caixa.hidden=false;
}catch(e){try{caixa.hidden=true;}catch(e2){}}
}
mostrar();
try{window.addEventListener('pageshow',function(ev){if(ev&&ev.persisted)mostrar();});}catch(e){}
})();
