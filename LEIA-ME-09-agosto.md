# LEIA-ME — Atualização semanal de 09/08/2026

Pacote de origem: `09deagosto.zip`. Construção a partir da base limpa, sem
releitura da saída como entrada.

---

## Decisões aplicadas

| # | Decisão | Estado |
|---|---|---|
| 1 | Sincronizar rotas de `guias-praticos` | aplicada |
| 2 | Reescrever o título do Guia 4 | aplicada |
| 3 | TEA: não mexer nas questões; registrar decisão e link processual | aplicada |
| 4 | Adotar o dispositivo oficial da decisão de 03/08 | aplicada |
| 5 | NT 2026.007 datada de 04/08 | aplicada |
| 6 | Selo nunca chega ao leitor final | aplicada |
| 7 | Balança para seções jurídicas | aplicada |

---

## 1. Sincronização — a divergência era bidirecional

Não era caso de trazer três rotas para frente. Cada lado tinha conteúdo mais
recente que o outro:

- **Grupo de 17 → guias-praticos:** copy dos portal-cards, ids `gdFrame` e
  `gdControls` com `hidden`, wrapper `gd-step-head`, referência à Res. CGIBS
  16/2026 e ao art. 112 do RIBS, e os itens `radar-021` e `radar-022`.
- **guias-praticos → grupo de 17:** `coverPhoto` e `coverAlt` do Guia 17 e o
  rótulo "Parte 2 — Ações nos Tribunais Superiores".

O arquivo `assets/guias-praticos/capas/guia-17-tea.webp` **existe** no pacote:
a capa estava correta em `guias-praticos` e ausente no grupo de 17. Uma
sincronização em sentido único teria apagado a capa.

**Um hunk foi preservado por ser funcional:** a lógica que abre a seção Guias
Práticos e exibe o menu, presente em `/`, `/guias-praticos` e nas duas rotas de
detalhe. Tem comentário explicativo no código.

`index.html` (a raiz) carregava a mesma defasagem e entrou na sincronização.

**Resultado: os quatro grupos de corpo viraram dois** — 17 rotas e 4 rotas,
diferindo apenas pelo hunk funcional preservado.

## 2. Guia 4 — título

De "que podem **barrar sua nota**" para "e o **cronograma de obrigatoriedade**".

## 3. TEA — questões intocadas

**Achado:** a varredura retornou **zero questões** sobre TEA, autismo, ADIs
7779/7790 ou alíquota zero de veículos, em 616. Não havia o que sinalizar no
banco. `questoes_verbetes.json` também não foi tocado.

Registro da decisão e acompanhamento processual no Guia 17 e no Contencioso:
ADI 7779 (`incidente=7155620`) e ADI 7790 (`incidente=7186439`).

## 4. Dispositivo oficial da decisão de 03/08

A ata substituiu redação que vinha de noticiário e estava materialmente errada:

| Antes (noticiário) | Agora (ata) |
|---|---|
| "declarou inconstitucionais os trechos" | julgou **parcialmente procedente**, com declaração parcial de nulidade e **redução de texto** |
| preliminares não registradas | ilegitimidade ativa afastada por maioria (vencido Zanin); deficiência na procuração afastada por maioria (vencido Mendonça) |
| "manteve o prazo de três anos" | **removido** — o dispositivo não alcança o art. 152 |
| dispositivos constitucionais não registrados | § 1º do art. 149 e § 1º do inciso IV do art. 150 declarados constitucionais |

Expressões retiradas da LC 214/2025, agora citadas literalmente: "severa ou
profunda" (art. 149, II, b), "de nível moderado ou grave" (art. 149, II, c) e
"grau moderado ou grave" (art. 150, § 1º). Relator: ministro Alexandre de
Moraes; presidência do ministro Edson Fachin.

## 5. NT 2026.007 — 04/08/2026

Data fixada; ressalva de divergência entre fontes removida.

## 6. Selo — controle interno

