# Correções da navegação, das buscas e das homes: rodada de 8 de outubro de 2026

Pacote `prazosdareforma-08out2026-v1.zip`, gerado a partir de `prazosdareforma-07out2026-v1.zip` (SHA-256 `a8bc2d6c15c2e9a3d18b8c7f61efc8e247370d8312c03876c7d10994d04f678c`, conferido antes de qualquer edição) em cópia isolada. Nenhuma publicação foi feita.

## Erros corrigidos

| Erro | Causa | Correção |
|---|---|---|
| Com um guia aberto, o menu "Guias Práticos" mantinha o guia e gravava `/guias-praticos` | `routeOpenSection()` decidia entre menu e guia pelo endereço atual, antes de gravar o novo | Ao gravar endereço, a decisão segue o destino; na rota principal da seção, o menu é exibido por `showGuiasPraticosMenu()` |
| A busca "Biblioteca Comentada" abria o menu de guias | `routeForTarget()` tratava qualquer `/guias-praticos/<nome>` como guia | Páginas próprias dentro de `/guias-praticos/` (acervo, LC 236, NFS-e antiga, Split payment e curso em vídeo) abrem por navegação normal |
| Voltar até `/calculadora` mostrava a página inicial sem seção | O mapa das gavetas não tinha `/calculadora`, embora o roteador tivesse | As gavetas usam a leitura de endereço do roteador quando o mapa não reconhece o caminho, no carregamento e no Voltar/Avançar |
| A abertura direta de um guia ficava no modo início, e Voltar/Avançar abria a gaveta | Mesma causa da linha anterior | Mesma correção: o endereço do guia abre a gaveta de Guias Práticos nos dois casos |
| Na busca do Cronos, itens de guia abriam o menu sem selecionar o guia | O Cronos usava a rota genérica da seção | A função `routeOpenTarget()` passa a atender as duas buscas, com a mesma leitura da abertura direta |
| A âncora `#guias-praticos` com outra gaveta aberta não mostrava os guias | O roteador abria a seção, mas a gaveta anterior a mantinha oculta | O roteador avisa a camada de gavetas, que troca para a gaveta da seção aberta; na página inicial nada muda |
| `<h1>` oculto da raiz e dos seis shells de `/guias-praticos/` dizia "Glossário da Reforma Tributária" | Texto copiado do shell do glossário | Raiz: "Prazos da Reforma Tributária: IBS, CBS e a transição". Seis shells de guias: "Guias Práticos de IBS e CBS" |
| Contador do carrossel escrito "1 / 6" para oito destaques | Texto fixo desatualizado | "1 / 8" no HTML; o script continua atualizando |
| axe-core: aria-allowed-role, color-contrast e landmark-complementary-is-top-level | `tabpanel` em `<article>`; `aside` dentro de região; crédito das fotos a 3,66:1; destaque das capas dos guias a 2,55:1 | Painéis de Imóveis em `<div>`; `aside` com `role="note"`; crédito em `#5f6f7c` (4,72:1); destaque das capas em `#91702b` (4,61:1) |
| Diferenças entre homes | Atualizações feitas só na raiz (carrossel, Área Educacional, Imóveis de 22/09, guia em destaque, revisão editorial no caso de `/questoes/`) | Os 22 shells receberam o corpo da raiz e os estilos de home do head, mantendo a linha de metadados e o `<h1>` de cada rota. Os heads de `radar-da-reforma/` e `tabelas-fiscais/` também receberam o carregamento de fontes e os ajustes de animação que os outros 21 arquivos já tinham |
| 24ª cópia (`questoes-de-concurso/reforma-tributaria.html`) com conteúdo antigo | Cópia completa fora das rotas | Regra forçada no `_redirects`: `/questoes-de-concurso/reforma-tributaria.html /questoes/ 301!`. O arquivo foi preservado |

Achados desta rodada, também corrigidos:

- Itens da busca do Cronos com destino fora das seções não abriam nada: 46 itens do índice têm esse tipo de destino. Agora abrem por navegação normal.
- O item "Split payment" do índice do Cronos apontava para `/guias-praticos/split-payment`, que não existe; passou a apontar para `/guias-praticos/split-payment-atualizacao/`.
- No carrossel, os destaques ocultos continuavam alcançáveis pelo teclado; agora recebem `tabindex="-1"`.
- O tratador de popstate acrescentado ao módulo de guias na rodada de 07/10 ficou redundante e foi retirado.

