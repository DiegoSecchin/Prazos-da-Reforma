# Parte 1: retirada dos carimbos de verificação (10 de outubro de 2026)

Pacote `prazosdareforma-10out2026-v2.zip`, gerado a partir de `prazosdareforma-10out2026-v1.zip` (SHA-256 `953ffe361a1d46583c0865da327d782d5f56619374b62aa87f9f56dec5311176`) em cópia isolada. Nenhuma publicação foi feita. Regra aplicada: o site não exibe carimbo de verificação; a única exceção pública é o aviso de assunto ainda não plenamente regulamentado.

## Componente de aviso

`revisaoHtml()` passou a desenhar apenas o campo `aviso` (texto curto, sem data), com as classes já existentes de `.rev-normativa`, cujo CSS não mudou. Sem `aviso`, a função devolve texto vazio e nada ocupa espaço. Data, fontes e situação seguem no campo `revisao` como registro interno, sem exibição. Os blocos estáticos foram retirados do HTML.

| Bloco existente | Decisão | Motivo |
|---|---|---|
| Documentos Fiscais (estático) | Removido | "Em monitoramento" refletia conferência incompleta, estado do processo. O objeto tem base no Ato Conjunto RFB/CGIBS nº 4/2026, publicado |
| Lacunas Normativas (estático) | Removido | Registrava atos de exercício e uma íntegra não aberta (CGSN 194), estado do processo |
| Inovações Normativas (estático) | Removido | Mesmo motivo do bloco de Lacunas |
| Guia 4 (`revisao`) | Mantido como registro interno, sem exibição | O monitoramento se devia à NT 2025.002 não aberta, estado do processo. A obrigatoriedade consta do Ato nº 4, art. 1º, § 1º |
| Guia 18 (`revisao`) | Mantido como registro interno, sem exibição | Ver abaixo |

**Guia 18 e o Ato Técnico Conjunto nº 8/2026.** A expectativa era manter o guia 18 como aviso por causa desse ato. A íntegra no portal do CGIBS mostra o Ato Técnico Conjunto RFB/SUFIS/CGIBS/Diretoria-Executiva nº 8, de 29/09/2026, com vigência na data da publicação (DOU, edição extra de 01/10/2026, segundo portais de legislação). Ele aprova documentação técnica de NF-e, NFC-e, CT-e, NFCom, BP-e, NF3e, NFAg e NFGas, inclusive a NT 2025.002 versão 1.52, e não trata de NFS-e nem de DeRE, objeto do guia 18. Sem norma pendente identificada no objeto do guia, nenhum aviso foi exibido. O texto interno do guia 18 que trata o ato como não localizado ficou desatualizado e vai para a fila.

## Retiradas de tela (23 shells e páginas próprias)

- Rótulo "Conferido em 03/10/2026 · [CONFIRMADO]" das três notas consolidadas.
- Subtítulos de capa: guia 2 passou a "Resolução CGSN nº 194/2026"; guia 6, a "Cronograma do Ato Conjunto RFB/CGIBS nº 4/2026"; guia 18, cuja linha de data era carimbo, a "Calendário do Ato Conjunto RFB/CGIBS nº 4/2026".
- Contencioso: dois selos "[SEM CONFIRMAÇÃO]".
- Repasses: "[SEM CONFIRMAÇÃO]" na legenda, "[INFERIDO]" no gráfico do FNDR e os selos CONFIRMADO, SEM CONFIRMAÇÃO e INFERIDO dos cards; ficam visíveis só os selos PENDENTE, que descrevem norma não editada.
- Reforma News: selos FATO VERIFICADO e FONTE ÚNICA dos cards (51 na base); o campo `selo` segue nos dados.
- Imóveis: "Conteúdo revisado em 22/09/2026".
- Destaque do Split Payment na seção de guias: "Atualizado · 21/09/2026" passou a "Guia prático".
- Carrossel da home: "Atualizado em 22 de setembro" passou a "Atualização de conteúdo".
- Página Split Payment: "Guia atualizado em 21/09/2026" no rodapé.
- Página LC 236: "Resumo editorial atualizado em 13/09/2026."

## Mantidos no escopo, para sua decisão

- Rótulos [PENDENTE] e [PENDENTE DE REGULAMENTAÇÃO] e selos PENDENTE do Repasses: descrevem a lei, sem carimbo de conferência; podem virar avisos no novo formato.
- "Até esta atualização", em Documentos Fiscais e em duas notas do Contencioso: referência temporal ao momento da conferência.
- "levantamento de 29/05/2026" no gráfico de Lacunas: data de corte da contagem.
- Tabelas Fiscais: "atualizado em 23/06/2026" e "Última atualização do código", dados da tabela oficial.
- "[DEFINIÇÃO DOUTRINÁRIA]" no guia de Elisão e Evasão: natureza do conteúdo.
- Gráfico do FNDR: os valores de 2034 a 2042 eram marcados como inferidos e agora aparecem sem marca.
- Listas `pend` do array `GUIAS`: guardam selos como [CONFIRMADO] e [A CONFIRMAR], mas não aparecem na tela, porque o código descarta o slide de pendências.
- Candidatos reais a aviso: guia 7 (alíquotas do Imposto Seletivo dependem de lei ordinária não editada) e guia 12 (alíquota de referência depende de resolução do Senado).

