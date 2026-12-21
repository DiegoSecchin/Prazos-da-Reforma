/* One shared catalogue; existing question IDs and glossary slugs remain authoritative. */
(()=>{'use strict';
const keys=['carreira','concurso','escopo','materia','assunto','verbete','leitura','simulado'];
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const readContext=()=>Object.fromEntries(keys.map(k=>[k,new URL(location.href).searchParams.get(k)||'']));
let context=readContext(),catalog,bank,promise,simulationData,simulationPromise;
const safeRead=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))||fallback}catch{return fallback}};
function href(path,overrides={},retomar){const u=new URL(path,location.href);if(u.origin!==location.origin)return u.href;const next={...context,...overrides};for(const k of keys){if(next[k])u.searchParams.set(k,next[k]);else u.searchParams.delete(k)}if(retomar)u.searchParams.set('retomar',retomar);else{const r=new URL(location.href).searchParams.get('retomar');if(r)u.searchParams.set('retomar',r)}return u.pathname+u.search+u.hash;}
function set(next,write=true){context={...context,...next};if(write){const u=new URL(location.href);for(const k of keys)context[k]?u.searchParams.set(k,context[k]):u.searchParams.delete(k);history.replaceState(history.state,'',u.pathname+u.search+u.hash)}renderBar();return context;}
async function load(){if(promise)return promise;promise=Promise.all(['/data/jornada-estudo.json','/data/banco-questoes-completo.json'].map(async url=>{const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw Error('Não foi possível carregar a jornada.');return r.json()})).then(async([c,b])=>{catalog=c;bank=b;if(context.simulado)await loadSimulations();return api});return promise;}
function contest(c=context){return catalog.contests.find(x=>x.id===c.concurso)}
function category(c=context){return catalog.categories.find(x=>x.id===c.carreira)}
function edital(c=context){return catalog.editais.find(x=>x.id===contest(c)?.edital)}
function concept(slug,matter){return catalog.concepts.find(x=>x.slug===slug&&(!matter||!x.materia||x.materia===matter))}
async function loadSimulations(){if(simulationData)return simulationData;if(!simulationPromise)simulationPromise=fetch('/data/cnu-ma-simulados.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Os simulados não puderam ser carregados.');return r.json()}).then(d=>simulationData=d);return simulationPromise;}
function simulation(c=context){return simulationData?.profiles.find(p=>p.id===c.simulado)}
function matches(q,c=context){
 const co=contest(c),ca=category(c),scope=c.escopo|| (co?'concurso':'carreira');
 if(c.simulado){const s=simulation(c);if(!s||!s.questionIds.includes(q.id))return false;}
 else if(c.carreira&&!ca||c.concurso&&!co)return false;
 if(c.simulado){/* Explicit reviewed question IDs, not the federal CNU target. */}
 else if(scope==='edital'){
  const e=edital(c);if(!e)return false;const allowed=new Set(e.mappings.filter(m=>m.materia===q.materia).flatMap(m=>m.verbetes));
  if(!(q.verbetes||[]).length||!q.verbetes.every(v=>allowed.has(v)))return false;
  if(co?.target&&!(q.concursos_alvo||[]).includes(co.target))return false;
 }else if(scope==='concurso'&&co){if(!co.target||!(q.concursos_alvo||[]).includes(co.target))return false;}
 else if(ca&&!(q.concursos_alvo||[]).some(t=>ca.targets.includes(t)))return false;
 if(c.materia&&q.materia!==c.materia)return false;
 if(c.assunto&&(q.tema||q.assunto)!==c.assunto)return false;
 if(c.verbete){const v=concept(c.verbete,c.materia);if(!v||(!(q.verbetes||[]).includes(c.verbete)&&!v.questionIds.includes(q.id)))return false;}
 if(c.leitura){const ch=catalog.chapters.find(x=>x.id===c.leitura);if(!ch||!ch.questionIds.includes(q.id))return false;}
 return true;
}
function questions(c=context){return bank.filter(q=>matches(q,c))}
function conceptsFor(list){const ids=new Set(list.map(q=>q.id)),slugs=new Set(list.flatMap(q=>q.verbetes||[]));return catalog.concepts.filter(c=>slugs.has(c.slug)||c.questionIds.some(id=>ids.has(id)))}
function chaptersFor(list){const ids=new Set(list.map(q=>q.id));return catalog.chapters.filter(c=>c.questionIds.some(id=>ids.has(id)))}
function practice(next){const u=new URL(href('/questoes-de-concurso/',{verbete:'',leitura:'',...next}),location.origin);u.searchParams.delete('retomar');u.searchParams.set('iniciar','1');return u.pathname+u.search;}
function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
function link(text,url){const a=el('a',text,'journey-link');a.href=url;return a}
function renderBar(){if(!catalog)return;const temContexto=[context.simulado,context.carreira,context.concurso,context.materia,context.assunto].some(Boolean)||new URL(location.href).searchParams.has('retomar');if(!temContexto&&(!location.pathname.startsWith('/radar-das-carreiras/')||location.pathname.includes('/cnu-ma/'))){document.querySelector('#journey-context')?.remove();return}let bar=document.querySelector('#journey-context');if(!bar){bar=el('nav',null,'journey-context');bar.id='journey-context';bar.setAttribute('aria-label','Sua jornada de estudo');document.body.prepend(bar)}
 bar.replaceChildren();const c=contest(),ca=category(),s=simulation(),labels=[context.simulado?'CNU-MA · '+(s?.label||'Perfil indisponível'):ca?.label,c?.label,context.materia,context.assunto].filter(Boolean);bar.append(el('span',labels.join(' › ')||'Conecte teoria e prática','journey-trail'));
 if(context.simulado){const u=new URL('/radar-das-carreiras/cnu-ma/',location.origin);u.searchParams.set('perfil',context.simulado);if(context.materia)u.searchParams.set('materia',context.materia);const a=link('← Perfis do CNU-MA',u.pathname+u.search);a.dataset.journeyPlain='true';bar.append(a);bar.append(el('span','Treino preparatório; não é prova oficial.','journey-trail'));}
 else bar.append(link('Escolher concurso e assunto',href('/radar-das-carreiras/estudar/')));
 const ret=new URL(location.href).searchParams.get('retomar');if(ret&&/^[a-zA-Z0-9-]{1,80}$/.test(ret))bar.append(link('← Retornar à questão',href('/questoes-de-concurso/',{})+'&sessao='+encodeURIComponent(ret)));
 if(labels.length){const reset=link('Limpar contexto','/radar-das-carreiras/estudar/');reset.dataset.journeyPlain='true';bar.append(reset)}
}
function progress(list){const p=safeRead('prazos-aprovacao-progresso-questoes-v1',{seen:[]}),seen=new Set(p.seen);return list.filter(q=>seen.has(q.id)).length}
function appendPractice(container,c){container.querySelector('.journey-practice')?.remove();const box=el('div',null,'journey-practice');const count=questions(c).length;const a=link('Praticar este assunto'+(count?' · '+count+' questões':''),practice(c));if(count)box.append(a);else box.append(el('span','Ainda não há questões vinculadas a este assunto neste recorte.'));container.append(box);}
function bookActions(){if(!catalog||!document.body.dataset.book)return;for(const s of document.querySelectorAll('.book-chapter[data-chapter="true"]')){const ch=catalog.chapters.find(x=>x.href.split('#')[0]===location.pathname&&x.href.endsWith('#'+s.id));if(ch)appendPractice(s,{...context,verbete:'',leitura:ch.id});}
 for(const s of document.querySelectorAll('.book-legacy')){const c=concept(s.id);if(c)appendPractice(s,{...context,materia:c.materia||context.materia,leitura:'',verbete:c.slug});}}