## Decisões a confirmar

1. A raiz foi tomada como home de referência, por ser a mais recente em todos os blocos comparados.
2. O dourado do destaque nas capas dos guias ficou mais escuro para atingir 4,5:1 em qualquer tamanho.
3. O redirecionamento da 24ª cópia usa `301!`; para desfazer, basta apagar a linha do `_redirects`.

## Arquivos

Alterados (26): os 23 shells, `_redirects`, `cronos/busca.js` e `cronos/busca_index.json`. Novo (1): este relatório. Os outros 561 arquivos são idênticos ao pacote anterior por SHA-256, inclusive a 24ª cópia, os livretos, o RLM, `assets/revisao-normativa.css`, `assets/retomar-estudo.css` e `assets/retomar-estudo-registro.js`.

Os 23 corpos agora são iguais, exceto pelo `<h1>` de cada rota (antes, partição em 14, 4, 2, 1, 1 e 1). Blocos `.rev-normativa`, `revisaoHtml()`, array `GUIAS`, `#retomar-estudo`, lista `MATERIAIS`, regras de `.norma-flag` e selos com `tabindex` seguem idênticos aos do pacote anterior em todos os shells, e a linha de metadados de cada rota foi preservada.

## Validação

Ambiente: Chromium 141 (Playwright), servidor local que imita o Netlify, rede externa bloqueada; o Fuse.js da busca do Cronos foi servido a partir de cópia local da mesma versão.

| Verificação | Resultado |
|---|---|
| Sequências de navegação (raiz, menu, guia 18, Voltar e Avançar; guia 6 com retorno pelo teclado; buscas dos guias 18, 13, 15 e 14) | 23 shells, clique e teclado: 529 de 529 passos em cada modo, sem erro de JavaScript |
| Menu "Guias Práticos" a partir da abertura de cada shell | Menu em `/guias-praticos` nos 23 shells, nos dois modos |
| Abertura direta de endereço de guia, Voltar e Avançar | 28 de 28 passos, com a gaveta de Guias Práticos |
| Biblioteca Comentada, `/calculadora`, âncora `#guias-praticos`, busca com outra gaveta aberta, busca do Cronos (guia, Split payment e História do Maranhão), contador e home de `/calculadora` | 12 de 12 na entrega; 1 de 12 no pacote anterior |
| axe-core 4.10 | Nenhuma violação na home, no painel Empresa de Imóveis, no guia 18, depois de Voltar e Avançar, na busca e na home de `/questoes/`; nenhuma nos oito destaques do carrossel |
| Impressão (PDF A4) | Home da raiz e guia 18 idênticos ao pacote anterior em páginas e texto; a home de `/questoes/` passou a seguir a da raiz (5 páginas) |
| Larguras de 320 e 390 px | Sem rolagem horizontal na home e em Lacunas Normativas em três shells |
| Código | `node --check` em 18 scripts inline distintos e em `busca.js`, sem falha; 23 blocos JSON-LD e `busca_index.json` válidos |
| Links internos dos shells | 55 destinos únicos, nenhum quebrado. Saíram `/assets/cards/imoveis.webp` e `/educacional/`, que só existiam nos blocos antigos das homes |
| Pacote | `index.html` e `_redirects` na raiz, integridade conferida arquivo a arquivo |

Sem teste: outros navegadores, leitores de tela reais e o Netlify real. A regra `301!` só pode ser conferida no Netlify, porque o servidor local não aplica regras forçadas sobre arquivo existente.

## Pendências fora desta rodada

- RLM: abrir direto por `#conceito-N` ainda não atualiza o progresso próprio da página (registrado na rodada de 06/10, sem alteração aqui).
- Durante a troca de destaque do carrossel, o axe-core pode medir contraste no meio da transição; a leitura some com o destaque parado, e também ocorria no pacote anterior.

## Publicação

Extrair o pacote e enviar ao Netlify a pasta que contém `index.html` e `_redirects`. Depois da publicação, convém conferir no domínio público o redirecionamento de `/questoes-de-concurso/reforma-tributaria.html`, a sequência guia 18, Voltar e Avançar, e uma busca do Cronos.
