/* Páginas "O que fazer": troca a data escrita por quantos dias faltam, pela mesma regra do Contador
   (o prazo vai até 23h59min59s do dia, no horário de Brasília). Sem JavaScript, fica a data. */
(function(){
  var DIA=86400000,hb=new Date(Date.now()-3*3600000);
  var hoje=Date.UTC(hb.getUTCFullYear(),hb.getUTCMonth(),hb.getUTCDate());
  [].forEach.call(document.querySelectorAll('[data-prazo-data]'),function(el){
    var p=el.getAttribute('data-prazo-data').split('-');
    var n=Math.round((Date.UTC(+p[0],p[1]-1,+p[2])-hoje)/DIA);
    el.textContent=n===0?'É hoje':n===1?'Falta 1 dia':n>1?'Faltam '+n.toLocaleString('pt-BR')+' dias':'Data já passou';
    if(n<0)el.className='oqf-passou';
  });
})();
