# Navegação dos Guias Práticos: rodada de 7 de outubro de 2026

Pacote `prazosdareforma-07out2026-v1.zip`, gerado a partir de `prazosdareforma-06out2026-v2.zip` (SHA-256 `b833cb978db7860f73425108568c2120df1dc141334ef9127b8764553d38f5b4`, conferido antes de qualquer edição) em cópia isolada. Nenhuma publicação foi feita.

## Causas

| Falha | Causa |
|---|---|
| Voltar ou Avançar até `/guias-praticos/<guia>/` oculta a seção | Há dois tratadores de popstate. O do roteador reabre a seção e agenda a seleção do guia. O das gavetas, registrado depois, procura o caminho em `GAVETAS_POR_PATH` por igualdade exata, não encontra endereços de guia e chama `fecharGavetasAbertas()`, que oculta `#gp-sec-body` e desfaz o modo gaveta. No carregamento, `aoCarregar()` consulta o mesmo mapa, mas não faz nada quando a chave falta; por isso a abertura direta funciona. |
| Voltar de um guia para `/guias-praticos` mantém o guia | `routeOpenSection()` só abre o corpo da seção. A decisão entre menu e guia (`guidePathState()`) roda apenas no carregamento do módulo, e `showGuiasPraticosMenu()` não tinha chamador. |
| Item do guia 18 na busca abre o menu sem selecionar o guia | `openItem()` envia o destino a `routeForTarget()`, que devolve a rota genérica da seção e descarta o slug. `routeOpenSection()` lê o endereço atual da página, não encontra guia e grava `/guias-praticos`. O mesmo ocorria com FCBF Relatório, Elisão e Evasão e Compras Governamentais 1 e 2. |

O código envolvido é idêntico nos seis grupos da partição. `routeOpenSection()` tem duas formas textuais (7 e 16 arquivos), que diferem só por um comentário e uma linha em branco.

## Correção

Três alterações, iguais nos 23 shells, sem mudança em `routeOpenSection()`, rotas, conteúdo ou modelo de histórico:

1. Gavetas, tratador de popstate (inserção após o cálculo de `path`): quando o mapa exato não reconhece o endereço, consulta `routeForTarget(location.pathname)`, a mesma leitura do carregamento. Se a rota for a de Guias Práticos, usa `/guias-praticos` e abre a gaveta de guias.
2. Módulo de guias (inserção logo após `showGuiasPraticosMenu`): tratador de popstate que, na rota de Guias Práticos sem guia no endereço segundo `guidePathState()`, exibe o menu. Endereços com guia continuam resolvidos pelo roteador, que já seleciona o guia pelo endereço.
3. Busca do site, `openItem()` (substituição de um trecho): se o destino corresponde a um guia do seletor (`data-slug`), grava `/guias-praticos/<slug>/` e chama `routeOpenSection(rota, false, false)`, que seleciona o guia pela leitura do endereço, como na abertura direta. Destinos sem guia correspondente mantêm o comportamento anterior.

Acréscimo de 1.413 bytes por arquivo. Desfazer as três alterações reproduz cada original byte a byte, e a partição dos corpos segue em 14, 4, 2, 1, 1 e 1, com a mesma composição.

## Arquivos

Alterados (23), sempre no `index.html` da pasta: raiz, `atualizacoes/`, `calculadora/`, `calculadoraoficial/`, `cgibs/`, `contador-de-prazos/`, `contencioso-tributario/`, `delegacoes-normativas/`, `documentos-fiscais/`, `glossario/`, `guias-praticos/` e as subpastas `elisao-e-evasao/`, `fcbf-relatorio/`, `nfs-e/`, `obrigacoes-acessorias/` e `simples-nacional/`, `imoveis/`, `inovacoes-normativas/`, `projetos-de-lei/`, `questoes/`, `radar-da-reforma/`, `repasses-fundos-transferencias/` e `tabelas-fiscais/`.

Novo (1): este relatório. Os outros 563 arquivos são idênticos à base por SHA-256, incluindo `questoes-de-concurso/reforma-tributaria.html`.

## Validação

Ambiente: Chromium 141 (Playwright 1.56), servidor local que imita o Netlify (arquivo físico primeiro, depois `_redirects`, inclusive a reescrita `/guias-praticos/*`), rede externa bloqueada.