- Renderização removida: **0 ocorrências** de `.rad-selo` no DOM.
- **Saiu do índice de busca.** O texto indexado de `radar-001` a `radar-018`
  trazia "Selo: ..." desde antes desta rodada, e isso chegava ao leitor pela
  busca do portal. **0 ocorrências** em `busca_index.json`.
- O campo permanece nos 26 cards do array como anotação de controle.

## 7. Balança nas seções jurídicas

Estendida ao Contencioso Tributário, além de Inovações Normativas. Registrada no
validador como marcador tipográfico aprovado, não como emoji.

---

# Rodada complementar — itens 1 a 5

## 1. Parágrafos soltos em Lacunas Normativas — corrigido

**Diagnóstico:** não era questão de seção colapsada. A caixa `.dn-method-note`
fechava cedo demais, e os parágrafos de atos de exercício ficavam como filhos
diretos de `#dn-sec-body`, fora de qualquer enquadramento visual.

O defeito é **da base**: já ocorria com a Resolução nº 9/2026. A rodada anterior
o amplificou ao inserir mais dois parágrafos no mesmo lugar.

**Correção:** o `</div>` de fechamento foi deslocado para depois do último
parágrafo. A caixa abre na posição 426 e fecha na 5176, com os três registros
dentro. Balanço global conferido: 995 aberturas, 995 fechamentos.

## 2 e 3. Inovações Normativas e Projetos de Lei — superfície clara

O sintoma em Projetos de Lei ("está claro, ao selecionar fica escuro") tinha
causa precisa: um bloco posterior já havia clareado os cartões, mas **não os
corpos expandidos**. `.pl-card-body`, `.inn-card-body`, `.rep-card-body` e
`.inn-field-val` permaneciam escuros e só apareciam ao abrir o cartão.

Bloco `#secoes-paleta-clara`, posterior na cascata, escopado pelo id do corpo de
cada seção, hexadecimal explícito. Cobre corpos expandidos, cartões, rótulos,
selos de status, botões, endereços e a tabela de reprodução.

| Seção | Contraste abaixo de 3:1, antes | depois |
|---|---|---|
| Inovações Normativas | 51 | **0** |
| Projetos de Lei | 11 | **0** |
| Imóveis | 52 | **0** |
| Contador de Prazos | (rodada anterior) | **0** |

## 4. Gráficos Técnicos

**Achado:** a seção **já era feita de cartões** — quinze `.rep-card` em acordeão
vertical, cada um com um gráfico Chart.js. Interpretei o pedido como passagem de
lista vertical para **grade de cartões**:
`grid-template-columns:repeat(auto-fit,minmax(320px,1fr))`, coluna única abaixo
de 760px. Se a intenção era outra, é ajuste de uma linha.

Verificado com stub de Chart.js: 15 cartões em grade, superfície branca,
`.rep-chart-outer` em `#f3f2f1`.

## 5. Imóveis

**Estrutura:** `#imv-sec-body` tem dois filhos — `#imoveis-decks` (55 mil
caracteres, deck com tema escuro próprio e 91 regras sobre variáveis locais) e
`.imv-viz` (os três cartões).

**Paleta:** em vez de reescrever 91 regras, as variáveis locais do deck foram
invertidas para a paleta clara.

**Os três cartões viraram seção:** régua superior azul `#1d70b8`, rótulo próprio
em monoespaçada, grade responsiva e abertura visual em relação ao deck.

**Nota editorial removida:** o subtítulo dizia que os modelos foram encaixados
ali "evitando duplicidade com a **aba residual**" — vocabulário de
reestruturação interna, visível ao leitor. Substituído por descrição do conteúdo.

---

## Paletas para escolha (item 2.1)

As imagens ficam com você. Três direções cromáticas para os cartões com foto, no
padrão dos cartões da página principal. Nenhuma foi aplicada — a atual é a **A**.

**A — Institucional (em uso hoje)**
Superfície `#ffffff` · borda `#b1b4b6` · texto `#0b0c0c` · secundário `#505a5f`
· acento `#1d70b8` · acento forte `#003078`.
Vocabulário GOV.UK, já usado no Radar e no Glossário. Neutralidade máxima,
contraste alto. Fotos aparecem sem competição cromática.

