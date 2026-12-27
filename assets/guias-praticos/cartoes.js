/* Cartões (v28): navegação lateral, menu recolhido, posição e âncoras. Sem rede, sem localStorage. */
(function(){
'use strict';
var reduz=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
function viewer(el){return el&&el.closest?el.closest('.gc'):null;}
function trilho(v){return v.querySelector('.gc-trilho');}
function cartoes(v){return Array.prototype.slice.call(v.querySelectorAll('.gc-cartao'));}
function atual(v){
  var t=trilho(v),c=cartoes(v);if(!c.length)return 0;
  var base=c[0].offsetLeft,pos=t.scrollLeft,melhor=0,dist=1e9;
  for(var i=0;i<c.length;i++){var d=Math.abs((c[i].offsetLeft-base)-pos);if(d<dist){dist=d;melhor=i;}}
  return melhor;
}
function ir(v,i,suave){
  var t=trilho(v),c=cartoes(v);if(!c.length)return;
  i=Math.max(0,Math.min(c.length-1,i));
  var alvo=c[i].offsetLeft-c[0].offsetLeft;
  /* Salto de mais de um cartão: sem animação, para o scroll-snap não parar no cartão seguinte. */
  if(suave&&Math.abs(i-atual(v))>1)suave=false;
  try{t.scrollTo({left:alvo,behavior:(suave&&!reduz.matches)?'smooth':'auto'});}catch(_){t.scrollLeft=alvo;}
  if(!suave||reduz.matches)marcar(v,i);
}
function marcar(v,i){
  var c=cartoes(v),n=c.length;if(!n)return;
  var pos=v.querySelector('.gc-posicao');if(pos)pos.textContent=(i+1)+' de '+n;
  var a=v.querySelector('[data-gc-ant]'),p=v.querySelector('[data-gc-prox]');
  if(a)a.disabled=(i===0);if(p)p.disabled=(i===n-1);
  if(v.getAttribute('data-gc-url')==='1'&&v.offsetWidth>0){
    var h='#'+c[i].id;
    /* Primeiro cartão aberto sem âncora: o endereço fica limpo e a página não desce sozinha. */
    if(location.hash!==h&&(i>0||location.hash)){try{history.replaceState(history.state,'',location.pathname+location.search+h);}catch(_){}}
  }
  v.setAttribute('data-gc-i',String(i));
}
var tempo=null;
document.addEventListener('scroll',function(e){
  var t=e.target;if(!t||!t.classList||!t.classList.contains('gc-trilho'))return;
  clearTimeout(tempo);tempo=setTimeout(function(){var v=viewer(t);if(v)marcar(v,atual(v));},90);
},true);
function fecharMenu(v,devolver){
  var m=v.querySelector('.gc-menu'),b=v.querySelector('[data-gc-menu]');if(!m||m.hidden)return;
  m.hidden=true;if(b){b.setAttribute('aria-expanded','false');if(devolver)b.focus();}
}
function abrirMenu(v){
  var m=v.querySelector('.gc-menu'),b=v.querySelector('[data-gc-menu]');if(!m)return;
  m.hidden=false;if(b)b.setAttribute('aria-expanded','true');
  var q=m.querySelector('.gc-busca');if(q){q.value='';filtrar(m,'');q.focus();}
}
function norm(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();}
function filtrar(m,q){
  q=norm(q).trim();
  Array.prototype.forEach.call(m.querySelectorAll('li[data-titulo]'),function(li){li.hidden=!!q&&norm(li.getAttribute('data-titulo')).indexOf(q)===-1;});
}
document.addEventListener('input',function(e){var t=e.target;if(t&&t.classList&&t.classList.contains('gc-busca')){var m=t.closest('.gc-menu');if(m)filtrar(m,t.value);}});
document.addEventListener('click',function(e){
  var el=e.target.closest?e.target:null;if(!el)return;
  document.querySelectorAll('.gc .gc-menu:not([hidden])').forEach(function(m){var v=viewer(m);if(v&&!m.contains(el)&&!el.closest('[data-gc-menu]'))fecharMenu(v,false);});
  var v=viewer(el);if(!v)return;
  var b;
  if((b=el.closest('[data-gc-ant]'))){ir(v,atual(v)-1,true);return;}
  if((b=el.closest('[data-gc-prox]'))){ir(v,atual(v)+1,true);return;}
  if((b=el.closest('[data-gc-menu]'))){var m=v.querySelector('.gc-menu');if(m&&m.hidden)abrirMenu(v);else fecharMenu(v,true);return;}
  if((b=el.closest('[data-gc-ir]'))){e.preventDefault();var i=+b.getAttribute('data-gc-ir');fecharMenu(v,false);ir(v,i,true);var c=cartoes(v)[i];if(c){try{c.focus({preventScroll:true});}catch(_){}}return;}
  if((b=el.closest('[data-gc-voltar]'))){var vb=document.getElementById('gdGuideBack');if(vb){e.preventDefault();vb.click();}return;}
});
document.addEventListener('keydown',function(e){
  var v=viewer(e.target);if(!v)return;
  if(e.key==='Escape'){var m=v.querySelector('.gc-menu');if(m&&!m.hidden){e.preventDefault();fecharMenu(v,true);}return;}
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(e.target.closest('.gc-menu'))return;
  var i=atual(v);
  if(e.key==='ArrowRight'){e.preventDefault();ir(v,i+1,true);}
  else if(e.key==='ArrowLeft'){e.preventDefault();ir(v,i-1,true);}
  else if(e.key==='Home'&&e.target.closest('.gc-trilho')){e.preventDefault();ir(v,0,true);}
  else if(e.key==='End'&&e.target.closest('.gc-trilho')){e.preventDefault();ir(v,cartoes(v).length-1,true);}
});
/* Arrastar com o mouse */
var arr=null;
document.addEventListener('pointerdown',function(e){
  if(e.pointerType!=='mouse'||e.button!==0)return;
  var t=e.target.closest&&e.target.closest('.gc-trilho');if(!t)return;
  if(e.target.closest('a,button,input,summary,select,textarea,label'))return;
  arr={t:t,x:e.clientX,s:t.scrollLeft,mov:false};
});
document.addEventListener('pointermove',function(e){
  if(!arr)return;var dx=e.clientX-arr.x;
  if(!arr.mov&&Math.abs(dx)>6){arr.mov=true;arr.t.classList.add('gc-arrastando');}
  if(arr.mov){arr.t.scrollLeft=arr.s-dx;e.preventDefault();}
});
document.addEventListener('pointerup',function(){
  if(!arr)return;var a=arr;arr=null;if(!a.mov)return;
  a.t.classList.remove('gc-arrastando');var v=viewer(a.t);if(v)ir(v,atual(v),true);
  var bloquear=function(ev){ev.stopPropagation();ev.preventDefault();document.removeEventListener('click',bloquear,true);};
  document.addEventListener('click',bloquear,true);setTimeout(function(){document.removeEventListener('click',bloquear,true);},0);
});
/* Âncoras: #cartao-N e ids antigos (data-ids) */
function cartaoDoHash(v,h){
  if(!h)return -1;var c=cartoes(v);
  for(var i=0;i<c.length;i++){if(c[i].id===h)return i;var ids=(c[i].getAttribute('data-ids')||'').split(' ');if(ids.indexOf(h)!==-1)return i;}
  return -1;
}
/* Visor oculto (gaveta fechada): espera ganhar largura para posicionar o cartão. */
var obs=('ResizeObserver' in window)?new ResizeObserver(function(es){es.forEach(function(e){var v=e.target;if(v.offsetWidth>0){obs.unobserve(v);v.removeAttribute('data-gc-espera');iniciar(v);}});}):null;
function iniciar(v){
  if(v.getAttribute('data-gc-ok'))return;
  if(!v.offsetWidth&&obs){if(!v.getAttribute('data-gc-espera')){v.setAttribute('data-gc-espera','1');obs.observe(v);}return;}
  v.setAttribute('data-gc-ok','1');
  var h='';try{h=decodeURIComponent(location.hash.slice(1));}catch(_){}
  var i=cartaoDoHash(v,h);
  requestAnimationFrame(function(){ir(v,i<0?0:i,false);});
}
window.addEventListener('hashchange',function(){
  document.querySelectorAll('.gc[data-gc-url="1"]').forEach(function(v){var h='';try{h=decodeURIComponent(location.hash.slice(1));}catch(_){}var i=cartaoDoHash(v,h);if(i>=0)ir(v,i,false);});
});
function varrer(){document.querySelectorAll('.gc:not([data-gc-ok]):not([data-gc-espera])').forEach(iniciar);}
if('MutationObserver' in window){new MutationObserver(varrer).observe(document.documentElement,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',varrer);else varrer();
window.GC={ir:function(v,i){ir(v,i,false);},atual:atual};
})();