| Verificação | Resultado |
|---|---|
| Sequência 1, um shell por grupo | Entrega: raiz, menu, guia 18 com bloco de revisão, menu, raiz, menu, guia 18 com bloco de revisão, com endereços corretos e gaveta de guias. Base: no primeiro Voltar o guia continua em `/guias-praticos`; no primeiro Avançar também; no segundo Avançar a seção some em `/guias-praticos/obrigacoes-acessorias/`. |
| Sequência 2, abertura direta, 7 casos nos 6 grupos | Base e entrega: 28 de 28 passos corretos, com Voltar até a página anterior e Avançar. Nos grupos sem arquivo próprio em `/guias-praticos/`, o corpo do shell foi servido no endereço do guia. |
| Sequência 3, guia 6 e retorno ao menu pelo teclado | Entrega: menu em `/guias-praticos/`, Voltar exibe o guia 6 em `/guias-praticos/nfs-e/`, Avançar exibe o menu. Base: menu em `/guias-praticos/` após o retorno pelo teclado; Voltar: seção oculta em `/guias-praticos/nfs-e/`; Avançar: guia 6 · NFS-e em `/guias-praticos/`. |
| Sequência 4, busca | Entrega: guia 18 (com bloco de revisão), FCBF Relatório, Compras Gov. Parte 1 e Elisão e Evasão abrem o guia correto no endereço do guia; Voltar após a busca reabre o guia anterior na gaveta. Base: as quatro buscas abriam o menu em `/guias-praticos`. |
| 23 shells, clique e teclado | 529 de 529 passos corretos em cada modo, em 46 execuções, sem erro de JavaScript nem mensagem de erro no console. |
| Rodada anterior | Guias Práticos abre por menu, teclado e busca nos 23 shells (92 de 92). Lacunas Normativas sem rolagem horizontal a 320 e 390 px em 7 shells (entrega) e na base. |
| Itens protegidos | Idênticos byte a byte: 92 blocos `.rev-normativa`, `revisaoHtml()`, array `GUIAS` com os campos `revisao` e `routeOpenSection()` (localizados por análise sintática), `#retomar-estudo`, script com `MATERIAIS`, regras CSS de `.norma-flag` e os 3 selos com `tabindex`. `revisao-normativa.css`, `retomar-estudo.css`, `retomar-estudo-registro.js`, quatro livretos, RLM e 24ª cópia idênticos por SHA-256. |
| Código | `node --check` em 25 scripts inline distintos, sem falha. 23 blocos JSON-LD válidos. |
| Links internos | 57 destinos únicos nos 23 shells, nenhum quebrado, iguais à base. |
| axe-core 4.10 | As mesmas três regras da base (aria-allowed-role, color-contrast e landmark-complementary-is-top-level), nenhuma nova. |
| Impressão (PDF A4) | Home e guia 18 idênticos à base em páginas e texto. Depois de Voltar e Avançar, a entrega imprime o guia 18 com o bloco de revisão; a base imprimia a home. |
| Pacote | `index.html` e `_redirects` na raiz, integridade conferida arquivo a arquivo. |

Sem teste: outros navegadores, o Netlify real (o servidor local não redireciona `/x` para `/x/`), leitores de tela reais e a busca do Cronos (`busca.js` depende do Fuse.js no cdnjs, bloqueado no ambiente).

## Anexo: divergências de conteúdo visível

Comparação de `/questoes/` e de `questoes-de-concurso/reforma-tributaria.html` com a raiz, nas seções Reforma News, Tabelas Fiscais e Contencioso e nas descrições dos cards. As duas cópias têm as mesmas divergências, salvo onde indicado. "Redação" indica texto reescrito sem mudança de data, norma, valor ou situação.