**B — Institucional quente**
Superfície `#ffffff` · alternativa `#faf8f4` · borda `#c8c2b6` · texto `#0b0c0c`
· acento `#8a5a1e` · acento forte `#5c3a10`.
Papel levemente creme, acento em terracota sóbrio. Temperatura sem sair do
registro institucional; combina com fotografia de arquitetura e documento.

**C — Azul profundo com respiro**
Superfície `#ffffff` · alternativa `#eef3f8` · borda `#a8c7e0` · texto `#0b1622`
· acento `#12508f` · acento forte `#07284d`.
Mais saturada que a A, mantendo fundo branco. Hierarquia mais marcada entre
cartão e página, se os cartões com foto precisarem de moldura mais presente.

Especificação dos arquivos, em qualquer uma: `.webp`, 1440 × 810, tratamento
pré-renderizado no arquivo (não em CSS), no padrão das dezessete capas em
`/assets/guias-praticos/capas/`.

---

## Decisão em aberto: Imóveis para Guias Práticos

Você pediu para **considerar**. Claude não executou — é mudança de arquitetura de
rota.

**A favor.** O `#imoveis-decks` já é, na prática, um deck de guias: usa a mesma
maquinaria `gd-*` dos Guias Práticos (`gd-slide`, `gd-picker`, `gd-track`,
`gd-nav`). Migrar concentraria a manutenção em um só lugar, e o Guia 18 herdaria
capa, navegação e o padrão de passos.

**Contra.** São 55 mil caracteres — viraria o maior guia do conjunto, várias
vezes o Guia 17. E `/imoveis` é rota pública indexada: exige entrada em
`_redirects` e revisão do `busca_index.json`, que hoje aponta itens para
`/imoveis`.

**Caminho intermediário:** manter a rota `/imoveis` e converter o deck em Guia 18
dentro do array `GUIAS`, com `/imoveis` redirecionando para
`/guias-praticos/imoveis`. Preserva o endereço público e unifica a manutenção.

Nenhum dos três caminhos foi iniciado.

---

## Blocos 1 a 3 da atualização semanal

**Radar.** Quatro itens novos (`radar-023` a `radar-026`). Cabeçalho em
**09/08/26**. `radar-019` e `radar-020` receberam `fonteUrl` para os PDFs
oficiais das Resoluções nº 13 e nº 16, conferidos na íntegra. `radar-021`
reescrito a partir do PDF da Resolução nº 17.

**Correção factual:** o card `radar-021` afirmava que a página do CGIBS saltava
da Resolução nº 13 para a nº 16. As de nº 14 e nº 15, ambas de 29/07/2026,
constam do repositório. A afirmação foi retirada.

**Legislativo.** Guia 4, Guia 17, Contencioso, Documentos Fiscais, Contador de
Prazos (marco 13 complementado; marcos `1307` e `1308` novos), Lacunas
Normativas, Glossário (verbete novo, 135 → 136).

**Changelog.** Sete entradas de 09/08/2026, em tom de resultado.

**Índice de busca.** 697 → 706 itens. Os cards `radar-019` a `radar-022` nunca
haviam sido indexados. Texto bruto de questões continua fora.

---

## Revisão de notas editoriais

| Onde | Antes | Agora |
|---|---|---|
| Seção Atualizações | kicker "Bastidor editorial" | "Registro de alterações" |
| Índice de busca | "bastidores editorial leia-me changelog" | vocabulário institucional |
| `radar-017` e `radar-009` | "**nesta apuração**" | frase encerrada no fato |
| `radar-016` | "até o **fechamento desta apuração**" | frase encerrada no fato |
| `radar-021` | "ainda não foi conferido… **o registro deste card** limita-se a…" | conteúdo do ato |
| Contencioso | "**O card apenas registra** a controvérsia" | descrição do decidido |
| Guia 17 e Guia 4 | "até esta atualização" | "não há nova data de ativação divulgada" |
| Imóveis | "evitando duplicidade com a **aba residual**" | descrição do conteúdo |

