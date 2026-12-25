const fs=require('fs');
const path=require('path');
const site=path.resolve(__dirname,'../..');
const M=require(site+'/calculadora-ibs-cbs/motor.js');
const base=site+'/classificacao-tributaria/dados/';
const cls=Object.fromEntries(JSON.parse(fs.readFileSync(base+'classificacoes.json')).itens.map(x=>[x.c,x]));
const calc=JSON.parse(fs.readFileSync(base+'calculo.json')),al=JSON.parse(fs.readFileSync(base+'aliquotas.json'));
const js=fs.readFileSync(site+'/calculadora-ibs-cbs/calculadora.js','utf8');
function extrai(nome){const ini=js.indexOf('var '+nome+'=['),fim=js.indexOf('\n];',ini);return eval(js.slice(ini+5+nome.length,fim+2));}
const R=extrai('RESPOSTAS'),E=extrai('EXPLICACOES');
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48);
const moeda=v=>'R$ '+v.toFixed(2).replace('.',',');
let out=['# Categoria: calculadora, produtos e serviços em linguagem comum. Gerado a partir das respostas curadas da Calculadora de IBS e CBS.',''];
const vistos=new Set();R.filter(r=>{const k=r[1]+r[4];if(vistos.has(k))return false;vistos.add(k);return true;}).forEach((r,i)=>{
 const c=cls[r[4]],o=M.calcular(c,calc,al.periodos,{data:'2027-03-01',base:'1000',quantidade:'0'}),o26=M.calcular(c,calc,al.periodos,{data:'2026-12-21',base:'1000',quantidade:'0'});
 const nome=r[1],nomeMin=nome.charAt(0).toLowerCase()+nome.slice(1);
 const termos=[...new Set(r[0].source.split('|').map(t=>t.replace(/\\b/g,'').replace(/[()]/g,'').trim()).filter(t=>/^[a-z0-9 ]+$/.test(t)&&t.length>2))];
 const aliases={'Educação pelo Prouni':['prouni','faculdade pelo prouni','bolsa prouni'],'Transportador autônomo não contribuinte':['frete de autonomo','caminhoneiro autonomo','transportador autonomo'],'Doação ou amostra grátis sem contraprestação':['amostra gratis','amostra gratuita'],'Condomínio edilício não optante':['taxa de condominio','condominio'],'Transferência entre estabelecimentos do mesmo contribuinte':['transferencia entre filiais','transferir estoque'],'Aposta e loteria':['aposta online','bet','loteria'],'Seguro':['seguro de carro','seguro de vida','seguro saude'],'Comida pronta':['marmita','quentinha','comida pronta'],'Aluguel de imóvel':['aluguel','aluguel de apartamento','aluguel de casa'],'Educação':['mensalidade escolar','escola','faculdade'],'Medicamento':['remedio'],'Produto agropecuário ou extrativista in natura':['mandioca','macaxeira','aipim'],'Higiene pessoal e limpeza':['sabonete','detergente','shampoo','sabao']}[nome]||[];
 const todosTermos=[...new Set([...aliases,...termos])];
 const variacoesTermos=todosTermos.slice(0,2).map(t=>'Quanto pago de imposto novo em '+t+' em 2027?');aliases.slice(0,1).forEach(alias=>variacoesTermos.push(alias+' imposto novo?'));if(nome==='Aluguel de imóvel')variacoesTermos.push('Aluguel imposto novo 2027?');
 out.push(
'id: calc-'+String(i+1).padStart(3,'0')+'-'+slug(nome),
'pergunta: Quanto vou pagar de imposto novo em '+nomeMin+' em 2027?',
'variacoes: Quanto vou pagar de imposto novo na venda de '+nomeMin+' em 2027? | Vendi '+nomeMin+', quanto pago de imposto novo em 2027? | Quanto pago de IBS e CBS em '+nomeMin+'? | '+nome+' paga quanto de imposto novo?'+(variacoesTermos.length?' | '+variacoesTermos.join(' | '):''),
'palavras-chave: '+norm(nome)+'; '+todosTermos.join('; ')+'; imposto novo; venda; pagar; ibs; cbs; 2027; calculadora; '+r[4],
'siglas: IBS; CBS',
'categoria: calculadora-e-produtos',
'tema: '+nome,
'resposta-curta: Para uma operação de R$ 1.000,00 em março de 2027, CBS e IBS somam '+moeda(o.total)+' neste enquadramento. '+(r[5]||''),
'resposta-completa: No ano-teste de 2026, para os mesmos R$ 1.000,00, CBS e IBS somam '+moeda(o26.total)+' neste enquadramento. O valor muda conforme o preço, a data, quem vende, quem compra e o destino: exportação tem imunidade, venda para o poder público pode ter regra própria e produtor rural não contribuinte pode não pagar. Na calculadora, a pessoa pode trocar valor e data sem saber NCM, NBS ou cClassTrib. As tabelas e regras vêm da base V0074 da Calculadora de Tributos da Receita Federal.',
'base-legal: '+(c.ref||'LC 214/2025'),
'pagina: /calculadora-ibs-cbs',
'ancora: conteudo',
'estado: confirmado',
'verificado-em: 2026-12-21',
'revisar-em: 2027-03-01',
'---');
});
const bases={'Ano-teste de 2026':'EC 132/2023, ADCT, transição; LC 214/2025','Janeiro e fevereiro de 2027':'EC 132/2023, ADCT, transição; LC 214/2025','Março de 2027':'EC 132/2023, ADCT, transição; LC 214/2025','Ano de 2028':'EC 132/2023, ADCT, transição; LC 214/2025','Ano de 2029':'EC 132/2023, ADCT, transição; LC 214/2025','Ano de 2030':'EC 132/2023, ADCT, transição; LC 214/2025','Ano de 2031':'EC 132/2023, ADCT, transição; LC 214/2025','Ano de 2032':'EC 132/2023, ADCT, transição; LC 214/2025','Ano de 2033':'EC 132/2023, ADCT, transição; LC 214/2025','Quando PIS e Cofins acabam':'EC 132/2023, ADCT, transição; LC 214/2025','Quando ICMS e ISS acabam':'EC 132/2023, ADCT, transição; LC 214/2025','Contrato durante a transição':'EC 132/2023, ADCT, transição; LC 214/2025','Estoque na transição':'EC 132/2023, ADCT, transição; LC 214/2025','Saldo credor de ICMS':'EC 132/2023, ADCT, transição; LC 214/2025','Tributos que acabam':'EC 132/2023 e LC 214/2025, tributos que acabam','ICMS na reforma':'EC 132/2023 e LC 214/2025, icms na reforma','ISS na reforma':'EC 132/2023 e LC 214/2025, iss na reforma','PIS e Cofins na reforma':'EC 132/2023 e LC 214/2025, pis e cofins na reforma','IPI na reforma':'EC 132/2023 e LC 214/2025, ipi na reforma','IPTU continua':'EC 132/2023 e LC 214/2025, iptu continua','IPVA continua':'EC 132/2023 e LC 214/2025, ipva continua','ITBI continua':'EC 132/2023 e LC 214/2025, itbi continua','Herança e ITCMD':'EC 132/2023 e LC 214/2025, herança e itcmd','Imposto de renda continua':'EC 132/2023 e LC 214/2025, imposto de renda continua','INSS e folha continuam':'EC 132/2023 e LC 214/2025, inss e folha continuam','FGTS continua':'EC 132/2023 e LC 214/2025, fgts continua','IOF continua':'EC 132/2023 e LC 214/2025, iof continua','Taxas e iluminação pública':'EC 132/2023 e LC 214/2025, taxas e iluminação pública','Simples Nacional continua':'EC 132/2023 e LC 214/2025, simples nacional continua','Zona Franca continua':'EC 132/2023 e LC 214/2025, zona franca continua','Benefícios fiscais na transição':'EC 132/2023 e LC 214/2025, benefícios fiscais na transição','Previdência fora desta reforma':'EC 132/2023 e LC 214/2025, previdência fora desta reforma','Venda para outro estado':'LC 214/2025 e EC 132/2023, venda para outro estado','Venda para outra cidade':'LC 214/2025 e EC 132/2023, venda para outra cidade','Importação de produto':'LC 214/2025 e EC 132/2023, importação de produto','Lucro presumido e lucro real':'LC 214/2025 e EC 132/2023, lucro presumido e lucro real','Regime específico':'LC 214/2025 e EC 132/2023, regime específico','Quem tem direito ao cashback':'LC 214/2025 e EC 132/2023, quem tem direito ao cashback','Quem fixa a alíquota':'LC 214/2025 e EC 132/2023, quem fixa a alíquota','Para quem vai o IBS':'LC 214/2025 e EC 132/2023, para quem vai o ibs','Para quem vai a CBS':'LC 214/2025 e EC 132/2023, para quem vai a cbs','Produtos do Imposto Seletivo':'LC 214/2025 e EC 132/2023, produtos do imposto seletivo','Quem emite nota fiscal':'LC 214/2025 e EC 132/2023, quem emite nota fiscal','Crédito nas compras da empresa':'LC 214/2025 e EC 132/2023, crédito nas compras da empresa','Produtor rural':'LC 214/2025 e EC 132/2023, produtor rural','MEI no imposto novo':'LC 214/2025 e EC 132/2023, mei no imposto novo','Crédito ao comprar do Simples':'LC 214/2025 e EC 132/2023, crédito ao comprar do simples','Efeito no preço':'LC 214/2025 e EC 132/2023, efeito no preço','Imposto por fora':'LC 214/2025 e EC 132/2023, imposto por fora','Uniformidade do IBS':'LC 214/2025 e EC 132/2023, uniformidade do IBS','Guerra fiscal':'EC 132/2023, princípio do destino e alíquota uniforme do IBS','Fundo de Compensação':'EC 132/2023 e LC 214/2025, Fundo de Compensação de Benefícios Fiscais','Fundo de Desenvolvimento Regional':'EC 132/2023, Fundo Nacional de Desenvolvimento Regional','Reforma tributária':'EC 132/2023 e LC 214/2025','IVA dual':'EC 132/2023, CBS e IBS','Alíquota de referência':'LC 214/2025, alíquotas de referência do IBS e da CBS','Período de transição':'EC 132/2023, ADCT, transição do IBS e da CBS','Regime permanente':'EC 132/2023, regime permanente a partir de 2033','Crédito acumulado':'LC 214/2025, creditamento e ressarcimento do IBS e da CBS','Ressarcimento':'LC 214/2025, ressarcimento de créditos do IBS e da CBS','Apuração assistida':'LC 214/2025, apuração do IBS e da CBS','Obrigação acessória':'LC 214/2025, obrigações acessórias do IBS e da CBS','Documento fiscal eletrônico':'LC 214/2025, documentos fiscais eletrônicos','Local da operação':'LC 214/2025, local da operação do IBS','Exportação de serviço':'LC 214/2025, imunidade das exportações','Importação de serviço':'LC 214/2025, importação de bens e serviços','Diferimento':'LC 214/2025, diferimento do IBS e da CBS','Crédito presumido':'LC 214/2025, crédito presumido do IBS e da CBS','Tributação monofásica':'LC 214/2025, tributação monofásica','Regime regular':'LC 214/2025, regime regular do IBS e da CBS','Não cumulatividade':'EC 132/2023 e LC 214/2025, não cumulatividade','Princípio do destino':'EC 132/2023, princípio do destino do IBS','CST':'LC 214/2025, código de situação tributária','cClassTrib':'LC 214/2025, código de classificação tributária','NCM':'Nomenclatura Comum do Mercosul','NBS':'Nomenclatura Brasileira de Serviços','Pessoa física':'LC 214/2025, contribuinte do IBS e da CBS','Autônomo':'LC 214/2025, contribuinte e profissões intelectuais','Contribuinte':'LC 214/2025, contribuinte do IBS e da CBS','Base de cálculo':'LC 214/2025, base de cálculo do IBS e da CBS','Fato gerador':'LC 214/2025, fato gerador do IBS e da CBS','Comitê Gestor do IBS':'EC 132/2023 e LC 227/2025, Comitê Gestor do IBS','Cesta básica':'LC 214/2025, art. 125','Simples Nacional e MEI':'LC 214/2025, regime do Simples Nacional','Combustível':'LC 214/2025, art. 172','Energia elétrica':'LC 214/2025, art. 28','Serviço financeiro':'LC 214/2025, regime específico dos serviços financeiros','Crédito do imposto':'LC 214/2025, regras de creditamento do IBS e da CBS','Imposto Seletivo':'EC 132/2023 e LC 214/2025, Imposto Seletivo'};
// Temas com resposta mantida a mao (10-perguntas-do-dia-a-dia.txt e ibs-004): nao gerar outra.
const MANUAIS=new Set(['Cesta básica','Simples Nacional e MEI','Crédito do imposto','Reforma tributária','IVA dual','Autônomo','Quem tem direito ao cashback','Efeito no preço','MEI no imposto novo','Tributos que acabam','IPI na reforma','Crédito nas compras da empresa','Simples Nacional continua','Quando PIS e Cofins acabam','Quando ICMS e ISS acabam','Janeiro e fevereiro de 2027']);
E.filter(e=>bases[e[1]]).forEach((e,i)=>{
 if(MANUAIS.has(e[1]))return;
 out.push(
'id: calc-exp-'+String(i+1).padStart(2,'0')+'-'+slug(e[1]),
'pergunta: '+(/continua|^Quem |^Para quem |fora desta/.test(e[1])?e[1]:'O que é '+e[1].split(' ').map(w=>/^[A-Z]{2,}$|^cClassTrib$/.test(w)?w:w.toLowerCase()).join(' ')).replace(/ na reforma$/,'')+' na reforma tributária?',
'variacoes: Como funciona '+e[1].toLowerCase()+'? | '+e[1]+' paga imposto novo? | Explique '+e[1].toLowerCase()+' de forma simples | Quanto pago de imposto novo em '+e[1].toLowerCase()+' em 2027? | '+e[1]+' imposto novo 2027? | '+[...new Set(e[0].source.split('|').map(t=>t.replace(/\\b/g,'').replace(/[()]/g,'').trim()).filter(t=>/^[a-z0-9 ]+$/.test(t)&&!/^(comeco|inicio) de 2027$/.test(t)))].slice(0,2).map(t=>'Quanto pago de imposto novo em '+t+' em 2027?').join(' | '),
'palavras-chave: '+norm(e[1])+'; '+[...new Set(e[0].source.split('|').map(t=>t.replace(/\\b/g,'').replace(/[()]/g,'').trim()).filter(t=>/^[a-z0-9 ]+$/.test(t)&&!/^(comeco|inicio) de 2027$/.test(t)))].join('; ')+'; reforma tributária; ibs; cbs; explicação',
'siglas: IBS; CBS',
'categoria: calculadora-e-produtos',
'tema: '+e[1],
'resposta-curta: '+e[2],
'base-legal: '+bases[e[1]],
'pagina: /calculadora-ibs-cbs',
'ancora: conteudo',
'estado: confirmado',
'verificado-em: 2026-12-21',
'revisar-em: 2027-03-01',
'---');
});
const usadas=new Set();const linhas=out.map(l=>{if(!l.startsWith('variacoes: '))return l;const vars=l.slice(11).split(' | ').filter(v=>{const k=norm(v);if(usadas.has(k))return false;usadas.add(k);return true;});return 'variacoes: '+vars.join(' | ');});
fs.writeFileSync(site+'/busca-respostas/fonte/09-calculadora-e-produtos.txt',linhas.join('\n')+'\n');
console.log('itens gerados',vistos.size+Object.keys(bases).length);
