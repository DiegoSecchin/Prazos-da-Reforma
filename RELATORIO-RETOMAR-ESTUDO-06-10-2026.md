# Retomar estudo na página inicial: rodada de 6 de outubro de 2026

Pacote `prazosdareforma-06out2026-v1.zip`, gerado a partir de `prazosdareforma-05out2026-v1.zip` (SHA-256 `33f657474f8082ebad5f3cf212934f6d39a450772728e606156f3af453643f14`) em cópia isolada. Nenhuma publicação foi feita.

## Como cada material registrava o progresso

| Material | Chave | Valor | Data e hora | Ponto de estudo |
|---|---|---|---|---|
| Contabilidade Geral | `prazo-livreto-contabilidade-geral` | `{read, last, size}` | não | `capitulo-01` a `capitulo-20` |
| Controle Externo | `prazo-livreto-controle-externo` | idem | não | `capitulo-01` a `capitulo-20` |
| Direito Civil · Parte Geral | `prazo-livreto-direito-civil-parte-geral` | idem | não | `capitulo-01` a `capitulo-18` |
| Direito Penal | `prazo-livreto-direito-penal` | idem | não | `capitulo-01` a `capitulo-25` |
| Raciocínio Lógico e Matemático | `prazo-rlm-livreto-v1` | `{version, completed, answers, last}` | não | índice 0 a 14, endereço `#conceito-1` a `#conceito-15` |

Os livretos usam o `book.js` compartilhado, com navegação por âncora. O RLM usa script próprio e troca o endereço com `history.replaceState`. Como nenhum dos cinco guarda data e hora, foi adotada a solução mínima prevista: uma chave nova, somente de gravação.

## O que foi acrescentado

**Chave nova.** `prazo-retomar-estudo-v1`, gravada a cada abertura de capítulo ou conceito, com `material` (identificador), `titulo`, `endereco` (caminho relativo com âncora) e `data` (ISO 8601). Quem grava é o arquivo novo `/assets/retomar-estudo-registro.js`, que não lê a chave nem toca nas chaves existentes. Nos livretos, só seções com `data-chapter="true"` são registradas; a abertura e a Consulta complementar de Direito Penal não alteram o registro. No RLM, o título gravado segue a forma "Conceito N. Título".

**Páginas dos materiais.** Uma única linha em cada uma, sem outra mudança:

- nos quatro livretos, logo depois de `<script src="../book.js" defer></script>`: `<script src="/assets/retomar-estudo-registro.js" data-material="contabilidade-geral" defer></script>`, com o identificador de cada livreto;
- no RLM, antes de `</body>`: a mesma linha, com `data-material="raciocinio-logico"`.

`book.js` e o script do RLM permanecem idênticos à base.

**Página inicial.** Em cada um dos 24 arquivos que contêm a home: um `<link>` para `/assets/retomar-estudo.css` no `<head>` e, logo antes da grade de cards, o contêiner `#retomar-estudo`, oculto por padrão, com um script curto. O script valida o registro contra uma lista fixa de destinos (`MATERIAIS`: cinco materiais, 83 capítulos e 15 conceitos), remonta o link a partir dessa lista e insere os textos como texto. Qualquer falha mantém o acesso oculto. O nome acessível é "Retomar estudo: material, capítulo ou conceito". O visual usa os valores do bloco de revisão normativa e o acesso não aparece na impressão.

## Decisões

- Opção A1 da etapa 1, adotada após "Continuar": o acesso também entrou em `questoes-de-concurso/reforma-tributaria.html`, a 24ª cópia da home.
- Posição: dentro do bloco inicial, logo antes da grade de cards, abaixo do carrossel na raiz e da faixa "Prazo para Aprovação" nos demais arquivos. O carrossel e a faixa não se movem. Com o acesso visível, a grade desce cerca de 90 px a partir de 768 px e até cerca de 130 px no celular, no título mais longo testado. A decisão de exibir ocorre antes de a grade ser desenhada, sem salto de layout.
- Nomes exibidos: os do catálogo de materiais, inclusive "Direito Civil · Parte Geral" e "Raciocínio Lógico e Matemático".

## Arquivos

Alterados (29), sempre no `index.html` da pasta, salvo indicação:

- Home: raiz, `atualizacoes/`, `calculadora/`, `calculadoraoficial/`, `cgibs/`, `contador-de-prazos/`, `contencioso-tributario/`, `delegacoes-normativas/`, `documentos-fiscais/`, `glossario/`, `guias-praticos/` e as subpastas `elisao-e-evasao/`, `fcbf-relatorio/`, `nfs-e/`, `obrigacoes-acessorias/` e `simples-nacional/`, `imoveis/`, `inovacoes-normativas/`, `projetos-de-lei/`, `questoes/`, `radar-da-reforma/`, `repasses-fundos-transferencias/`, `tabelas-fiscais/` e `questoes-de-concurso/reforma-tributaria.html`.
- Materiais: `material-para-concursos-publicos/glossarios-enriquecidos/contabilidade-geral/`, `controle-externo/`, `direito-civil-parte-geral/` e `direito-penal/`, e `material-para-concursos-publicos/raciocinio-logico/`.