**Mantidos por serem sinalização ao leitor:** `[PENDENTE]`, `[A CONFIRMAR]`,
`[SEM CONFIRMAÇÃO]`, e "relato de bastidor" em `radar-016`, que qualifica a
**fonte do fato** no CG-IBS, não o processo editorial do portal.

---

## Validação

| Checagem | Resultado |
|---|---|
| Parse `lxml` | 38 rotas, sem erro |
| Balanço de `<div>` | 38 rotas, delta idêntico à base |
| `node --check` inline | 285 scripts, sem erro |
| JSON-LD | 28 blocos válidos; `jobTitle` = "Auditor Fiscal" |
| MD5 do corpo | 2 grupos (17 + 4), convergidos |
| Termos proibidos, emojis | nada introduzido |
| Contraste, 5 seções | **0** abaixo de 3:1 |

Testes funcionais em jsdom: 26 cards no Radar, 0 selos renderizados, 15 cartões
de Gráficos Técnicos em grade, 136 verbetes, 3 links processuais.

**Falsos positivos triados:** "Serra" é Serra do Tiracambu e Serra da Menina na
página de geografia; "Claude" é Claude d'Abbeville, missionário de 1614, em
crédito de imagem. O validador compara contra a base e só acusa o que a rodada
introduzir.

---

## Pendências

1. **Banco de questões.** Sem questões de TEA hoje. O verbete novo segue
   candidato a vinculação.
2. **Acórdão das ADIs 7779 e 7790.** A fundamentação integral depende da
   publicação; o dispositivo já está registrado.
3. **Ativação das validações de rejeição.** Sem data divulgada. Sinalizado no
   marco `1307`, na caixa de Documentos Fiscais e no `pend` do Guia 4.
4. **Cronograma dos ambientes e programa de conformidade de 2026.** Em aberto.
5. **Imagens dos cartões e escolha de paleta.** Aguardando sua decisão.
6. **Migração de Imóveis para Guias Práticos.** Aguardando sua decisão.
7. **Regressão de propagação.** A defasagem sincronizada indica que uma rodada
   anterior reconstruiu o grupo de 17 a partir de base anterior à rodada do Guia
   TEA. Com os grupos reduzidos a dois, o risco cai; convém que toda propagação
   futura parta do último pacote entregue.

---

## Fontes primárias lidas na íntegra

- Ata de julgamento do Plenário do STF de 03/08/2026 — ADIs 7779 e 7790.
- Ato Técnico Conjunto RFB/CGIBS nº 1, de 31/07/2026 — PDF assinado, CGIBS.
- Resoluções CGIBS nº 17, nº 16 e nº 13 de 2026 — PDFs, CGIBS.
- Comunicado conjunto RFB/CGIBS de 06/08/2026 — portal do CGIBS.

**Achado de leitura:** o Ato Técnico Conjunto nº 1 **não** contém o adiamento.
Ele aprova e ratifica documentação técnica; o deslocamento das validações está
nas notas técnicas aprovadas. A redação do site foi construída sobre essa
distinção.

---

# Rodada complementar — Cards de Estudo TCE/MA

## Três rotas ocultas, uma por conjunto

Cada conjunto tem endereço próprio e independente. Nenhuma página lista as
outras, e nenhuma faz referência às demais matérias.

| Conjunto | Endereço | Cards |
|---|---|---|
| Direito Administrativo | `/educacional/cards/kczo5lp92s9dfxne8iubpqyg/` | 69 |
| Competências Digitais | `/educacional/cards/qyppmd6ip008dvicbj2baz5m/` | 60 |
| Português | `/educacional/cards/za1r0sjw0uxs0me1wvxd468c/` | 38 |

Todas seguem o padrão das rotas ocultas já existentes: diretório físico com
`index.html`, `noindex,nofollow,noarchive` no cabeçalho, e ausência do
`sitemap.xml`, do `robots.txt`, do `_redirects` e do `busca_index.json`.
Verificado: **zero ocorrências** dos três slugs em qualquer um desses arquivos.

