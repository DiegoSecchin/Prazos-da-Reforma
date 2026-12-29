/* Contador de prazos (/contador-de-prazos/): contagem, filtros e lista. Os dados estão em prazos.js.
   A lista também está escrita no HTML, para quem abre a página sem JavaScript e para os buscadores;
   ao iniciar, este arquivo a troca pela versão com contagem de dias e filtros. */
function esc(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function pad(n){return n<10?'0'+n:String(n)}
function fmtDate(d){return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'})}
/* ═══════════════════════════════════════════════════════════════════
   REGRA ÚNICA DE CONTAGEM DOS PRAZOS (decisão B1 do autor, 15/10/2026)
   - O prazo vence às 23h59min59s do dia indicado, no horário de Brasília
     (UTC-3; não há horário de verão em vigor). A conta não depende do
     fuso do aparelho de quem acessa.
   - A data exibida é a da norma, sem prorrogação automática para dia útil.
   - "Faltam N dias" = dias de calendário entre hoje (Brasília) e a data do
     prazo. No próprio dia, N = 0 e o card mostra "vence hoje" até
     23h59min59s. Às 00h00 do dia seguinte o prazo passa a concluído.
   - O relógio do card principal conta até o fim do dia do prazo.
   prazoInfo() é a única fonte da contagem: card principal, abas, lista e
   selos usam daysDiff() e getCountdown(), que apenas leem prazoInfo().
   O parâmetro opcional agoraMs serve para testes com datas simuladas.
   ═══════════════════════════════════════════════════════════════════ */
var PRAZO_UTC_OFFSET_H=3; /* Brasília = UTC-3 */
function prazoAgora(){return (typeof window!=='undefined'&&typeof window.__prazoAgoraMs==='number')?window.__prazoAgoraMs:Date.now();}
function prazoInfo(d,agoraMs){
  var agora=(typeof agoraMs==='number')?agoraMs:prazoAgora();
  var y=d.getFullYear(),mo=d.getMonth(),dia=d.getDate();
  var fim=Date.UTC(y,mo,dia,23,59,59,999)+PRAZO_UTC_OFFSET_H*3600000;
  var hb=new Date(agora-PRAZO_UTC_OFFSET_H*3600000);
  var hoje=Date.UTC(hb.getUTCFullYear(),hb.getUTCMonth(),hb.getUTCDate());
  var dias=Math.round((Date.UTC(y,mo,dia)-hoje)/86400000);
  var resta=fim-agora;
  var cd=null;
  if(resta>=0){
    var s=Math.floor(resta/1000);
    var m=Math.floor(s/60);s%=60;
    var h=Math.floor(m/60);m%=60;
    var dy=Math.floor(h/24);h%=24;
    cd={d:dy,h:h,m:m,s:s};
  }
  return {dias:dias,vencido:resta<0,hoje:dias===0&&resta>=0,countdown:cd};
}
function daysDiff(d,agoraMs){return prazoInfo(d,agoraMs).dias;}
function getCountdown(d,agoraMs){return prazoInfo(d,agoraMs).countdown;}
function prazoAberto(d,agoraMs){return !prazoInfo(d,agoraMs).vencido;}

/* Com JavaScript, a lista escrita no HTML espera sem as observações e sem os prazos que já passaram. */
document.documentElement.classList.add('js');

/* Estado dos filtros e dos cartões abertos. */
var st={tab:'proximos',cat:'todos',exp:{}};

function getNext(){var up=getUpcoming(1);return up.length?up[0]:null;}
// Lista dos próximos marcos a vencer, ordenados por data (ascendente).
// Um prazo continua "a vencer" até 23h59min59s do próprio dia (prazoInfo).
function getUpcoming(n){
  var arr=filterList().filter(function(m){return prazoAberto(m.date);});
  arr.sort(function(a,b){return a.date-b.date;});
  return (typeof n==='number')?arr.slice(0,n):arr;
}
function filterList(){
  var list=M.slice();
  if(st.tab==='passados')  list=list.filter(function(m){return daysDiff(m.date)<0});
  if(st.tab==='proximos')  list=list.filter(function(m){return daysDiff(m.date)>=0});
  if(st.tab==='urgentes')  list=list.filter(function(m){var d=daysDiff(m.date);return d>=0&&d<=90});
  if(st.cat!=='todos')     list=list.filter(function(m){return m.cat===st.cat});
  return list;
}

/* v17 (proposta A): só apresentação. A contagem continua em prazoInfo() (regra B1);
   estas funções apenas leem daysDiff() e getCountdown(). */
var V17_RM=(function(){try{return window.matchMedia('(prefers-reduced-motion: reduce)');}catch(_){return null;}})();
function v17Movimento(){return !(V17_RM&&V17_RM.matches);}
var V17_ICO={
  hoje:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><path d="M12 16.5h.01"/></svg>',
  urg:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4.5"/><path d="M12 17h.01"/></svg>',
  warn:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  far:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
  data:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17"/><path d="M8 3v4M16 3v4"/></svg>'
};
function v17Urgencia(diff){
  if(diff===0)return{k:'hoje',t:'Hoje'};
  if(diff<=30)return{k:'urg',t:'Urgente · até 30 dias'};
  if(diff<=90)return{k:'warn',t:'Atenção · até 90 dias'};
  return{k:'far',t:'Mais adiante'};
}
function v17Chip(diff){var u=v17Urgencia(diff);return '<span class="v17-urg v17-urg-'+u.k+'">'+V17_ICO[u.k]+'<span>'+u.t+'</span></span>';}
function v17Cat(c){return c?'<span class="v17-cat"><span aria-hidden="true" class="v17-dot" style="background:'+c.bd+'"></span>'+esc(c.label)+'</span>':'';}
/* Base legal: quando traz URL crua, mostra o texto e o link com o rótulo "Fonte oficial". */
function v17Base(base,noCartao){
  var s=String(base||''),m=s.match(/https?:\/\/[^\s<>"]+/);
  if(!m)return esc(s);
  var url=m[0].replace(/[).,;]+$/,'');
  var txt=(s.slice(0,m.index)+s.slice(m.index+m[0].length)).replace(/[\s:;,]+$/,'').trim();
  return (txt?esc(txt)+' · ':'')+'<a class="v17-fonte" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"'+
    (noCartao?' onclick="event.stopPropagation()" onkeydown="event.stopPropagation()"':'')+'>Fonte oficial</a>';
}
/* Página do próprio site sobre o prazo, ao lado da base legal. */
function v17Leia(l){return l?' · <a class="v17-fonte" href="'+esc(l.url)+'" onclick="event.stopPropagation()" onkeydown="event.stopPropagation()">'+esc(l.texto)+'</a>':'';}
function v17Mes(d){var t=d.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});return t.charAt(0).toUpperCase()+t.slice(1);}
/* Algarismos de largura fixa: a Playfair hospedada não traz a variante tabular, então cada algarismo ocupa uma caixa de mesma largura. */
function v17Num(n){return String(n).split('').map(function(c){return '<span class="v17-dig">'+c+'</span>';}).join('');}
function v17Frase(m,cd,diff){
  var hm=cd.h+(cd.h===1?' hora':' horas')+' e '+cd.m+(cd.m===1?' minuto':' minutos');
  if(diff===0)return m.ident+' tem data de hoje, '+fmtDate(m.date)+'. Faltam '+hm+' para o fim do dia.';
  return 'Faltam '+cd.d+(cd.d===1?' dia, ':' dias, ')+hm+' para o fim do dia de '+m.ident+', em '+fmtDate(m.date)+'.';
}
/* Leva ao cartão do prazo na lista ("+1 prazo nesta data"). */
function v17IrPara(ev,id){
  if(!document.getElementById('cdn-'+id)){st.tab='proximos';st.cat='todos';}
  st.exp[id]=true;render();
  var alvo=document.getElementById('cdn-'+id);
  if(!alvo)return true;
  if(ev)ev.preventDefault();
  var card=alvo.closest?alvo.closest('.card'):null,el=card||alvo;
  el.scrollIntoView({behavior:v17Movimento()?'smooth':'auto',block:'center'});
  try{el.focus({preventScroll:true});}catch(_){}
  return false;
}
/* Filtros: sinal de rolagem lateral enquanto houver itens fora da tela. */
function v17Rolagem(){
  ['tabs','cats'].forEach(function(id){
    var el=document.getElementById(id);if(!el)return;
    if(!el.__v17){el.__v17=1;el.addEventListener('scroll',v17Rolagem,{passive:true});
      if(window.ResizeObserver){try{new ResizeObserver(v17Rolagem).observe(el);}catch(_){}}}
    el.classList.toggle('v17-rola',el.scrollWidth-el.clientWidth-el.scrollLeft>4);
  });
  if(!window.__v17Rs){window.__v17Rs=1;window.addEventListener('resize',v17Rolagem);}
}
function renderHero(){
  var el=document.getElementById('hero');
  if(!el)return;
  el.className='v17-cd-hero';
  var todos=getUpcoming(),up=todos.slice(0,1);
  el.hidden=!up.length;
  el.style.display=up.length?'':'none';
  if(!up.length){
    window.__prazoHeroId=null;
    el.innerHTML='';
    return;
  }
  var next=up[0];
  window.__prazoHeroId=next.id;
  var diff=daysDiff(next.date);
  window.__v17HeroDias=diff;
  var cd=getCountdown(next.date)||{d:0,h:0,m:0,s:0};
  var hoje=diff===0;
  var dataNext=fmtDate(next.date);
  var mesma=todos.filter(function(m){return m!==next&&fmtDate(m.date)===dataNext;});
  window.__v17Frase=cd.d+'|'+cd.h+'|'+cd.m;

  var html=''+
    '<article class="v17-cd-card v17-u-'+v17Urgencia(diff).k+'" aria-labelledby="v17-cd-ident">'+
      '<div class="v17-cd-topo">'+
        '<span class="v17-cd-eyebrow">Próxima data do calendário</span>'+v17Cat(CAT[next.cat])+
      '</div>'+
      '<div class="v17-cd-selos">'+v17Chip(diff)+'</div>'+
      '<div class="v17-cd-linha">'+
      '<div class="v17-cd-relogio" role="timer" aria-live="off">'+
        '<p class="v17-sr" id="v17-cd-sr">'+esc(v17Frase(next,cd,diff))+'</p>'+
        '<div aria-hidden="true">'+
          '<p class="v17-cd-numlinha"><span class="v17-cd-num" id="cd-d">'+(hoje?'Hoje':v17Num(cd.d))+'</span>'+
            '<span class="v17-cd-numlbl" id="v17-cd-dlbl">'+(hoje?'':(cd.d===1?'dia':'dias'))+'</span></p>'+
          '<p class="v17-cd-hms">'+(hoje?'faltam ':'e ')+'<span id="cd-h">'+cd.h+'</span> h <span id="cd-m">'+pad(cd.m)+'</span> min'+
            '<span class="v17-cd-s"> <span id="cd-s">'+pad(cd.s)+'</span> s</span>'+(hoje?' até 23h59min59s':'')+'</p>'+
        '</div>'+
      '</div>'+
      '<p class="v17-cd-data">'+V17_ICO.data+'<span>'+dataNext+'</span></p>'+
      '</div>'+
      '<h2 class="v17-cd-ident" id="v17-cd-ident">'+esc(next.ident)+'</h2>'+
      '<p class="v17-cd-em">'+esc(next.ementa)+'</p>'+
      (mesma.length?'<p class="v17-cd-maislinha"><a class="v17-cd-mais" href="#cdn-'+mesma[0].id+'" onclick="return v17IrPara(event,'+mesma[0].id+')">+'+mesma.length+' prazo'+(mesma.length>1?'s':'')+' nesta data</a></p>':'')+
    '</article>';

  el.innerHTML=html;
}

function renderTabs(){
  var tabs=[
    {k:'todos',l:'Todos'},
    {k:'passados',l:'Passados'},
    {k:'proximos',l:'Futuros'},
    {k:'urgentes',l:'Próximos 90d'},
  ];
  var html='';
  for(var i=0;i<tabs.length;i++){
    var t=tabs[i];
    html+='<button aria-pressed="'+(st.tab===t.k?'true':'false')+'" class="tab-btn'+(st.tab===t.k?' act':'')+'" onclick="setTab(\''+t.k+'\')">'+t.l+'</button>';
  }
  document.getElementById('tabs').innerHTML=html;
}

function renderCats(){
  var html='<button aria-pressed="'+(st.cat==='todos'?'true':'false')+'" class="cat-pill'+(st.cat==='todos'?' act':'')+'" onclick="setCat(\'todos\')">Todas</button>';
  for(var k in CAT){
    var c=CAT[k];
    var style=st.cat===k?'background:'+c.bg+';color:'+c.fg+';border-color:'+c.bd+';':'';
    html+='<button aria-pressed="'+(st.cat===k?'true':'false')+'" class="cat-pill'+(st.cat===k?' act':'')+'" style="'+style+'" onclick="setCat(\''+k+'\')">'+esc(c.label)+'</button>';
  }
  document.getElementById('cats').innerHTML=html;
}

function renderList(){
  var list=filterList();
  var total=document.getElementById('total-prazos');
  if(total)total.textContent=list.length===1?'1 prazo encontrado':list.length+' prazos encontrados';
  /* Rodada B: o próximo prazo já está no destaque (hero); não repetir como
     primeiro item da lista de futuros. Só sai da lista nessa posição e
     nessas abas: dados, métricas, filtros e downloads não
     mudam, e o marco continua nas abas Todos/Passados e acessível por
     link direto (#cdn-…). Se ele for o único item, a lista o mantém. */
  if((st.tab==='proximos'||st.tab==='urgentes')&&list.length>1){
    var prox=getNext();
    if(prox&&list[0].id===prox.id&&location.hash!=='#cdn-'+prox.id)list=list.slice(1);
  }
  if(!list.length){document.getElementById('list').innerHTML='<div class="empty">Nenhum prazo para este filtro.</div>';v17Rolagem();return;}
  var html='',mesAnt='';
  for(var i=0;i<list.length;i++){
    var m=list[i];
    /* v17: separador por mês, com a data do próprio marco (a mesma que prazoInfo() recebe) */
    var mes=m.date.getFullYear()+'-'+m.date.getMonth();
    if(mes!==mesAnt){html+='<h3 class="v17-mes">'+v17Mes(m.date)+'</h3>';mesAnt=mes;}
    var diff=daysDiff(m.date);
    var isExp=!!st.exp[m.id];
    var c=CAT[m.cat];
    html+=
      '<div class="card" role="button" tabindex="0" aria-expanded="'+(isExp?'true':'false')+'" onclick="toggleExp('+m.id+')" onkeydown="if(event.key===&quot;Enter&quot;||event.key===&quot; &quot;){event.preventDefault();toggleExp('+m.id+')}">'+
        '<div style="display:flex">'+
          '<div class="card-bar" style="background:'+c.bd+'"></div>'+
          '<div class="card-inner">'+
            '<div class="card-l">'+
              '<div class="card-top">'+
                v17Cat(c)+
                (m.pending?'<span class="card-pend">Regulamentação pendente</span>':'')+
                (m.recurring?'<span class="card-rec">↻ recorrente</span>':'')+
              '</div>'+
              '<div class="card-id">'+esc(m.ident)+'</div>'+
              '<div class="card-em">'+esc(m.ementa)+'</div>'+
              '<div class="card-base">'+v17Base(m.base,true)+v17Leia(m.leia)+'</div>'+
              (isExp?'<div class="card-obs"><span class="card-obs-lbl">obs. técnica</span>'+esc(m.obs)+'</div>':'')+
            '</div>'+
            (function(){var d=diff;var sc=d<0?'cd-past':(d<=30?'cd-urg':(d<=90?'cd-warn':'cd-far'));var dn=d<0?Math.abs(d):d;var isToday=(d===0);var num=isToday?'hoje':String(dn);var lbl=isToday?'':(d<0?'dias atrás':'dias');return '<div class="card-r">'+
              '<div class="cd-mini2 '+sc+'">'+
                '<span id="cdn-'+m.id+'" class="cd-mini2-n'+(isToday?' cd-today':'')+'">'+num+'</span>'+
                (lbl?'<span class="cd-mini2-l">'+lbl+'</span>':'')+
                '<span class="cd-mini2-dt">'+fmtDate(m.date)+'</span>'+
              '</div>'+
              '<span class="chv">'+(isExp?'▴':'▾')+'</span>'+
            '</div>';})()+
          '</div>'+
        '</div>'+
      '</div>';
  }
  document.getElementById('list').innerHTML=html;
  v17Rolagem();
}

function tick(){
  var up=getUpcoming(1);
  /* Virada do dia: o prazo de ontem saiu da lista, ou a contagem de dias mudou; o card principal é remontado. */
  if(window.__prazoHeroId!==undefined&&((up.length?up[0].id:null)!==window.__prazoHeroId||(up.length&&daysDiff(up[0].date)!==window.__v17HeroDias))){try{var sy=window.scrollY;renderHero();renderList();window.scrollTo(0,sy);}catch(_){}}
  if(up.length){
    // Card principal
    var next=up[0],diff=daysDiff(next.date);
    var cd=getCountdown(next.date)||{d:0,h:0,m:0,s:0};
    var dE=document.getElementById('cd-d'),hE=document.getElementById('cd-h'),
        mE=document.getElementById('cd-m'),sE=document.getElementById('cd-s'),
        lE=document.getElementById('v17-cd-dlbl'),fE=document.getElementById('v17-cd-sr');
    if(dE){var nv=diff===0?'Hoje':v17Num(cd.d);if(dE.innerHTML!==nv)dE.innerHTML=nv;}
    if(lE)lE.textContent=diff===0?'':(cd.d===1?'dia':'dias');
    if(hE)hE.textContent=String(cd.h);
    if(mE)mE.textContent=pad(cd.m);
    /* com prefers-reduced-motion, os segundos ficam parados (e ocultos) */
    if(sE&&v17Movimento())sE.textContent=pad(cd.s);
    /* frase para leitor de tela: muda uma vez por minuto */
    var chave=cd.d+'|'+cd.h+'|'+cd.m;
    if(fE&&chave!==window.__v17Frase){window.__v17Frase=chave;fE.textContent=v17Frase(next,cd,diff);}
  }
  for(var i=0;i<M.length;i++){
    var m=M[i];var d=daysDiff(m.date);
    var nEl=document.getElementById('cdn-'+m.id);
    if(nEl){
      var isToday=(d===0);var dn=d<0?Math.abs(d):d;
      nEl.textContent=isToday?'hoje':String(dn);
      nEl.className='cd-mini2-n'+(isToday?' cd-today':'');
      var wrap=nEl.parentNode;
      if(wrap){var sc=d<0?'cd-past':(d<=30?'cd-urg':(d<=90?'cd-warn':'cd-far'));wrap.className='cd-mini2 '+sc;}
    }
  }
}

function render(){
  var sy=window.scrollY;
  renderHero();
  renderTabs();
  renderCats();
  renderList();
  window.scrollTo(0,sy);
}
function setTab(k){st.tab=k;render();}
function setCat(k){st.cat=k;render();}
function toggleExp(id){if(st.exp[id])delete st.exp[id];else st.exp[id]=true;render();}

/* Endereço com #cdn-<id>: mostra o cartão do prazo, mesmo que ele já tenha passado. */
function prazoDaAncora(){
  var a=/^#cdn-(\d+)$/.exec(location.hash);if(!a)return;
  var id=+a[1];
  // Links salvos antes da consolidação dos marcos de 2029.
  if(id===33||id===34){
    id=id===33?29:30;
    history.replaceState(history.state,'','#cdn-'+id);
  }
  if(!M.some(function(m){return m.id===id;}))return;
  if(!document.getElementById('cdn-'+id)){st.tab='todos';st.cat='todos';render();}
  var alvo=document.getElementById('cdn-'+id),card=alvo&&alvo.closest('.card');
  if(card)card.scrollIntoView({behavior:'auto',block:'start'});
}
/* Chamado logo depois da lista, antes de a página aparecer. */
function iniciarContador(){
  var escrita=document.getElementById('list'),antigos=document.getElementById('list-passados');
  if(escrita)escrita.removeAttribute('data-corte');
  if(antigos)antigos.remove();
  render();
  setInterval(tick,1000);
  window.addEventListener('hashchange',prazoDaAncora);
  if(document.readyState==='complete')prazoDaAncora();
  else window.addEventListener('load',prazoDaAncora);
}
