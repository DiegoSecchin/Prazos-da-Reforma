# Revisão normativa dos guias: rodada de 5 de outubro de 2026

Pacote `prazosdareforma-05out2026-v1.zip`, gerado a partir de `Prazos-da-Reforma-CONSOLIDADO-03-10-2026_1.zip` (SHA-256 `75b035d45d5781d23ab52d43a8c47ae09a8816ec21b4702385ff169e6276ce30`) em cópia isolada. Nenhuma publicação foi feita.

## O que foi implementado

Componente único `.rev-normativa`, com folha própria `/assets/revisao-normativa.css`: fundo claro, borda azul discreta, valores hexadecimais explícitos, escopo por ID de seção, sem `var()`, sem efeitos e sem animação, com regras de impressão. Campos: Última revisão, Fontes consideradas, Situação e, quando houve mudança relevante, O que mudou. A situação aparece em texto, com marcador de forma e estilo de borda próprios, e o bloco usa `role="note"`, lista de definição e `<time datetime>` para leitores de tela.

Posição: topo do corpo de Documentos Fiscais, Inovações Normativas e Lacunas Normativas (Delegações em Cadeia); no guia 18, slide de capa, logo após a introdução. As três seções e o array `GUIAS` existem em 23 shells com navegação interna sem recarga, por isso o bloco foi propagado aos 23, para aparecer por qualquer porta de entrada. No guia 18, o bloco é gerado por `revisaoHtml()` a partir do campo `revisao` do próprio guia.

## Guias alterados, data e situação

| Guia | Última revisão | Situação | Sustentação |
|---|---|---|---|
| Guia 18, NFS-e e DeRE | 3 de outubro de 2026 | Pendente de regulamentação | Ato Conjunto RFB/CGIBS nº 4/2026, orientação SE/CGNFS-e de 07/08/2026 e esclarecimento CGIBS de 26/08/2026 abertos e conferidos. Íntegras das Resoluções CGSN nº 191 e nº 194/2026 não abertas. |
| Documentos Fiscais | 3 de outubro de 2026 | Em monitoramento | Nota consolidada conferida nas mesmas três fontes. Cards técnicos, Ato Técnico Conjunto nº 1/2026 e comunicado de 06/08/2026 não conferidos. |
| Inovações Normativas | 3 de outubro de 2026 | Em monitoramento | Ato Conjunto nº 4 conferido. Íntegra da CGSN nº 194 não aberta. Os 26 cards baseados em LC 214, EC 132, LC 227 e Resolução CGIBS nº 6 não foram conferidos. |
| Lacunas Normativas | 3 de outubro de 2026 | Em monitoramento | Divergência registrada abaixo. Delegações não conferidas. |

Nenhum guia recebeu a data de 5 de outubro, porque nenhum teve todas as fontes indicadas no conteúdo abertas nesta rodada. Foi usada a data de verificação que o site já registra ("Conferido em 03/10/2026"). Nas três seções, esse registro pertence à nota consolidada e passa a ser exibido como data da última revisão da página.

Fontes abertas nesta rodada:

- Ato Conjunto RFB/CGIBS nº 4/2026, íntegra no portal do CGIBS: art. 1º, III, alíneas a a h; XVII, alíneas a e b; §§ 1º e 5º. Corresponde ao texto publicado.
- SE/CGNFS-e, orientação de 07/08/2026, item 3 (gov.br/nfse). Corresponde.
- CGIBS e RFB, esclarecimento de 26/08/2026 sobre a DeRE (cgibs.gov.br). Corresponde.
- Receita Federal, comunicado de 29/09/2026 sobre a Resolução CGSN nº 194/2026: confirma 15/10, 30/10 e cancelamento de 03/11 a 20/12/2026. Por ser comunicado, sem a íntegra do ato, não sustenta "Confirmado em fonte oficial".

Ato Técnico Conjunto nº 8/2026: continua sem íntegra conferida. Nenhum conteúdo do escopo depende dele; no guia 18 ele segue no aviso de pendência já existente. Alíquotas de referência de 2027 e eventual ato do Imposto Seletivo não aparecem nos blocos.

## Divergências encontradas

Lacunas Normativas, nota "Atos de exercício: documentos e Simples Nacional".