Os slugs foram gerados com `secrets`, 24 caracteres alfanuméricos cada.

**A página única com abas foi removida.** Como cada conjunto passou a ter link
próprio, a barra de abas deixou de existir — e a altura que ela ocupava voltou
para o card:

| Tela | Com abas | Sem abas |
|---|---|---|
| iPhone SE (375×667) | 53% | **68%** |
| iPhone 14 (390×844) | 69% | **74%** |
| Android médio (360×780) | 66% | **73%** |
| Tablet (768×1024) | 48% | **56%** |

As três páginas compartilham as imagens em `/assets/cards-tce/`, sem duplicação
de arquivo.

## O que foi incorporado

| Matéria | Cards |
|---|---|
| Direito Administrativo | 69 |
| Competências Digitais (Informática) | 60 |
| Português | 38 |
| **Total** | **167** |

**Achado na extração:** os três pacotes usam a mesma nomenclatura
(`Card_01.jpg` … `Card_NN.jpg`). Descompactados no mesmo diretório, sobrescrevem
uns aos outros — restavam 69 dos 167. Cada pacote foi extraído em diretório
próprio e os arquivos passaram a viver em caminhos separados por matéria.

## Otimização das imagens

Os originais somam **51,6 MB** em JPEG 1080 × 1920. Convertidos para WebP com
qualidade 80 e método 6, passaram a **16,9 MB** — 33% do tamanho original.
A legibilidade do texto foi conferida por recorte ampliado antes de fechar a
conversão.

Caminho dos arquivos:

```
/assets/cards-tce/direito-administrativo/Card_NN.webp
/assets/cards-tce/informatica/Card_NN.webp
/assets/cards-tce/portugues/Card_NN.webp
```

## Padrão gráfico

Azul e branco do portal, em hexadecimal explícito, sem `var()` — mesma razão
documentada nas demais rotas.

- Cabeçalho `#003078` com filete `#ffb703`, como nos próprios cards
- Abas de matéria: contorno `#1d70b8`, preenchimento sólido quando ativa
- Setas circulares com contorno azul, preenchimento no hover
- Barra de progresso `#1d70b8` sobre `#f3f2f1`
- Foco visível em `#ffb703` com deslocamento, em todos os controles

## Navegação

- **Setas esquerda e direita** na tela, uma de cada lado do card
- **Teclado:** seta esquerda e direita; `Home` e `End` para extremos
- **Toque:** deslize horizontal, com limiar de 45 px e checagem de eixo para não
  disparar durante rolagem vertical
- Setas desabilitam nos extremos, em vez de circular — o contador deixa de
  mentir sobre a posição
- Pré-carregamento do card anterior e do seguinte a cada troca

**Apenas dois botões, como pedido:** "Aleatório" e "Recomeçar". O aleatório
sorteia dentro da matéria corrente e nunca repete o card em exibição.

## Verificação

| Checagem | Resultado |
|---|---|
| Parse `lxml` | 41 rotas (as 38 anteriores + as três novas), sem erro |
| `node --check` | 288 scripts, sem erro |
| Balanço de `<div>` | equilibrado |
| Emojis, menções indevidas, `var()` | zero |
| Arquivos referenciados x existentes | 167 de 167, **zero ausentes** |
| Slugs em sitemap, robots, redirects, índice | **zero ocorrências** |

Teste funcional em jsdom nas três rotas: avanço e retorno, desabilitação nos
extremos, "Recomeçar" ao primeiro card, "Aleatório" trocando de fato, navegação
por `ArrowRight`, `ArrowLeft`, `Home` e `End`, e isolamento — nenhuma página
referencia a pasta de outra matéria.

## Regra mobile-first

O guia foi refeito com a tela como grade de altura total (`100dvh`), em que o
card ocupa o espaço restante — sem alturas calculadas na mão. Medições reais em
Chromium, em cinco tamanhos:

