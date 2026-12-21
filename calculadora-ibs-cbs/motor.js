/* Motor de cálculo da CBS e do IBS · Prazos da Reforma Tributária
   Tradução para JavaScript do CalculoCbsIbsService da Calculadora de Tributos da Receita Federal
   (github.com/ReceitaFederal/calculadora-rtc-regime-regular, licença MIT): mesmas expressões
   (lidas da base de dados), aritmética exata e arredondamento HALF_EVEN (ABNT NBR 5891):
   valores com 2 casas e alíquotas com 4 casas em pontos percentuais.
   Funciona no navegador (window.MotorRTC) e no Node (module.exports). */
(function(raiz){
'use strict';
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){var t=a%b;a=b;b=t;}return a;}
function F(n,d){if(d===undefined)d=1n;if(d<0n){n=-n;d=-d;}var g=gcd(n,d)||1n;this.n=n/g;this.d=d/g;}
function fr(x){
  if(x instanceof F)return x;
  if(x===null||x===undefined||x==='')return new F(0n);
  var s=String(x).trim();
  var m=s.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
  if(!m)throw new Error('número inválido: '+s);
  var dec=m[3]||'',dig=(m[2]||'0')+dec,exp=(m[4]?parseInt(m[4],10):0)-dec.length;
  var n=BigInt(dig);if(m[1]==='-')n=-n;
  return exp>=0?new F(n*10n**BigInt(exp)):new F(n,10n**BigInt(-exp));
}
F.prototype.add=function(o){o=fr(o);return new F(this.n*o.d+o.n*this.d,this.d*o.d);};
F.prototype.sub=function(o){o=fr(o);return new F(this.n*o.d-o.n*this.d,this.d*o.d);};
F.prototype.mul=function(o){o=fr(o);return new F(this.n*o.n,this.d*o.d);};
F.prototype.div=function(o){o=fr(o);if(o.n===0n)throw new Error('divisão por zero');return new F(this.n*o.d,this.d*o.n);};
F.prototype.neg=function(){return new F(-this.n,this.d);};
F.prototype.cmp=function(o){o=fr(o);var a=this.n*o.d,b=o.n*this.d;return a<b?-1:a>b?1:0;};
/* arredonda a k casas, HALF_EVEN */
F.prototype.round=function(k){
  var p=10n**BigInt(k),num=this.n*p,den=this.d;
  var neg=num<0n;if(neg)num=-num;
  var q=num/den,r=num%den,twice=2n*r;
  if(twice>den||(twice===den&&q%2n===1n))q+=1n;
  return new F(neg?-q:q,p);
};
F.prototype.toFixed=function(k){
  var x=this.round(k),p=10n**BigInt(k),n=x.n*(p/x.d);var neg=n<0n;if(neg)n=-n;
  var s=n.toString().padStart(k+1,'0');var i=s.slice(0,s.length-k),f=s.slice(s.length-k);
  return (neg?'-':'')+i+(k?'.'+f:'');
};
F.prototype.num=function(){return Number(this.n)/Number(this.d);};

/* Avaliador de expressões aritméticas (+ - * / parênteses, números e variáveis). Variável sem valor vale 0, como na Receita. */
function avaliar(expr,vars){
  var t=String(expr).match(/\d+(?:\.\d+)?|[A-Za-z_][A-Za-z0-9_]*|[-+*/()]/g)||[];
  if(t.join('')!==String(expr).replace(/\s+/g,''))throw new Error('expressão não suportada: '+expr);
  var i=0;
  function prim(){
    var k=t[i++];
    if(k==='('){var v=soma();if(t[i++]!==')')throw new Error('parêntese');return v;}
    if(k==='-')return prim().neg();
    if(k==='+')return prim();
    if(/^\d/.test(k))return fr(k);
    if(/^[A-Za-z_]/.test(k))return vars[k]!=null?fr(vars[k]):new F(0n);
    throw new Error('expressão inválida: '+expr);
  }
  function prod(){var v=prim();while(t[i]==='*'||t[i]==='/'){var o=t[i++],w=prim();v=o==='*'?v.mul(w):v.div(w);}return v;}
  function soma(){var v=prod();while(t[i]==='+'||t[i]==='-'){var o=t[i++],w=prod();v=o==='+'?v.add(w):v.sub(w);}return v;}
  var r=soma();if(i!==t.length)throw new Error('expressão inválida: '+expr);return r;
}
function vig(i,f,d){return (!i||i<=d)&&(!f||f>=d);}
function acha(lista,d){if(!lista)return null;for(var i=0;i<lista.length;i++){if(vig(lista[i][1],lista[i][2],d))return lista[i];}return null;}
var CEM=fr(100);
function percParaFracao(p){return fr(p).div(CEM);}
function publicar(fracao){return fracao.mul(CEM).round(4).div(CEM);} /* alíquota publicada: 4 casas em pontos percentuais */