## Inventário fora do escopo (sem alteração)

| Arquivo | Ocorrências | Termos | Trecho |
|---|---|---|---|
| `cronos/busca_index.json` | 3 | [SEM CONFIRMAÇÃO], atualizado em | CF, art. 105, I, “j”), tratada na subseção Competência Jurisdicional. [SEM CONFIRMAÇÃO] Até esta atualização, não há decisão de mé |
| `educacional/concursos/direito-tributario-e-reforma/index.html` | 1 | Atualizado em | a> Prazos da Reforma · Área educacional · Atualizado em 13/09/2026 (function(){var |
| `guias-praticos/acervo-ibs-cbs/index.html` | 1 | Atualizado em | Prazos da Reforma · Trilhas de Direito Tributário e Reforma · Atualizado em 21/09/2026 (function(){va |
| `guias-praticos/curso-em-video-reforma-tributaria/index.html` | 2 | conferido em | stíveis e às alíquotas de referência. Conteúdo conferido em 14 de setembro de 2026. Fatos posteriores constam |
| `material-para-concursos-publicos/glossarios-enriquecidos/dados/direito-administrativo.json` | 1 | [SEM CONFIRMAÇÃO] | oscilação jurisprudencial e deve ser tratada com cautela em prova. **[SEM CONFIRMAÇÃO]** — Claude não localizou, em fonte primári |
| `material-para-concursos-publicos/glossarios-enriquecidos/dados/direito-penal.json` | 1 | [SEM CONFIRMAÇÃO] | ônica do art. 146-E), o ECA e o Estatuto da Pessoa com Deficiência. **[SEM CONFIRMAÇÃO]** — Claude não localizou o texto integral |
| `material-para-concursos-publicos/glossarios-enriquecidos/direito-penal/index.html` | 1 | [SEM CONFIRMAÇÃO] | do art. 146-E), o ECA e o Estatuto da Pessoa com Deficiência. [SEM CONFIRMAÇÃO] — Claude não localizou o texto integral |
| `questoes-de-concurso/reforma-tributaria.html` | 65 | Conferido em, FATO VERIFICADO, FONTE ÚNICA, [A CONFIRMAR], [CONFIRMADO], [INFERIDO], [PENDENTE DE CONFIRMAÇÃO], [REGULAMENTADO], [SEM CONFIRMAÇÃO], atualizado em, conferido em | "> Conferido em 03/10/2026 · [CONFIRMADO] NFS-e e DeRE: |

Destaque: o livreto de Direito Penal e os dados dos glossários de Direito Administrativo e Direito Penal trazem "[SEM CONFIRMAÇÃO]" com a frase "Claude não localizou...", texto de processo visível ao público. A 24ª cópia, redirecionada, concentra 65 ocorrências.

## Arquivos

Alterados (25): os 23 shells, `guias-praticos/split-payment-atualizacao/index.html` e `guias-praticos/lc-236-ctn/index.html`. Novo (1): este relatório. Os demais 566 arquivos são idênticos ao pacote de entrada por SHA-256.

## Validação

Ambiente: Chromium (Playwright), servidor local que imita o Netlify, rede externa bloqueada.

| Verificação | Resultado |
|---|---|
| Reversibilidade | Desfazer as alterações reproduz cada um dos 25 arquivos byte a byte |
| Partição dos corpos | 23 corpos iguais, como antes |
| Itens protegidos | Estilos (inclusive o CSS do componente), acesso de retomada, código de navegação e ocorrências de "Prazo para Aprovação" idênticos; Cronos, cores e lista de materiais sem alteração |
| Componente | Teste isolado: sem `aviso`, nada é desenhado; com `aviso`, o bloco aparece só com o texto |
| Tela | Nenhum carimbo nos 17 guias (texto visível e DOM), nenhum bloco `.rev-normativa`, nenhum selo do Reforma News; na home com todas as seções abertas, só resta "atualizado em" da tabela oficial |
| Código | `node --check` sem falha; JSON-LD válido |
| Links internos | 62 destinos, nenhum quebrado |
| JavaScript | Nenhum erro nas páginas testadas |
| axe-core | Nenhuma violação nova; as listadas já existiam na base |
| Larguras de 320, 390, 768 e 1365 px | Sem rolagem horizontal em 8 páginas |
| Impressão | Guia 18 e Documentos Fiscais passaram de 3 para 2 páginas com a retirada dos blocos; Split Payment e LC 236 iguais; nenhum carimbo no PDF |

Sem teste: outros navegadores, leitores de tela reais e o Netlify real.

## Parte 2

A mensagem descreve a Parte 1; a Parte 2 aguarda instruções.