Novos (3): `assets/retomar-estudo.css`, `assets/retomar-estudo-registro.js` e este relatório. Os demais 554 arquivos são idênticos à base por SHA-256.

## Validação

| Verificação | Resultado |
|---|---|
| Reversibilidade | Retirar os trechos inseridos reproduz cada original byte a byte. |
| Shells | Partição dos corpos mantida em 14, 4, 2, 1, 1 e 1, com a mesma composição. |
| Revisão normativa | Os 92 blocos estáticos e `revisao-normativa.css` estão idênticos à base. |
| Código | lxml sem erros, `div` balanceadas, 29 scripts inline distintos e o novo arquivo aprovados em `node --check`, 24 blocos JSON-LD válidos. |
| Links internos | 66 destinos únicos nos arquivos alterados, nenhum quebrado. Os únicos novos são os dois arquivos de `/assets/`. |
| Conteúdo novo | Sem termos vetados, emoji, travessão ou `var()`. |
| Cinco materiais | Registro correto, home com material e ponto corretos, clique abrindo o capítulo ou conceito gravado. |
| Sequência | Penal e depois Contabilidade: vale Contabilidade. Depois RLM: vale RLM. Abertura e consulta complementar não substituem o registro. |
| Sem progresso | Acesso oculto e sem espaço reservado: grade de cards na mesma posição da base em 7 variantes e 2 larguras. |
| 24 arquivos | Acesso presente e HTML renderizado idêntico em todos. |
| Armazenamento bloqueado | Página, livretos e RLM funcionam, acesso oculto, nenhum erro. |
| Valores corrompidos e endereços externos | 32 casos (JSON inválido, tipos errados, capítulo inexistente, título incoerente, data inválida, https, //, javascript:, data:, ../, %2e, injeção de atributo, barra invertida, outra área do site): todos ocultos, sem requisição ao domínio injetado. |
| Larguras de 320, 390, 768 e 1365 px | Sem rolagem horizontal, acesso dentro da tela, carrossel e faixa na mesma posição da base. |
| Teclado e leitor de tela | Tab alcança o link logo após o carrossel ou a faixa, foco visível de 2 px, Enter abre o destino. axe-core sem violações e contraste aprovado. |
| Impressão | Acesso com `display:none`. O PDF da home (5 páginas) não contém o acesso. |
| Gaveta, Início e Voltar | Oculto com gaveta aberta, visível ao voltar ao início e coerente após o Voltar do navegador. |
| Estabilidade de layout | CLS igual com e sem acesso e na mesma faixa da base: 0,031 a 0,039 no computador e 0,028 a 0,044 no celular, em quatro medições. |
| Comportamento existente | Chaves dos livretos e do RLM com valores idênticos aos da base, nenhum cookie, única requisição a mais sendo o novo arquivo JS. |
| Erros de JavaScript | Nenhum, na base e na entrega. |
| Pacote | `index.html` e `_redirects` na raiz, integridade conferida arquivo a arquivo. |

Os testes rodaram em Chromium com a rede externa bloqueada. As requisições externas observadas (contador de visitas, fontes do Google e jsDelivr) já existiam na base e são iguais na entrega. O código novo não faz requisições.

## O que ficou de fora

- Progresso salvo antes da publicação: as chaves antigas não têm data nem título, então o acesso aparece a partir da primeira abertura de capítulo ou conceito depois da publicação.
- Glossários em formato de leitor (Língua Portuguesa, Direito Constitucional e Direito Administrativo), questões, cards e Radar das Carreiras não alimentam o acesso.
- Manutenção: ao acrescentar, renomear ou remover capítulos ou conceitos, a lista `MATERIAIS` precisa ser atualizada nos 24 arquivos com a home. Até lá, o destino novo não aparece no acesso e nenhum erro ocorre.
- A rolagem horizontal de Lacunas Normativas e o problema de Guias Práticos nos 14 shells seguem para a tarefa separada.

## Falhas preexistentes registradas, sem correção

- `questoes-de-concurso/reforma-tributaria.html` é uma 24ª cópia completa do shell, ligada a partir de três páginas e sem os blocos de revisão normativa.
- O `<h1>` oculto da raiz e dos seis shells de `/guias-praticos/` diz "Glossário da Reforma Tributária".
- A home tem conteúdos diferentes entre arquivos: carrossel e link "Área Educacional" só na raiz, faixa "Prazo para Aprovação" nos demais, descrições antigas dos cards em `questoes/`.
- O contador do carrossel vem escrito "1 / 6" para oito destaques. O script corrige ao carregar.
- No RLM, abrir direto por `#conceito-N` não atualiza o progresso próprio da página até haver navegação ou resposta.

## Publicação

Extrair o pacote e enviar ao Netlify a pasta que contém `index.html` e `_redirects`. Depois da publicação, convém conferir no domínio público a página inicial, a abertura de um capítulo e o retorno à home.