| Seção | Raiz | Cópia | Tipo |
|---|---|---|---|
| Reforma News, Comunicado Siscomex nº 089/2026 (Duimp) | "devidos até a liberação, inclusive quando"; "iguais a zero, e, quando" | "devidos até a liberação — inclusive quando"; "iguais a zero — e, quando" | Formatação (travessão) |
| Reforma News, CNPJ alfanumérico | "específico sobre o tema; os registros" | "específico sobre o tema — os registros" | Formatação (travessão) |
| Reforma News, API da NFS-e Via | "há ato normativo correspondente; o registro" | "há ato normativo correspondente — o registro" | Formatação (travessão) |
| Reforma News, reunião do CGIBS de 7 de julho | "e sobre o orçamento, que inclui"; "de carreira e remuneração, foram adiadas" | "e sobre o orçamento — que inclui"; "de carreira e remuneração — foram adiadas" | Formatação (travessão) |
| Reforma News, só na 24ª cópia | Notícia de 08/09/2026, "Receita e CGIBS aprovam os primeiros manuais operacionais do split payment" (Ato Técnico Conjunto RFB/SUARA/CGIBS/Diretoria-Executiva nº 4/2026) | Ausente | Informação (notícia e norma) |
| Tabelas Fiscais, detalhe de uma linha | "Texto do artigo: LC 214/2025" | "Texto do artigo — LC 214/2025" | Formatação (travessão), visível ao expandir uma linha |
| Contencioso, subtítulo | "Organização do contencioso na Reforma Tributária" | "Mapa jurídico-operacional do contencioso na Reforma Tributária" | Redação |
| Contencioso, introdução | "Consulte a competência jurisdicional, as decisões dos tribunais superiores, os temas pendentes de julgamento e o processo administrativo de IBS e CBS. A seção descreve a tramitação das controvérsias quando há regra expressa..." | "A seção está organizada em subseções expansíveis que separam competência jurisdicional, decisões dos tribunais superiores, temas pendentes de julgamento e o processo administrativo com a integração entre IBS e CBS. O recorte é descritivo: mostra onde a controvérsia tende a tramitar quando houver regra expressa..." | Redação |
| Card `/atualizacoes` | Consulte as atualizações do site, com filtros por data e seção. | O que entrou de novo no site, com filtro por data e por seção. | Redação |
| Card `/calculadoraoficial` | Acesse a calculadora oficial da Reforma e consulte a explicação técnica dos resultados. | A calculadora oficial da Reforma, com a explicação técnica de cada número que ela devolve. | Redação |
| Card `/cgibs` | Conheça a organização e as competências do Comitê, sua sede, o processo administrativo, os recursos e a representação judicial. | O que é o Comitê, como se organiza e até onde vai sua competência. Sede, processo administrativo, recursos e representação judicial. | Redação |
| Card `/contador-de-prazos` | Consulte a entrada em vigor de cada obrigação, com filtros por tributo, ano e etapa da transição. | Quanto falta para cada obrigação entrar em vigor. Dá para filtrar por tributo, por ano e por etapa da transição. | Redação |
| Card `/contencioso-tributario` | Consulte as competências de julgamento, o processo administrativo do IBS e da CBS, a integração entre instâncias e o controle concentrado. | Quem julga o quê. Processo administrativo do IBS e da CBS, integração entre as instâncias e controle concentrado. | Redação |
| Card `/delegacoes-normativas` | Acompanhe as delegações normativas e identifique quais foram cumpridas e quais ainda dependem de regulamentação. | O que já foi regulamentado e o que ainda depende de decisão. As delegações mapeadas uma a uma, com o estado de cada uma. | Redação |
| Card `/documentos-fiscais` | Consulte as mudanças na NF-e, na NFS-e e na DPS e os novos campos de IBS, CBS e Imposto Seletivo. | O que muda na NF-e, na NFS-e e na DPS. Os campos novos de IBS, CBS e Imposto Seletivo, um a um. | Redação |
| Card `/glossario` | Consulte 167 verbetes com os respectivos fundamentos legais. | 167 verbetes, cada um com o dispositivo que o sustenta. Para quando é preciso lembrar o que exatamente a lei chamou de quê. | Redação |
| Card `/guias-praticos` | Consulte procedimentos organizados por etapa, com prazos e base normativa. | O que fazer, na ordem em que precisa ser feito. Cada passo com prazo e base normativa. | Redação |
| Card `/imoveis` | Consulte as regras das operações imobiliárias por perfil: pessoa física, empresa e incorporadora. | Operações com imóveis, separadas por quem está do outro lado: pessoa física, empresa, incorporadora. | Redação |
| Card `/inovacoes-normativas` | Compare as inovações normativas com os detalhamentos operacionais e as reproduções de regras existentes. | Nem toda norma nova muda alguma coisa. Aqui a separação entre o que inova de fato e o que é só operacional. | Redação |
| Card `/projetos-de-lei` | Acompanhe os projetos em tramitação que podem alterar a Reforma do Consumo. | O que ainda pode mudar. Projetos em tramitação que mexem em pontos da Reforma do Consumo. | Redação |
| Card `/radar-da-reforma` | Acompanhe as notícias da semana sobre a Reforma e consulte a norma ou o processo de origem. | O que saiu na semana sobre a Reforma, com a norma ou o processo que originou cada notícia. | Redação |
| Card `/repasses-fundos-transferencias` | Consulte gráficos sobre repasses, fundos e repartição de receitas na transição federativa. | Repasses, fundos e repartição de receitas na transição federativa, em gráfico. | Redação |

