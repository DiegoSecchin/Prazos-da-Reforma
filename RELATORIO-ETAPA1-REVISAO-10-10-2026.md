# Etapa 1: redirecionamento, RLM, três pontos editoriais e triagem dos guias (10 de outubro de 2026)

Pacote `prazosdareforma-10out2026-v1.zip`, gerado a partir de `prazosdareforma-08out2026-v2.zip` (SHA-256 `87c16e24076c3c150f00e1bdecf43cbc70760f6d8197abf0721dc353f48dab34`, com `assets/retomar-estudo-materiais.js`). O ZIP não veio anexado à mensagem; a base foi a cópia entregue na rodada de 08/10. Nenhuma publicação foi feita.

## Itens diretos

**_redirects.** Antes: `/questoes-de-concurso/reforma-tributaria.html /questoes/ 301!`. Depois: `/questoes-de-concurso/reforma-tributaria.html /questoes/ 302!`. Nada mais mudou no arquivo.

**RLM.** Ao carregar, o script já escolhia o conceito pelo endereço (`readHash()`), mas só gravava `last` em navegação ou resposta. Foi acrescentado, logo após essa escolha, um trecho que grava apenas `last` quando o endereço válido difere do registro. A gravação relê a chave e mantém `completed` e `answers` como estavam, porque o script preenche respostas iniciais em memória e salvá-las criaria respostas. A estrutura `{version, completed, answers, last}` foi mantida.

| Caso | Conceito aberto | Chave depois do carregamento |
|---|---|---|
| `#conceito-7` com progresso (last 2, concluídos 1 e 2) | 7 | last 6; concluídos e respostas iguais (antes: last 2) |
| `#conceito-4` sem progresso | 4 | criada com last 3, sem concluídos e sem respostas (antes: nenhuma chave) |
| `#conceito-3`, igual ao registro | 3 | sem gravação |
| `#conceito-99`, `#conceito-0`, `#outra` e endereço ausente | 3 (registro) | sem gravação, igual à base |
| Armazenamento bloqueado | 5 | sem erro de JavaScript |

## Pontos editoriais

**Lacunas Normativas, nota "Atos de exercício: documentos e Simples Nacional".** Fonte aberta: íntegra do Ato Conjunto RFB/CGIBS nº 4/2026 no portal do CGIBS. O preâmbulo registra que o ato é editado "tendo em vista o disposto no art. 112 do Decreto nº 12.955, de 29 de abril de 2026 e no art. 112 da Resolução CGIBS nº 6, de 30 de abril de 2026". A cadeia passou a ser: EC 132/2023 → LC 214/2025, com as alterações da LC 227/2026 → Decreto nº 12.955/2026 (regulamento da CBS), art. 112, e Resolução CGIBS nº 6/2026 (regulamento do IBS), art. 112 → Ato Conjunto RFB/CGIBS nº 4/2026. O restante da nota ficou igual.

**DeRE no guia 18.** Fonte aberta: página do CGIBS de 26/08/2026, "CGIBS e RFB esclarecem os prazos de cumprimento das obrigações relativas à DeRE". A nota da página, com base no Manual de Orientação da DeRE (Cap. III, item 2.1.2), diz que a data-limite dos eventos periódicos mensais é o dia 15 do mês subsequente e não é prorrogada quando cai em sábado, domingo ou feriado. A fonte confirmou. Frase acrescentada no passo do guia 18 que trata do prazo: "O prazo do dia 15 não é prorrogado quando cai em sábado, domingo ou feriado (esclarecimento CGIBS/RFB de 26/08/2026); 15/11/2026 é domingo e feriado nacional."

**Guia 4, data do Simples.** Fonte aberta: Ato Conjunto nº 4/2026. O art. 1º fixa a obrigatoriedade "em relação aos fatos geradores que vierem a ocorrer a partir das seguintes datas", e o § 1º diz que, para optantes do Simples Nacional, ela "iniciar-se-á em 1º de janeiro de 2027". O ato trata de data de início da obrigatoriedade por fato gerador; não menciona dia útil nem ambiente técnico. A capa atribui 04/01/2027 à NT 2025.002 v.1.50, que trata da regra de validação em produção, e essa NT não foi aberta nesta rodada (fontes secundárias indicam que a v.1.51 retirou a data fixa de produção). Sem contradição clara, o texto foi mantido e o guia recebeu o bloco de revisão com situação "Em monitoramento", sem data, com o Ato nº 4 como fonte considerada e a NT marcada como não conferida.

| Guia 4 | Redação |
|---|---|
| Site (capa e tabelas) | Simples/MEI 04/01/2027, com base na NT 2025.002 v.1.50 |
| Ato Conjunto nº 4/2026, art. 1º, § 1º | Optantes do Simples: obrigatoriedade a partir de 1º de janeiro de 2027, pelos fatos geradores |

**Datas de revisão.** Nenhum bloco recebeu a data de hoje. No guia 18 e em Lacunas, outras fontes citadas não foram reabertas, e os blocos continuam com 3 de outubro de 2026. O guia 4 ficou sem data.

## Triagem (sem edição)

Todos os guias do array `GUIAS` moram nos mesmos 23 shells; um lote que edite vários deles muda os mesmos 23 arquivos. As páginas próprias mudam 1 arquivo cada.

