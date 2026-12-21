(()=>{'use strict';
 const screens=[...document.querySelectorAll('.screen')];
 if(!screens.length)return;
 const number=document.body.dataset.lesson||'';
 const navigate=id=>{if(typeof showById==='function')showById(id);else if(typeof show==='function')show(id);};
 const readHash=()=>{let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}if(id&&screens.some(s=>s.id===id))navigate(id);};
 readHash();window.addEventListener('hashchange',readHash);
 document.querySelectorAll('[data-target]').forEach(b=>b.addEventListener('click',()=>{if(screens.some(s=>s.id===b.dataset.target))history.replaceState(null,'','#'+b.dataset.target);}));
 for(const id of ['prev','next','mapbtn']){const b=document.getElementById(id);b?.addEventListener('click',()=>{const s=document.querySelector('.screen.active');if(s)history.replaceState(null,'','#'+s.id);});}
 const viewport=document.querySelector('.viewport');
 let touch=null;
 viewport?.addEventListener('touchstart',e=>{if(e.touches.length!==1){touch=null;return;}const container=e.target.closest('.table-wrap');touch={x:e.touches[0].clientX,y:e.touches[0].clientY,excluded:!!container&&container.scrollWidth>container.clientWidth};},{passive:true});
 viewport?.addEventListener('touchend',e=>{if(!touch||e.changedTouches.length!==1)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;if(!touch.excluded&&Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.6)document.getElementById(dx<0?'next':'prev')?.click();touch=null;},{passive:true});
 const activeObserver=new MutationObserver(()=>{const s=document.querySelector('.screen.active');if(!s)return;const crumb=document.getElementById('crumb');if(crumb)crumb.textContent=(s.dataset.label||'AULA '+number).replace(/AULA\s+\d+/i,'AULA '+number);document.getElementById('prev').disabled=s===screens[0];document.getElementById('next').disabled=s===screens.at(-1);});
 activeObserver.observe(viewport,{subtree:true,attributes:true,attributeFilter:['class']});
 const crumb=document.getElementById('crumb');if(crumb)crumb.textContent=crumb.textContent.replace(/AULA\s+\d+/i,'AULA '+number);
 document.getElementById('prev').disabled=document.querySelector('.screen.active')===screens[0];
})();

/* R7 Área Educacional no celular: fim de aula, índice lateral e tabelas */
(()=>{'use strict';
 const n=parseInt(document.body.dataset.lesson||'',10);
 const screens=[...document.querySelectorAll('.screen')];
 if(!n||!screens.length)return;
 const AULAS=['O novo sistema em mapa','Fato gerador','Base de cálculo','Alíquotas de referência','Regimes diferenciados: arquitetura e técnicas','Regimes diferenciados: enquadramento e aplicação','Monofasia dos combustíveis','Créditos e split payment','Imposto Seletivo'];
 const dois=k=>String(k).padStart(2,'0');
 const link=(href,texto,classe)=>{const a=document.createElement('a');a.href=href;a.textContent=texto;if(classe)a.className=classe;return a;};
 const fim=document.createElement('div');fim.className='ae-fim-aula';
 fim.append(n<9?link('../aula-'+dois(n+1)+'/','Próxima aula: '+dois(n+1)+' · '+AULAS[n]+' →','ae-botao ae-botao-forte'):link('/area-educacional/acervo-ibs-cbs/','Próximo material →','ae-botao ae-botao-forte'),link('../','Todas as aulas','ae-botao'));
 screens[screens.length-1].appendChild(fim);
 const index=document.getElementById('index');
 if(index){
  index.insertBefore(link('/area-educacional/#cartao-2','← Área Educacional','ae-indice-area'),index.firstChild);
  const rod=document.createElement('div');rod.className='ae-indice-rodape';
  if(n>1)rod.append(link('../aula-'+dois(n-1)+'/','← Aula anterior'));
  if(n<9)rod.append(link('../aula-'+dois(n+1)+'/','Próxima aula →'));
  index.appendChild(rod);
 }
 const caixas=[];
 document.querySelectorAll('.table-wrap').forEach(tw=>{
  const caixa=document.createElement('div');caixa.className='ae-tabela';
  const aviso=document.createElement('p');aviso.className='ae-arraste';aviso.textContent='Arraste para os lados para ver todas as colunas.';
  tw.parentNode.insertBefore(aviso,tw);tw.parentNode.insertBefore(caixa,tw);caixa.appendChild(tw);
  tw.addEventListener('scroll',()=>marca(caixa,tw),{passive:true});caixas.push([caixa,tw]);
 });
 function marca(caixa,tw){caixa.classList.toggle('ae-mais',tw.scrollWidth-tw.clientWidth-tw.scrollLeft>2);}
 const todas=()=>caixas.forEach(([c,t])=>marca(c,t));
 const vp=document.querySelector('.viewport');
 if(vp)new MutationObserver(todas).observe(vp,{subtree:true,attributes:true,attributeFilter:['class']});
 window.addEventListener('resize',todas);todas();
})();