| Tela | Card | Área | Estouro horizontal | Alvos < 44px |
|---|---|---|---|---|
| iPhone SE (375×667) | 310×549 | 68% | não | nenhum |
| iPhone 14 (390×844) | 371×658 | 74% | não | nenhum |
| Android médio (360×780) | 341×604 | 73% | não | nenhum |
| Tablet (768×1024) | 499×886 | 56% | não | nenhum |
| Desktop (1440×900) | 416×738 | 24% | não | nenhum |

Números idênticos nas três rotas, medidos separadamente em cada uma.

Três defeitos foram encontrados **durante a medição**, não por inspeção do
código:

1. **Setas laterais custavam 30% da área do card.** Passaram para a barra de
   controles, flanqueando os botões.
2. **Estouro horizontal no iPhone SE:** o `width:max-content` das abas vazava
   para a grade do `body`, alargando a página inteira para 470px. Resolvido com
   `grid-template-columns:minmax(0,1fr)`.
3. **Setas sobrepostas cobriam o texto do card.** Constatado por captura de
   tela, não pelas métricas — nenhum número acusava o problema.

Outras decisões: abas em rolagem horizontal, sem quebra de linha; alvos de toque
em 44px, inclusive em telas baixas, ao custo de 2 pontos percentuais de área;
`env(safe-area-inset-*)` para entalhe e barra inferior; `touch-action:pan-y` e
`overscroll-behavior:none` para o deslize não brigar com a rolagem; e blocos
específicos para telas baixas e para paisagem.

## Auditoria mobile do restante do site

- **Meta viewport:** presente em todas as rotas com conteúdo. Três arquivos não a
  têm — `tce-ma/`, `tce-ma/geografia/` e a rota longa do TCE — mas são apenas
  stubs de redirecionamento, sem conteúdo visível. Nada a corrigir.
- **Larguras fixas:** quatro elementos têm largura mínima acima de 380px
  (`.inn-repro-table`, `.dfe-mockup-outer svg` e as duas `table.gd-table`). Todos
  já vivem dentro de wrapper com `overflow-x:auto`, então rolam no próprio
  container em vez de estourar a página.
- **Grades introduzidas nesta entrega:** a de Gráficos Técnicos e a dos cartões
  de Imóveis colapsam para coluna única abaixo de 760px.

## Observação para uma próxima rodada

Os cards são imagens, e o texto dentro deles não é pesquisável nem acessível a
leitor de tela — o `alt` traz apenas matéria e número. Extrair os títulos por
OCR permitiria um índice navegável por assunto e um `alt` descritivo, mas
exigiria conferência humana card a card antes de publicar, e por isso não foi
feito aqui.

---

# Rodada complementar — sinal de engajamento nos cards

## O que foi pedido

A cada 5 cards acessados, registrar um sinal equivalente a uma nova visita,
sem impacto na UX, sem backend e sem custo de Netlify.

## Como foi resolvido

Reaproveitado o mesmo serviço que já sustenta o contador de visitas do
portal — **abacus.jasoncameron.dev**, gratuito, sem chave de API, sem conta.
Antes de reutilizá-lo, confirmei o contrato exato do serviço: `GET
/hit/:namespace/:key` incrementa e devolve o valor; `GET /get/:namespace/:key`
apenas lê, sem incrementar. Isso é o que já sustenta o contador de visitas do
portal (`cronos/contador-visitas.js`), então o comportamento é conhecido, não
suposto.

Cada uma das três rotas de cards ganhou uma chave própria, para você conseguir
distinguir de onde vem o sinal:

| Matéria | Chave |
|---|---|
| Direito Administrativo | `cards-direito-administrativo-5x` |
| Competências Digitais | `cards-informatica-5x` |
| Português | `cards-portugues-5x` |

Namespace: `prazosdareforma.com.br`, o mesmo do contador de visitas existente —
não cria domínio novo, só chaves novas dentro do que já está em uso.

## Onde consultar os números

Sem backend e sem interface: abra qualquer uma destas URLs no navegador —
retornam um JSON simples e **não incrementam** o contador ao serem abertas
(usam `/get`, não `/hit`):

