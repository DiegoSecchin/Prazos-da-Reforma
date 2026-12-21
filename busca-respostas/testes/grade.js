// Varre os limiares nos dois conjuntos (calibração e validação) e imprime uma tabela em Markdown.
const fs=require('fs');
function run(opc){const out={};['./consultas.json','./validacao.json'].forEach(f=>{process.env.CONSULTAS=f;delete require.cache[require.resolve('./rodar.js')];const r=require('./rodar.js').rodar(opc);out[f]=r.res;});return out;}
// rodar.js lê CONSULTAS na carga do módulo; por isso recarregamos a cada conjunto.
let linhas=['| cobertura | cobertura da pergunta | margem | respostas erradas (de 163 consultas) | resposta certa nas cobertas (113) | sem resposta nas cobertas | falso positivo fora de cobertura (50) |','|---|---|---|---|---|---|---|'];
[[0.6,0.4,0.05],[0.7,0.5,0.08],[0.8,0.6,0.12],[0.8,0.6,0.2],[0.9,0.7,0.12],[0.95,0.8,0.2]].forEach(([c,cp,m])=>{
  const a=run({cobertura:c,coberturaPergunta:cp,margem:m});const x=a['./consultas.json'],y=a['./validacao.json'];
  const cob=x.cobertas+y.cobertas;const certa=Math.round(x.acerto_pos1*x.cobertas+y.acerto_pos1*y.cobertas);
  const sem=Math.round(x.sem_resposta_nas_cobertas*x.cobertas+y.sem_resposta_nas_cobertas*y.cobertas);
  const fp=(parseInt(x.falso_positivo_sem_cobertura)+parseInt(x.falso_positivo_fora_do_tema)+parseInt(y.falso_positivo_sem_cobertura)+parseInt(y.falso_positivo_fora_do_tema));
  linhas.push('| '+[c,cp,m,x.respostas_erradas_total+y.respostas_erradas_total,certa+' ('+(100*certa/cob).toFixed(1)+'%)',sem+' ('+(100*sem/cob).toFixed(1)+'%)',fp].join(' | ')+' |');
});
console.log(linhas.join('\n'));