/* periodo: objeto de aliquotas.json (CBS/IBSUF/IBSMun com v ou aviso) */
function aliquotaReferencia(periodos,trib,d){
  for(var i=0;i<periodos.length;i++){var p=periodos[i];if(vig(p.ini,p.fim,d)){var x=p[trib];return x&&x.v!=null?{v:x.v,disp:x.disp,rotulo:p.rotulo}:{aviso:(x&&x.aviso)||'Alíquota não fixada.'};}}
  return null;
}

/* calcula um tributo; retorna objeto com os números (Frac) e a memória de cálculo, ou {erro} */
function calcularTributo(trib,cls,calc,periodos,ent){
  var d=ent.data;
  var vv=acha(calc.vinculos[cls.c],d);
  if(!vv)return {erro:'Este código não tem tratamento tributário vigente na data informada.'};
  var tr=calc.tratamentos[vv[0]];
  if(tr.mono)return {erro:'Tributação monofásica: o cálculo é por quantidade de produto e não está disponível nesta calculadora.'};
  if(tr.ajuste)return {erro:'O cálculo deste código depende de ajuste que a calculadora da Receita ainda não implementa ('+tr.desc+').'};
  var red=null;
  if(tr.red){var r=acha(cls.red[trib],d);red=percParaFracao(r?r[0]:0);}
  var tipo=cls.c==='510001'?'Padrão':cls.tipo;
  var aliq=null,div=false,fonte='';
  var nom=ent.nominais&&ent.nominais[trib]!=null&&ent.nominais[trib]!==''?ent.nominais[trib]:null;
  if(nom!==null){aliq=percParaFracao(nom);div=true;fonte='Alíquota informada';}
  else   if(tipo==='Padrão'||tipo==='Uniforme nacional (referência)'){
    var ar=aliquotaReferencia(periodos,trib,d);
    if(!ar)return {erro:'Não há alíquota de referência para a data informada.'};
    if(ar.aviso)return {erro:ar.aviso};
    aliq=percParaFracao(ar.v);div=true;fonte=ar.disp;
  }else if(tipo==='Uniforme setorial'||tipo==='Fixa'){
    var a=acha((calc.adValorem[cls.c]||{})[trib],d);
    if(!a)return {erro:'A base da Receita não traz a alíquota deste código para a data informada.'};
    aliq=percParaFracao(a[0]);div=true;fonte='Alíquota própria do código na base da Calculadora de Tributos';
  }else if(tipo==='Sem alíquota'){
    aliq=new F(0n);
  }else return {erro:'Tipo de alíquota não suportado: '+tipo};
  var V={aliquota:aliq,percentualReducao:red,pRedutorCompraGov:fr(ent.pRedutorCompraGov||0),
    baseCalculoInformada:fr(ent.base),quantidade:fr(ent.quantidade||0),
    impostoSeletivoInformado:new F(0n),impostoSeletivoCalculado:new F(0n)};
  var rAliq=(nom!==null&&!/\baliquota\b/.test(tr.eAliq))?aliq:(tr.eAliq?avaliar(tr.eAliq,V):null);
  if(div&&rAliq)rAliq=publicar(rAliq);
  V.aliquota=rAliq;
  var rEf=null;
  if(tr.eEfet){rEf=avaliar(tr.eEfet,V);if(div)rEf=publicar(rEf);}
  V.aliquotaEfetiva=rEf;
  var rBase=avaliar(tr.eBase,V).round(2);if(rBase.cmp(0)<0)rBase=new F(0n);
  V.baseCalculo=rBase;
  var exato=avaliar(tr.eTrib,V),rTrib=exato.round(2);
  V.tributoCalculado=rTrib;
  var rDev=tr.eDev?avaliar(tr.eDev,V).round(2):null;
  var pDif=null,vDif=null;
  if(tr.ePDif&&tr.eVDif){
    pDif=publicar(avaliar(tr.ePDif,V));
    var V6=Object.assign({},V,{percentualDiferimento:pDif,tributoCalculado:exato});
    vDif=avaliar(tr.eVDif,V6).round(2);
    rDev=rTrib.sub(vDif);if(rDev.cmp(0)<0)rDev=new F(0n);
  }
  return {tratamento:tr.desc,tipo:tipo,fonte:fonte,
    aliquota:rAliq,reducao:red,aliquotaEfetiva:rEf,base:rBase,calculado:rTrib,devido:rDev,pDif:pDif,vDif:vDif,
    expr:{aliquotaEfetiva:tr.eEfet,base:tr.eBase,tributo:tr.eTrib,devido:tr.eDev}};
}
function calcular(cls,calc,periodos,ent){
  var out={},tot=new F(0n);
  ['CBS','IBSUF','IBSMun'].forEach(function(t){
    var r;try{r=calcularTributo(t,cls,calc,periodos,ent);}catch(e){r={erro:'Erro no cálculo: '+e.message};}
    out[t]=r;if(!r.erro&&r.devido)tot=tot.add(r.devido);
  });
  out.total=tot;
  return out;
}
var api={F:F,fr:fr,avaliar:avaliar,calcular:calcular,calcularTributo:calcularTributo};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else raiz.MotorRTC=api;
})(typeof window!=='undefined'?window:this);