```
https://abacus.jasoncameron.dev/get/prazosdareforma.com.br/cards-direito-administrativo-5x
https://abacus.jasoncameron.dev/get/prazosdareforma.com.br/cards-informatica-5x
https://abacus.jasoncameron.dev/get/prazosdareforma.com.br/cards-portugues-5x
```

Cada uma devolve algo como `{"value": 7}` — 7 é o número de vezes que alguém
completou um bloco de 5 cards naquela matéria. Multiplicando por 5, dá uma
estimativa de cards efetivamente vistos ali.

## Como funciona, tecnicamente

- Cada troca de card (seta, teclado ou deslize) incrementa um contador em
  memória, só daquela sessão de página.
- A cada 5ª troca, dispara **uma** chamada `fetch` para a URL de `/hit/…`,
  com `keepalive:true` — a chamada sobrevive mesmo que a pessoa feche a aba
  no instante seguinte.
- A chamada **não é esperada por nada**: não há `await`, a resposta não é lida,
  não há indicador visual, e qualquer falha cai num `catch` vazio. Card 5, 10,
  15… disparam; os outros não tocam em rede nenhuma.

## Verificação de que não impacta a UX

Feita em três camadas, a mais rigorosa em Chromium real via Playwright, não
apenas por leitura do código:

1. **Disparo exato.** Simulei 15 trocas de card com `fetch` interceptado: uma
   chamada no card 5, uma no card 10, uma no card 15 — nunca nos demais.
2. **Falha total do serviço não aparece em lugar nenhum.** Com o domínio do
   Abacus **bloqueado no nível de rede** (não apenas mockado — a requisição é
   abortada de verdade pelo navegador), naveguei por 9 cards seguidos: zero
   texto de erro na página, zero mudança visual, e o contador de card seguiu
   correto o tempo todo.
3. **Latência não trava o clique.** Com o `fetch` respondendo propositalmente
   em 2 segundos, medi o tempo entre um clique e a troca de imagem: 1 ms. O
   clique seguinte não espera o anterior terminar.

Comparação de tempo de clique-até-troca-de-card, serviço bloqueado vs.
respondendo normalmente — ambos na casa de 40 a 230ms, sem diferença
atribuível ao beacon:

| Cenário | Tempos por clique (ms) | Erros visíveis na página |
|---|---|---|
| Serviço bloqueado | 139, 73, 162, 149, 226, 61, 37, 93, 91 | nenhum |
| Serviço normal | 206, 77, 136, 76, 66, 58, 167, 71, 117 | nenhum |

**Uma ressalva honesta:** com o domínio bloqueado de propósito, o **DevTools do
próprio Chrome** registra `Failed to load resource` no console — isso é
logging nativo do navegador para qualquer requisição de rede que falhe (o
mesmo aconteceria com uma imagem quebrada ou um bloqueador de anúncios), não é
gerado pelo código do site, e não aparece em lugar nenhum da página para quem
não abrir o console do desenvolvedor.

## Limite de honestidade sobre a métrica

O Abacus não distingue pessoas, sessões ou dispositivos — é um contador cego,
igual ao que já roda no rodapé do site. Um mesmo visitante que veja 15 cards
gera 3 hits; três visitantes que vejam 5 cards cada também geram 3 hits. É
sinal de **volume de engajamento**, não de visitantes únicos. Para o que você
descreveu — verificar quem está entrando onde, sem backend — é a granularidade
que esse tipo de serviço permite.

---

# Rodada complementar — sinal de engajamento nas demais rotas

## Pergunta que originou esta rodada

Você perguntou se o sinal de engajamento também estava nos mapas mentais do
TCE e nos 50 cards de Direito Constitucional. Resposta então: não em nenhuma
das duas — e nos 50 cards havia algo pior do que ausência.

## Achado: os 50 cards já tinham um mecanismo a cada 5, mas ele recarregava a página

