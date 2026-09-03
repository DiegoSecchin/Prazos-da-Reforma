# LEIA-ME — Revisão do Guia Prático TEA (Guia 17)

Rodada de compliance editorial e conformidade visual. Entrega parcial: as correções de
compliance e a camada visual estão aplicadas; a reescrita fina dos textos curtos aguarda
aprovação e não foi tocada nesta entrega.

---

## O que este pacote contém

Vinte e dois arquivos foram alterados: os vinte e um HTML que carregam o corpo propagado
com o array `GUIAS`, e o `cronos/busca_index.json`. O inventário total permanece em 192
arquivos — nenhum arquivo foi criado, removido ou renomeado.

O Guia TEA não é rota autônoma. Ele vive como item de índice 16 do array `var GUIAS`,
dentro do corpo propagado, e por isso qualquer alteração precisa atingir os vinte e um
arquivos de forma idêntica. Antes do patch, o bloco `GUIAS` tinha MD5 `211bffb95305` nos
vinte e um. Toda substituição foi feita com pré-condição de unicidade de âncora
(`count(old) == 1` e `count(new) == 0` em cada arquivo), com abortagem em caso de
violação. Os quatro grupos de corpo do site (17 / 2 / 1 / 1) foram recalculados após o
patch e permanecem com a mesma cardinalidade.

---

## Compliance editorial

A varredura inicial encontrou trinta e cinco ocorrências de linguagem vedada no guia,
distribuídas em cinco categorias: vantagem financeira pessoal, "benefício" no sentido de
vantagem a obter, verbo de ação dirigido ao leitor, tom promocional ou tutelar, e segunda
pessoa. Havia ainda três ocorrências fora do corpo, na entrada do guia no índice de busca.
A varredura final retorna zero em ambos.

A regra de reformulação foi uniforme: o guia relata o que a norma estabelece. Onde o texto
dizia "podem pagar menos imposto ao comprar um carro", passou a dizer "a legislação prevê
tratamento tributário específico na aquisição de veículo, condicionado a requisitos
definidos em lei". Onde dizia "para ter o benefício, é preciso um laudo", passou a dizer
"a norma condiciona a isenção à apresentação de laudo". Onde dizia "Guarde esse documento
com cuidado", passou a dizer "o laudo integra a instrução obrigatória do pedido".

Três decisões merecem registro porque não são substituições mecânicas.

A primeira: o termo "beneficiário" foi mantido no passo 9. É o sujeito nomeado pela norma,
não uma vantagem, e substituí-lo introduziria imprecisão jurídica. A instrução pedia a
eliminação de "benefícios" no sentido de vantagem pessoal, e essa ocorrência não é desse
tipo.

A segunda: o texto original dizia que "a nota fiscal não pode ser dividida para tentar
enquadrar a operação no limite". A formulação insinuava que o leitor poderia tentar
contornar o limite, o que é pior do que o problema de vantagem — é sugestão de conduta.
Passou a "o Convênio veda o fracionamento da nota fiscal para enquadramento no limite".

A terceira: o passo 9 terminava com "então vale conferir o passo a passo atualizado antes
de iniciar". A frase foi cortada, não reformulada. Não havia fato normativo a preservar
ali, apenas orientação de conduta.

---

## Parte 2 — decisões judiciais

O enquadramento neutro do Contencioso Tributário não estava presente. Os três cards de
processo traziam blocos rotulados "Possíveis reflexos" que especulavam sobre desfechos, e
o card de transição prometia mostrar "quais reflexos práticos ele pode trazer para as
famílias". O Contencioso registra o oposto: o card apenas registra a controvérsia
identificada, sem indicar resultado.

A estrutura de rótulos foi realinhada. "Do que trata" passou a "Objeto". "Possíveis
reflexos" passou a "Alcance normativo em discussão" nos processos pendentes e a "Conteúdo
do decidido" nos julgados. "Etapa atual" passou a "Etapa processual". O rótulo da pill de
referência legal passou de "Fundamento legal" a "Base normativa", nomenclatura usada no
Contencioso e no CGIBS.

O disclaimer institucional foi inserido no card de transição, ao final: o recorte é
descritivo, cada card indica o objeto da ação, o alcance normativo em discussão e a etapa
processual, sem antecipar resultado de julgamento e sem formular orientação sobre casos
concretos.

Duas passagens específicas foram reescritas por conterem orientação de conduta processual.
Na ADI 7265, "as famílias podem buscar a cobertura dessas terapias" virou relato do
decidido. Na ADI 5357, "a família não deve pagar cobrança extra" virou "o STF reconheceu a
constitucionalidade da obrigação e afastou o repasse do custo correspondente às famílias".

Na ADI 5357 também foi removida a afirmação de que "o julgamento é definitivo e a decisão
foi consolidada em 2016". Claude não confirmou o trânsito em julgado contra fonte primária
e não sustenta a afirmação. O card passou a registrar apenas "julgamento de mérito
concluído em 2016".

---

## Conformidade visual

O guia operava com identidade própria, divergente dos guias 1 a 16 em nove pontos: raio de
card em 24px contra 6px, rotação pastel de quatro tons do espectro contra a paleta GOV.UK,
disco colorido de 46px no lugar do numeral, caixa de referência legal em raio 16px sem o
marcador de parágrafo, título em 24px contra 22px, corpo em 15,5px contra 14,5px, fundo de
slide em #f8fbff contra #fff, círculo decorativo ausente no restante do site, e capa
sintética em PNG contra fotografia editorial.

