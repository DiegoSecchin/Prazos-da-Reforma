// Uso: node testes/rodar.js [cobertura] [pontuacaoMin] [margem]. Lê indice.json e consultas.json.
const M=require('../motor.js'),idx=require('../indice.json'),Q=require(process.env.CONSULTAS||'./consultas.json');
function rodar(opc,detalhe){
  const m=M.criar(idx,opc);let c={p1:0,t3:0,certa:0,errada:0,sem:0,exatas:0,certaIn:0,semIn:0,erradaIn:0};let sc={fp:0,n:0};let ft={fp:0,n:0};const falhas=[];
  Q.cobertas.forEach(([q,id])=>{const r=m.responder(q);const ex=r.motivo==='exata';if(ex)c.exatas++;
    if(r.item&&r.item.id===id){c.certa++;c.p1++;if(!ex)c.certaIn++;} else if(r.item){c.errada++;if(!ex)c.erradaIn++;falhas.push(['ERRADA',q,id,r.item.id]);} else {c.sem++;if(!ex)c.semIn++;falhas.push(['sem resposta',q,id,r.motivo+' '+JSON.stringify(r.candidatos[0])]);}
    if(r.candidatos.some(x=>x.id===id))c.t3++;});
  Q.sem_cobertura.forEach(q=>{const r=m.responder(q);sc.n++;if(r.item){sc.fp++;falhas.push(['FALSO POSITIVO sem cobertura',q,'',r.item.id]);}});
  Q.fora_do_tema.forEach(q=>{const r=m.responder(q);ft.n++;if(r.item){ft.fp++;falhas.push(['FALSO POSITIVO fora do tema',q,'',r.item.id]);}});
  const nC=Q.cobertas.length;
  const nIn=nC-c.exatas;const res={consultas:nC+sc.n+ft.n,cobertas:nC,identicas_a_uma_variacao:c.exatas,ineditas:nIn,acerto_pos1_ineditas:+(c.certaIn/nIn).toFixed(3),sem_resposta_ineditas:+(c.semIn/nIn).toFixed(3),erradas_ineditas:c.erradaIn,acerto_pos1:c.p1/nC,acerto_top3:c.t3/nC,errada_nas_cobertas:c.errada,sem_resposta_nas_cobertas:c.sem/nC,
   falso_positivo_sem_cobertura:sc.fp+'/'+sc.n,falso_positivo_fora_do_tema:ft.fp+'/'+ft.n,
   respostas_erradas_total:c.errada+sc.fp+ft.fp,taxa_resposta_errada_sobre_todas:(c.errada+sc.fp+ft.fp)/(nC+sc.n+ft.n),
   taxa_errada_sobre_respondidas:(c.errada+sc.fp+ft.fp)/Math.max(1,(c.certa+c.errada+sc.fp+ft.fp))};
  return {res,falhas};
}
if(require.main===module){
  const o={};['cobertura','pontuacaoMin','margem'].forEach((k,i)=>{if(process.argv[2+i])o[k]=parseFloat(process.argv[2+i]);});
  const {res,falhas}=rodar(o);console.log(JSON.stringify(res,null,1));falhas.forEach(f=>console.log(f.join(' | ')));
}
module.exports={rodar};
