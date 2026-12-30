/* Contador de Prazos (/contador-de-prazos/): cards por data, com o link "O que fazer?".
   Os prazos estão em prazos.js; o título e o texto curto de cada card, em cards.js.
   A lista completa está escrita no HTML, para os buscadores e para quem abre a página sem JavaScript. */
/* ═══════════════════════════════════════════════════════════════════
   REGRA ÚNICA DE CONTAGEM DOS PRAZOS (decisão B1 do autor, 15/10/2026)
   - O prazo vence às 23h59min59s do dia indicado, no horário de Brasília
     (UTC-3; não há horário de verão em vigor). A conta não depende do
     fuso do aparelho de quem acessa.
   - A data exibida é a da norma, sem prorrogação automática para dia útil.
   - "Faltam N dias" = dias de calendário entre hoje (Brasília) e a data do
     prazo. No próprio dia, N = 0 e o card mostra "Último dia" até
     23h59min59s. Às 00h00 do dia seguinte o prazo sai dos cards.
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
  return {dias:Math.round((Date.UTC(y,mo,dia)-hoje)/86400000),vencido:fim<agora};
}
function daysDiff(d,agoraMs){return prazoInfo(d,agoraMs).dias;}
function prazoAberto(d,agoraMs){return !prazoInfo(d,agoraMs).vencido;}

(function(){
  var MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  var SEM=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
  var ORDEM={agir:0,preparar:1,acompanhar:2};
  var SETA='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>';
  var trilho,faixa,vivos=[],atual=-1,diaMontado=null,espera=0,trava=0;
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function chave(d){return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate();}
  function calmo(){try{return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(_){return false;}}
  function falta(n){return n===0?'Último dia':n===1?'Falta 1 dia':'Faltam '+n.toLocaleString('pt-BR')+' dias';}
  function card(m,pos,total){
    var c=CARDS[m.id],n=daysDiff(m.date),d=m.date,dia=d.getDate();
    return '<article class="ct-card" data-card="'+m.id+'" aria-label="'+esc(c.t)+'">'+
      (total>1?'<span class="ct-pos" aria-label="'+pos+' de '+total+' prazos neste dia">'+pos+'/'+total+'</span>':'')+
      '<div class="ct-topo">'+
        '<p class="ct-dia"><span>'+(dia<10?'0'+dia:dia)+'</span><span>'+MESES[d.getMonth()].slice(0,3)+'</span></p>'+
        '<div class="ct-quando">'+
          '<span class="ct-cat"><span class="ct-ponto ct-'+m.cat+'" aria-hidden="true"></span>'+esc(CAT[m.cat].label)+'</span>'+
          '<strong class="'+(n<=7?'ct-perto':'')+'">'+falta(n)+'</strong>'+
          '<span>'+SEM[d.getDay()]+', '+d.getFullYear()+'</span>'+
        '</div>'+
      '</div>'+
      '<h2>'+esc(c.t)+'</h2>'+
      '<div class="ct-corpo">'+
        '<p>'+esc(c.r)+'</p>'+
        '<a class="ct-fazer" data-evento="o-que-fazer" data-prazo="'+m.id+'" href="/contador-de-prazos/o-que-fazer/'+m.id+'/" aria-label="O que fazer? '+esc(c.t)+'">O que fazer?'+SETA+'</a>'+
        '<p class="ct-norma">'+esc(c.n)+'</p>'+
      '</div>'+
    '</article>';
  }
  function montar(){
    diaMontado=daysDiff(new Date(2023,0,1));
    vivos=M.filter(function(m){return CARDS[m.id]&&prazoAberto(m.date);});
    vivos.sort(function(a,b){return a.date-b.date||(CARDS[b.id].d||0)-(CARDS[a.id].d||0)||ORDEM[CARDS[a.id].k]-ORDEM[CARDS[b.id].k]||a.id-b.id;});
    var porDia={},datas=[];
    vivos.forEach(function(m){var k=chave(m.date);if(!porDia[k]){porDia[k]=[];datas.push(k);}porDia[k].push(m);});
    trilho.innerHTML=vivos.map(function(m){var g=porDia[chave(m.date)];return card(m,g.indexOf(m)+1,g.length);}).join('');
    var ano=vivos.length?vivos[0].date.getFullYear():0;
    faixa.innerHTML=datas.map(function(k){
      var g=porDia[k],d=g[0].date,a=d.getFullYear(),novo=a!==ano;ano=a;
      return (novo?'<span class="ct-ano">'+a+'</span>':'')+
        '<button type="button" data-dia="'+k+'" aria-label="'+d.getDate()+' de '+MESES[d.getMonth()]+' de '+a+', '+g.length+(g.length===1?' prazo':' prazos')+'">'+
        '<span>'+d.getDate()+' '+MESES[d.getMonth()].slice(0,3)+'</span><span class="ct-barras" aria-hidden="true">'+g.slice(0,8).map(function(){return '<i></i>';}).join('')+'</span></button>';
    }).join('');
    atual=-1;marcar(0);
  }
  function passo(){var c=trilho.children;return c.length>1?c[1].offsetLeft-c[0].offsetLeft:(c.length?c[0].offsetWidth:1);}
  function marcar(i){
    if(!vivos.length||i===atual)return;
    var antes=atual<0?null:chave(vivos[atual].date),k=chave(vivos[i].date);atual=i;
    [].forEach.call(trilho.children,function(c,n){c.classList.toggle('ct-atual',n===i);});
    [].forEach.call(faixa.querySelectorAll('button'),function(b){
      var eu=b.getAttribute('data-dia')===k;
      if(eu)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
      if(eu){
        var g=vivos.filter(function(m){return chave(m.date)===k;}),pos=g.indexOf(vivos[i]);
        [].forEach.call(b.querySelectorAll('i'),function(t,n){t.className=n===Math.min(pos,7)?'ct-on':'';});
        if(antes!==k)faixa.scrollTo({left:b.offsetLeft-(faixa.clientWidth-b.offsetWidth)/2,behavior:calmo()||antes===null?'auto':'smooth'});
      }
    });
    var a=document.getElementById('ct-anterior'),s=document.getElementById('ct-seguinte');
    if(a)a.disabled=i===0;if(s)s.disabled=i===vivos.length-1;
  }
  /* Enquanto a trilha anda até o card pedido, a rolagem não troca o card marcado. */
  function irPara(i,direto){
    i=Math.max(0,Math.min(vivos.length-1,i));
    var longe=Math.abs(i-atual)>4;
    clearTimeout(trava);trava=setTimeout(function(){trava=0;},direto||longe?150:1500);
    marcar(i);
    trilho.scrollTo({left:i*passo(),behavior:direto||longe||calmo()?'auto':'smooth'});
  }
  /* Endereço com #cdn-<id>: abre o card, ou a lista completa quando a data já passou. */
  function daAncora(){
    var a=/^#cdn-(\d+)$/.exec(location.hash);if(!a)return;
    var id=+a[1];if(id===33)id=29;if(id===34)id=30; /* marcos de 2029 consolidados */
    var alvo=document.getElementById('cdn-'+id),todos=document.getElementById('ct-todos');
    for(var i=0;i<vivos.length;i++)if(vivos[i].id===id){
      /* o navegador abre a lista sozinho quando a âncora está dentro dela */
      if(todos)todos.open=false;
      irPara(i,true);window.scrollTo(0,0);return;
    }
    if(alvo&&todos){todos.open=true;alvo.scrollIntoView({block:'start'});}
  }
  window.iniciarContador=function(){
    trilho=document.getElementById('contador-cards');faixa=document.getElementById('contador-datas');
    if(!trilho||!faixa||typeof M==='undefined'||typeof CARDS==='undefined')return;
    document.documentElement.classList.add('ct-js');
    montar();
    trilho.addEventListener('scroll',function(){
      if(espera||trava)return;espera=requestAnimationFrame(function(){espera=0;
        var fim=trilho.scrollLeft+trilho.clientWidth>=trilho.scrollWidth-4;
        var i=Math.round(trilho.scrollLeft/passo());
        /* no computador cabem vários cards: no fim da trilha o selecionado continua o escolhido */
        if(!(fim&&atual>=i))marcar(Math.min(i,vivos.length-1));
      });
    },{passive:true});
    trilho.addEventListener('scrollend',function(){clearTimeout(trava);trava=0;});
    faixa.addEventListener('click',function(e){
      var b=e.target.closest('button');if(!b)return;
      for(var i=0;i<vivos.length;i++)if(chave(vivos[i].date)===b.getAttribute('data-dia')){irPara(i);return;}
    });
    var a=document.getElementById('ct-anterior'),s=document.getElementById('ct-seguinte');
    if(a)a.addEventListener('click',function(){irPara(atual-1);});
    if(s)s.addEventListener('click',function(){irPara(atual+1);});
    window.addEventListener('hashchange',daAncora);
    if(document.readyState==='complete')daAncora();else window.addEventListener('load',daAncora);
    /* virada do dia, com a página aberta */
    setInterval(function(){if(daysDiff(new Date(2023,0,1))!==diaMontado)montar();},60000);
  };
})();