A correção foi feita em bloco isolado, `<style id="guia-tea-conformidade-visual">`, inserido
imediatamente antes do fechamento de `body`. São vinte e cinco regras em hexadecimal
explícito, sem nenhuma referência `var()` externa — o bloco `:root !important` da camada
legada `simulacao-site-azul-glossario-10escuro` anula custom properties vindas de camadas
de redesign, e a instrução foi respeitada.

A escolha do bloco isolado é deliberada. Remover esse único `<style>` restaura
integralmente a identidade anterior do guia, sem tocar em nenhuma outra regra do site. A
uniformização visual do Guia-Atípico é decisão editorial, não apenas técnica, e Claude
preferiu deixá-la reversível em uma operação.

Uma exceção foi mantida: as cores das peças de quebra-cabeça no símbolo da capa não foram
alteradas, apenas o raio das peças foi normalizado. Substituir a paleta do símbolo do
espectro autista é decisão de sensibilidade, não de conformidade visual, e não cabia a
Claude tomá-la.

---

## Imagens

A especificação recebida descrevia um tratamento de fotografia editorial com filtro sépia
leve e vinheta, estabelecido no redesign geral. Esse tratamento não existe no código. A
varredura completa do repositório retorna zero ocorrências de `sepia` e zero de
`vignette` ou `vinheta`. Não há hero fotográfico no site. O único filtro fotográfico
estabelecido é `saturate(.82) contrast(.96) brightness(1.03)`, aplicado em
`.portal-card-media img`. As capas dos guias 1 a 16, em `.gd-cover-photo`, não recebem
filtro algum.

O tratamento pictórico que se observa nessas capas é real, mas está pré-renderizado nos
arquivos `.webp`, não em camada CSS. Claude mediu as dezesseis capas para extrair a
especificação numérica do padrão vigente: saturação média de 20,7 por cento, luminância
média de 51,9 por cento, contraste médio de 25,0 por cento, temperatura média de mais 5,1
na diferença entre canais vermelho e azul.

A proposta para a capa do Guia 17 é um arquivo `.webp` de 1440 por 810 em
`/assets/guias-praticos/capas/guia-17-tea.webp`, com tratamento pré-renderizado dentro
dessas faixas, substituindo a composição sintética atual. O assunto sugerido é cena
editorial sóbria e não clínica, sem retrato identificável de criança.

O que foi aplicado nesta entrega: `buildTeaGuide` passou a honrar os campos `coverPhoto` e
`coverAlt`, com queda para a composição atual quando ausentes. O comportamento foi testado
nos dois sentidos. Basta adicionar o arquivo e preencher os campos para a capa entrar em
operação, sem nenhuma alteração adicional de código.

Quanto às demais imagens, os onze PNG do guia são clipart vetorial saturado, em registro
visual estranho ao restante do site. Recebeu tratamento uniforme reutilizando os valores
exatos já estabelecidos em `.portal-card-media img`, mais `drop-shadow` padronizado. É
paliativo declarado: a coerência plena exige redesenho dos ícones em linguagem
institucional.

---

## Validação executada

Parse lxml nos 35 arquivos HTML, aprovado. Balanceamento de `div` nos 21 arquivos do guia,
aprovado. `node --check` em 14 scripts inline mais validação de 1 bloco JSON-LD, aprovado.
Bloco de conformidade com 25 regras balanceadas e zero `var()` externas. `busca_index.json`
válido, com 685 itens declarados e 685 presentes. Grupos de corpo em 17 / 2 / 2 e
singulares, cardinalidade preservada. Invariante `jobTitle: "Auditor Fiscal"` mantida em
todos os nós Person. Array `GUIAS` reparseável, 17 guias, 14 passos no Guia 17.

Teste funcional por harness Node isolando `buildTeaGuide` e as funções auxiliares, com a
árvore resultante conferida em lxml: 15 slides, 14 cards, 1 card de transição, 10 pills
com rótulo "Base normativa", 3 com rótulo "Processo", 4 links processuais íntegros para o
portal do STF. Chromium indisponível por restrição de rede; a validação funcional foi feita
por harness mais parse, não por navegador.

Varredura de termos proibidos do site: nenhum. O scanner acusou "Serra" três vezes em
`/educacional/concursos/tce-ma/geografia/`, mas são acidentes geográficos — Serra do
Tiracambu, Serra da Menina — preexistentes e alheios ao termo vedado. Nenhuma ação tomada.

---

## Fora de escopo

O `sitemap.xml` declara `/guias-praticos/tea` e o índice de busca aponta para
`/guias-praticos/tea/`, mas não existe rota física nem entrada em `_redirects`. A URL
retorna 404. Não foi corrigido nesta rodada.

O Guia 5 apresenta o mesmo problema de compliance no título: "FCBF: como não perder o
benefício de ICMS que você já tem". A varredura pediria a mesma correção, mas o escopo
autorizado era o Guia 17.

---

## Pendências

A reescrita fina dos treze textos curtos foi entregue como lista comparativa e não foi
aplicada. Aguarda aprovação.

A substituição da capa depende do arquivo `.webp`. O código já a suporta.

Três pontos precisam de verificação contra fonte primária. Claude os reformulou sem alterar
a substância, mas não os confirmou: a vedação de fracionamento da nota fiscal no Convênio
ICMS 38/2012; os requerentes das ADIs 7779 e 7790, indicados no texto original como
Instituto Oceano Azul e ANAPCD; e a data de 25 de junho de 2026 das sustentações orais.

O passo 9 perdeu a frase sobre conferir o procedimento atualizado. Se houver regulamentação
da habilitação no regime da Reforma a citar, cabe um período adicional com a referência
normativa.

O redesenho dos ícones em linguagem institucional permanece em aberto, caso a coerência
visual plena seja o objetivo.