| Ordem | Item | Onde mora | Arquivos | Fontes primárias a abrir | Risco |
|---|---|---|---|---|---|
| 1 | Guia 2, Simples Nacional | `GUIAS`, entrada do guia 2 | 23 | Resolução CGSN nº 194/2026 e nº 190/2026 (íntegras), LC 123/2006 e LC 214/2025 nos dispositivos citados, comunicado da RFB de 29/09/2026 | Alto: prazos de outubro de 2026 e íntegra da CGSN 194 nunca aberta |
| 2 | Guia 4, NF-e | `GUIAS`, entrada do guia 4 | 23 | NT 2025.002-RTC v.1.50 e v.1.51, Ato Técnico Conjunto RFB/CGIBS nº 1/2026, Ato Conjunto nº 5/2026, Ajuste SINIEF nº 49/2025, LC 214/2025, art. 348 | Alto: possível mudança da data de produção |
| 3 | Guia 6, NFS-e/DPS | `GUIAS`, entrada do guia 6 | 23 | NT SE/CGNFS-e nº 009/2026, orientação SE/CGNFS-e de 07/08/2026, Ato Conjunto nº 4, art. 1º, III, lista da LC 116/2003 | Alto: etapas de 01/12/2026 próximas e NT 009 ausente do guia |
| 4 | Split Payment | página própria `guias-praticos/split-payment-atualizacao/` | 1 | manual de integração da plataforma pública do CGIBS e versões posteriores, atos conjuntos da RFB, dispositivos da LC 214/2025, NT citada na página | Alto: documentação técnica em evolução |
| 5 | Guia 7, Imposto Seletivo | `GUIAS`, entrada do guia 7 | 23 | LC 214/2025 na parte do IS e eventual lei de alíquotas | Médio: atos do IS não são fato consumado |
| 6 | LC 236/2026 | página própria `guias-praticos/lc-236-ctn/` | 1 | LC 236/2026 e CTN compilado no Planalto, situação do veto no Congresso | Médio: deliberação do veto pode alterar o texto |
| 7 | Guia 17, TEA | `GUIAS`, entrada do guia 17 | 23 | LC 214/2025 e LC 227/2026 nos dispositivos citados, andamento das quatro ações do STF citadas | Médio: depende do andamento processual |
| 8 | Guias 15 e 16, Compras Governamentais | `GUIAS`, entradas dos guias 15 e 16 | 23 | LC 214/2025, Decreto nº 12.955/2026 e Resolução CGIBS nº 6/2026 nos capítulos de compras governamentais | Baixo: base legal estável; alíquotas de 2027 não são fato consumado |

Primeiro lote sugerido para a Etapa 2: guias 2, 4 e 6, Split Payment e guia 7.

**Selos "Conferido em 03/10/2026".** Estão em 24 arquivos (os 23 shells e a 24ª cópia). Em cada shell aparecem nas três notas consolidadas (Documentos Fiscais, Lacunas Normativas e Inovações Normativas), com o rótulo "Conferido em 03/10/2026 · [CONFIRMADO]", e no subtítulo do guia 18; os guias 2 e 6 trazem "conferido em 03/10/2026" no subtítulo. Eles repetem a data do bloco de revisão e, em Lacunas, o "[CONFIRMADO]" convive com "Em monitoramento". Proposta: manter a data apenas no bloco de revisão; nas notas consolidadas, trocar o rótulo por "Nota consolidada", sem data e sem "[CONFIRMADO]"; nos subtítulos dos guias, retirar a data quando cada guia receber o próprio bloco. Aplicar na Etapa 2, nos 23 shells, sem tocar na 24ª cópia.

## Arquivos

Alterados (25): os 23 shells (três inserções cada: cadeia de Lacunas, frase do guia 18 e bloco do guia 4), `_redirects` e `material-para-concursos-publicos/raciocinio-logico/index.html`. Novo (1): este relatório. Os demais 565 arquivos são idênticos ao pacote de entrada por SHA-256. A 24ª cópia não foi alterada.

## Validação

Ambiente: Chromium (Playwright), servidor local que imita o Netlify, rede externa bloqueada.

| Verificação | Resultado |
|---|---|
| Reversibilidade | Retirar as inserções reproduz cada um dos 25 arquivos byte a byte |
| Partição dos corpos | Mantida em 23 corpos iguais |
| Itens protegidos | Blocos `.rev-normativa` estáticos, `revisaoHtml()`, estilos inline, acesso de retomada e ocorrências de "Prazo para Aprovação" idênticos à base; CSS, Cronos e lista de materiais sem alteração |
| Código | `node --check` sem falha nos scripts inline dos arquivos alterados |
| Links internos | 57 destinos, nenhum quebrado |
| JavaScript | Nenhum erro nas páginas testadas |
| axe-core | Nenhuma violação nova; em Lacunas, `heading-order` (1 nó) já existia na base |
| Larguras de 320, 390, 768 e 1365 px | Sem rolagem horizontal no guia 4, no guia 18, em Lacunas e no RLM |
| Impressão | Guia 18, Lacunas e RLM com as mesmas páginas da base; capa do guia 4 passou de 2 para 3 páginas por causa do bloco de revisão |

Sem teste: o Netlify real (a regra `302!` só pode ser conferida após a publicação), outros navegadores e leitores de tela reais.

## Observações

- O esclarecimento de 26/08/2026 lista cinco eventos periódicos, sem o D-1198; o Ato nº 4 lista seis. O site segue o ato.
- O guia 18 cita o Ato Técnico Conjunto nº 8/2026; a forma da citação deve ser conferida na revisão do guia, porque esse ato não é fato consumado.

A Etapa 2 aguarda aprovação da triagem.