```js
if(n2>=5){
  setNavCount(0);
  var u=new URL(location.href);
  u.searchParams.set('c', String(idx+1));
  location.href = u.toString();   // recarrega a página inteira
  return;
}
```

De uma sessão anterior, essa rota já contava navegações e, na 5ª, fazia
`location.href = ...` — um recarregamento completo da página, com a tela
piscando e a posição de rolagem podendo mudar. Funcionava como sinal, mas era
o oposto de "mínimo impacto na UX".

## O que foi aplicado, uma abordagem por formato

Você pediu "mínimo impacto" nos três lugares, mas os três têm mecânicas de
navegação diferentes, então cada solução seguiu a lógica própria do formato:

**1. 50 Cards de Direito Constitucional** — o `location.href` foi substituído
pelo mesmo `fetch` silencioso dos três conjuntos de cards já entregues. Chave:
`cards-constitucional-5x`. O resto da função `show()` — troca de imagem,
contador, miniaturas — ficou intacto.

**2. Mapas mentais do TCE** — é página única de rolagem, sem botões de
"próximo". Não existe "card acessado" no sentido dos outros formatos. Tratei
"mapa que entrou na tela" como o evento equivalente, usando
`IntersectionObserver` com threshold de 50%: passivo por natureza — não roda a
cada pixel de scroll, só notifica quando um mapa cruza a metade da tela.
Dispara no 5º e no 10º mapa vistos (únicos múltiplos de 5 possíveis em dez
mapas). Chave: `mapas-tce-5x`.

**3. Slides de História e Geografia do Maranhão** — já tinha paginação própria
(`pintar()`/`ir()`), então segui exatamente o padrão dos cards: contador em
memória incrementado a cada troca, disparo a cada 5. Chave:
`slides-historia-geografia-5x`.

Todos os três usam o mesmo serviço já em produção no rodapé do site
(abacus.jasoncameron.dev), com chave própria — você consulta cada um assim:

```
https://abacus.jasoncameron.dev/get/prazosdareforma.com.br/cards-constitucional-5x
https://abacus.jasoncameron.dev/get/prazosdareforma.com.br/mapas-tce-5x
https://abacus.jasoncameron.dev/get/prazosdareforma.com.br/slides-historia-geografia-5x
```

## Verificação em Chromium real, não apenas leitura do código

| Rota | O que foi medido | Resultado |
|---|---|---|
| 50 cards | navegações de frame após o load (deveria ser 0 — nenhum reload) | **0** |
| 50 cards | hits em 12 avanços a partir do card 1 (espera-se 2: cards 5 e 10) | **2** |
| 50 cards | tempo do clique seguinte a um beacon deliberadamente lento (2 s) | **105,6 ms** |
| Mapas mentais | hits ao carregar a página, antes de rolar | **0** |
| Mapas mentais | hits após rolar a página inteira (espera-se 2: mapas 5 e 10) | **2** |
| Mapas mentais | erros de console durante a rolagem | **nenhum** |
| Slides | hits em 14 avanços a partir do slide 1 (espera-se 3: slides 5, 10, 15) | **3** |
| Slides | tempo do clique seguinte a um beacon de 2 s | **57,2 ms** |

Em nenhum caso o tempo de resposta ao clique ou à rolagem chegou perto dos 2
segundos do beacon deliberadamente atrasado — a navegação nunca espera pela
rede.

## Validação estrutural

| Checagem | Resultado |
|---|---|
| Parse `lxml`, as três rotas | sem erro |
| Balanço de `<div>`, as três rotas | equilibrado |
| `node --check` em todos os scripts das três rotas | sem erro |
| Suíte completa (44 rotas físicas) | aprovada |

## Limite da mesma natureza já registrado para os outros três conjuntos

O Abacus é um contador cego: não distingue pessoas nem sessões. Um mesmo
visitante que role os dez mapas mentais gera 2 hits; dois visitantes que
rolem 5 mapas cada também geram 2 hits. É sinal de volume de engajamento, não
de visitantes únicos — mesma granularidade do contador do rodapé e dos três
conjuntos de cards já entregues.