function mainGlossary(){for(const card of document.querySelectorAll('.gloss-card')){const slug=card.dataset.slug,c=concept(slug);if(!c)continue;const a=card.querySelector('.gloss-study-actions a');if(a){a.textContent='Praticar este assunto';a.href=practice({leitura:'',verbete:slug});a.dataset.journeyExact='true';if(!questions({...context,leitura:'',verbete:slug}).length){a.textContent='Sem questões vinculadas neste recorte';a.removeAttribute('href');a.setAttribute('aria-disabled','true')}}}}
function radarEntry(){const p=location.pathname;if(!p.startsWith('/radar-das-carreiras/')||p.includes('/estudar')||p.includes('/cnu-ma/'))return;
 const panel=catalog.categories.find(c=>c.panel===p);const box=el('section',null,'journey-entry');box.append(el('h2','Estude para o seu concurso'),el('p','Escolha a disciplina e siga para a teoria ou para questões comentadas.'));
 if(panel){set({carreira:panel.id,concurso:context.concurso,escopo:context.escopo||'carreira'});box.append(link('Estudar a teoria',href('/radar-das-carreiras/estudar/')+'&modo=teoria'),link('Resolver questões',href('/radar-das-carreiras/estudar/')+'&modo=questoes'));}
 else{const cnuLink=link('CNU-MA · conhecer os perfis e resolver simulados','/radar-das-carreiras/cnu-ma/');cnuLink.dataset.journeyPlain='true';box.append(cnuLink);for(const cat of catalog.categories){const a=link(cat.label,href('/radar-das-carreiras/estudar/',{carreira:cat.id,concurso:'',escopo:'carreira',materia:'',assunto:'',verbete:'',leitura:'',simulado:''}));box.append(a)}}
 const anchor=document.querySelector('.radar-intro');if(anchor)anchor.after(box);else document.body.insertBefore(box,document.body.firstChild);
}
const api=window.StudyJourney={load,loadSimulations,simulation,href,set,questions,matches,practice,concept,conceptsFor,chaptersFor,progress,el,link,renderBar,get context(){return {...context}},get catalog(){return catalog},get bank(){return bank},contest,category,edital};
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||a.dataset.journeyPlain||a.dataset.journeyExact||a.getAttribute('href').startsWith('#'))return;const u=new URL(a.href);if(u.origin!==location.origin||!/^\/(radar-das-carreiras|questoes-de-concurso|material-para-concursos-publicos\/glossarios-enriquecidos|glossario)(\/|$)/.test(u.pathname))return;
 const overrides={};for(const k of keys)if(u.searchParams.has(k))overrides[k]=u.searchParams.get(k);a.href=href(u.pathname+u.search+u.hash,overrides);if(u.pathname.startsWith('/questoes-de-concurso')&&u.searchParams.has('iniciar')){const target=new URL(a.href);target.searchParams.delete('retomar');a.href=target.href;}
},true);
window.addEventListener('pageshow',()=>{context=readContext();if(catalog)renderBar()});
const boot=()=>load().then(async()=>{if(context.simulado)await loadSimulations();renderBar();radarEntry();bookActions();mainGlossary();document.dispatchEvent(new Event('journey-ready'))}).catch(()=>{const box=el('p','Não foi possível carregar os vínculos de estudo. Os materiais continuam disponíveis; tente atualizar a página.','journey-error');document.querySelector('main')?.prepend(box)});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
/* v18: em /glossario/, o endereço #slug abre o cartão do verbete, quando ele existe no glossário.
   Continuam valendo #gloss-card-slug, ?termo=slug e o formato gloss:slug da busca. */
(function(){'use strict';
if(!/^\/glossario\/?$/.test(location.pathname))return;
function abrir(){var h;try{h=decodeURIComponent((location.hash||'').slice(1))}catch(e){return}
  if(!h||!/^[a-z0-9-]+$/.test(h)||/^(gloss-card-|sec-)/.test(h))return;
  try{if(new URLSearchParams(location.search).get('termo'))return}catch(e){}
  if(typeof GLOSS_SITE==='undefined'||typeof glossGoTo!=='function')return;
  for(var i=0;i<GLOSS_SITE.length;i++){if(GLOSS_SITE[i].slug===h){setTimeout(function(){glossGoTo(h)},180);return}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',abrir);else abrir();
window.addEventListener('hashchange',abrir);
})();