| Texto publicado | Fonte primária |
|---|---|
| "EC 132/2023 → LC 214/2025, com as alterações da LC 227/2026 → Ato Conjunto RFB/CGIBS nº 4/2026. Os arts. 60, 305 e 480 da LC 214/2025 sustentam o ramo operacional; o ato fixa o cronograma do art. 1º." | Preâmbulo do Ato Conjunto nº 4/2026: "tendo em vista o disposto no art. 112 do Decreto nº 12.955", de 29/04/2026, e no art. 112 da Resolução CGIBS nº 6, de 30/04/2026. |

A cadeia publicada não inclui a camada regulamentar invocada pelo próprio ato. O texto não foi alterado e a página ficou em monitoramento até decisão.

Observações sem divergência:

- O guia 18 abrevia D-1198 e D-1199 como "Reabertura" e "Fechamento"; o ato usa "Reabertura de Período de Apuração" e "Fechamento Mensal".
- O esclarecimento do CGIBS informa que o prazo do dia 15 se mantém quando cai em sábado, domingo ou feriado. Em 2026, 15/11 cai num domingo. O site não menciona essa regra.

## Guias sugeridos para a próxima rodada (não alterados)

- Guia 6, NFS-e/DPS: mesma base do guia 18, mais a NT SE/CGNFS-e nº 009/2026.
- Guia 2, Simples Nacional: depende da Resolução CGSN nº 194/2026.
- Guia 4, NF-e: a capa registra "Simples/MEI 04/01/2027", enquanto o § 1º do Ato Conjunto nº 4 fixa 1º/01/2027 para optantes do Simples. Pode ser data de ambiente técnico; convém conferir.
- Guias 7 (Imposto Seletivo), 15 e 16 (Compras Governamentais), 17 (TEA) e as páginas de Split Payment e LC 236: citam normas e devem passar por triagem.

## Deliberadamente fora

Livretos, glossários, RLM, cursos e Radar das Carreiras. Textos jurídicos, rotas, imagens e funcionalidades. Os selos existentes "Conferido em 03/10/2026" e a linha de data da capa do guia 18 foram mantidos e coexistem com o bloco; a harmonização fica para decisão editorial.

## Validação

- Arquivos: 23 shells alterados, 2 arquivos novos (`assets/revisao-normativa.css` e este relatório) e 558 arquivos idênticos à base por SHA-256. Em cada shell, a retirada dos trechos inseridos reproduz o original byte a byte. A partição dos corpos em grupos foi preservada (14, 4, 2, 1, 1 e 1).
- Links internos: 51 destinos únicos nos shells alterados, nenhum quebrado. O único destino novo é a folha de estilo.
- JavaScript: 24 scripts inline distintos aprovados em `node --check`; JSON-LD e array `GUIAS` válidos; o bloco gerado em JavaScript é idêntico ao estático. Nenhum erro de execução nas páginas testadas, na base e na entrega.
- Visual: bloco visível e contido na largura em 320, 390, 768 e 1365 px nas quatro páginas. Contraste mínimo de 5,92:1 e corpo mínimo de 13 px. Sem animação, transição ou sombra no componente. axe-core sem violações. Na impressão (PDF A4), os três campos aparecem, com as URLs das fontes.
- Navegação interna: a partir da página inicial, as três seções e o guia 18 exibem o bloco.

Observações anteriores a esta rodada, idênticas na base:

- Lacunas Normativas tem rolagem horizontal de 468 px em 320 e 390 px. O bloco fica dentro da tela.
- Nos 14 shells do grupo principal (por exemplo, `/calculadora/` e `/inovacoes-normativas/`), abrir Guias Práticos pela navegação interna mantém o corpo da seção oculto, e o guia 18 não abre por esse caminho. O grupo de `/guias-praticos/` já tem a correção.
- No guia 18, o bloco acompanha a transição de entrada que o slide de capa já possuía. O componente não tem animação própria.

## Arquivos alterados

`index.html`, `atualizacoes/`, `calculadora/`, `calculadoraoficial/`, `cgibs/`, `contador-de-prazos/`, `contencioso-tributario/`, `delegacoes-normativas/`, `documentos-fiscais/`, `glossario/`, `guias-praticos/`, `guias-praticos/elisao-e-evasao/`, `guias-praticos/fcbf-relatorio/`, `guias-praticos/nfs-e/`, `guias-praticos/obrigacoes-acessorias/`, `guias-praticos/simples-nacional/`, `imoveis/`, `inovacoes-normativas/`, `projetos-de-lei/`, `questoes/`, `radar-da-reforma/`, `repasses-fundos-transferencias/` e `tabelas-fiscais/`, sempre no respectivo `index.html`.