O card `/tabelas-fiscais` é igual nos três arquivos. Nas subseções recolhidas do Contencioso (fora do conteúdo visível por padrão) há outras diferenças de redação. A vista padrão de Tabelas Fiscais é idêntica.

**Links internos.** Nenhum link `<a>` do site aponta para `/questoes/`; o caminho aparece só como rota alternativa nos mapas de navegação dos 23 shells e da 24ª cópia, e não consta do sitemap. Para `questoes-de-concurso/reforma-tributaria.html` há 3 links: `educacional/concursos/direito-tributario-e-reforma/` ("Questões de Reforma Tributária"), `guias-praticos/lc-236-ctn/` ("Treinar agora") e `questoes-de-concurso/` ("Abrir acervo anterior").

**Redirecionamento da 24ª cópia.** Pode ser substituída sem perder função própria. O jogo de questões da cópia é idêntico byte a byte ao da raiz e ao de `/questoes/`; os identificadores e funções que a cópia tem e a raiz não tem (antigo carrossel de Imóveis e ids antigos do módulo de guias) existem nos outros shells; o restante é texto mais antigo. Ao carregar, a cópia mostra a página inicial sem seção aberta, porque o caminho não tem rota, enquanto `/questoes/` abre direto a gaveta Questões de Concurso, que atende aos três links. Como o arquivo existe, a regra precisaria ser forçada (`/questoes-de-concurso/reforma-tributaria.html /questoes/ 301!`) ou o arquivo removido. O `canonical` da cópia aponta para `/questoes-de-concurso`. Nada foi aplicado.

## Falhas preexistentes novas (sem correção)

1. Com um guia aberto, o menu "Guias Práticos" mantém o guia na tela e grava `/guias-praticos` (mesma causa da falha 2, por clique). Visto na base e na entrega, nos 6 shells de `/guias-praticos/`.
2. A busca "Biblioteca Comentada do IBS e da CBS" abre o menu de guias em `/guias-praticos` em vez de `/guias-praticos/acervo-ibs-cbs/`, porque `routeForTarget()` trata o caminho como guia. Igual na base e na entrega.
3. Em `/calculadora`, abrir outra seção e usar Voltar leva à página inicial sem seção aberta: o roteador conhece `/calculadora`, o mapa das gavetas não. Igual na base e na entrega.
4. A busca do Cronos usa o mesmo par `routeForTarget()` e `routeOpenSection()` e deve abrir o menu sem selecionar o guia (leitura de código, sem teste); o guia 18 não consta do índice dessa busca.
5. A abertura direta de um endereço de guia fica no modo início, com os cards acima da seção, enquanto Voltar e Avançar até o mesmo endereço abrem a gaveta de Guias Práticos. Os resultados da busca também abrem as seções no modo início, como antes.

## Fora desta rodada

O `<h1>` oculto, o contador do carrossel, as diferenças entre homes, os três itens do axe-core e a âncora `#guias-praticos` com outra gaveta aberta seguem sem correção. O diagnóstico não trouxe novidade sobre eles, além das divergências do anexo, que detalham as diferenças entre homes. A 24ª cópia ficou intacta e o redirecionamento não foi aplicado.

## Publicação

Extrair o pacote e enviar ao Netlify a pasta que contém `index.html` e `_redirects`. Depois da publicação, convém repetir no domínio público a sequência guia 18, Voltar e Avançar.
