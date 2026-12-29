# Plataforma de Questões do Preparatório Geral — 1º de agosto de 2026

## O que foi entregue

A rota `/educacional/concursos/preparatorio-geral/questoes/` passa a concentrar todo o banco de questões do Preparatório Geral: 616 itens no formato Certo ou Errado, em onze matérias, com os dois modos de uso pedidos. Fora dela permanecem apenas os módulos exclusivos do TCE/MA — História do Maranhão, Geografia do Maranhão e Edital nº 1 —, que somam sessenta itens e não servem a outro concurso.

## Schema unificado

Cada item do banco tem sete campos:

- `id` — prefixo da matéria seguido de três dígitos, único em todo o banco
- `materia` — nome por extenso, com acentuação
- `assunto` — recorte temático dentro da matéria, usado no filtro do caderno livre
- `enunciado` — assertiva a ser julgada, texto corrido sem marcação
- `gabarito` — `C` ou `E`
- `comentario` — fundamentação revelada após a resposta
- `fonte` — referência legal, jurisprudencial ou técnica; string vazia quando a matéria não comporta base legal
- `nivel` — `básico`, `intermediário`, `avançado` ou `não classificado`

O campo `baseLegal` dos três bancos originais foi renomeado para `fonte`. A troca resolve Raciocínio Lógico e Língua Portuguesa, em que não há dispositivo legal a citar, sem obrigar a inventar um, e sem alterar o conteúdo dos bancos jurídicos.

Prefixos em uso: `dt` (Tributário), `da` (Administrativo), `dc` (Constitucional), `lt` (Legislação Tributária), `civ` (Civil), `emp` (Empresarial), `port` (Português), `rlm` (Raciocínio Lógico), `info` (Informática), `prev` (Previdenciário), `pen` (Penal).

## Composição final do banco

| Matéria | Itens | Básico | Intermediário | Avançado | Não classificado |
|---|---:|---:|---:|---:|---:|
| Direito Tributário | 70 | 26 | 30 | 14 | — |
| Direito Administrativo | 69 | — | — | — | 69 |
| Direito Constitucional | 69 | 28 | 27 | 14 | — |
| Legislação Tributária | 69 | 28 | 26 | 15 | — |
| Direito Civil | 69 | 27 | 29 | 13 | — |
| Direito Empresarial | 68 | 26 | 28 | 14 | — |
| Raciocínio Lógico | 60 | 20 | 20 | 20 | — |
| Informática | 60 | 17 | 40 | 3 | — |
| Direito Previdenciário | 30 | — | — | — | 30 |
| Direito Penal | 30 | — | — | — | 30 |
| Língua Portuguesa | 22 | 7 | 8 | 7 | — |
| **Total** | **616** | 179 | 178 | 100 | 129 |

Gabaritos: 333 Certo e 283 Errado. Nenhum id duplicado.

## Os dois modos

**Simulado por prova.** Um simulado é um registro com `slug`, `nome`, `desc` e `itens`, sendo `itens` uma lista de ids já existentes no banco. Nada é copiado: o simulado só aponta. Três estão configurados — Conhecimentos gerais do TCE/MA com 40 itens, Conhecimentos específicos com 60 e um Diagnóstico rápido com 30.

Os totais de 40 e 60 vêm do quadro de provas do Edital nº 1 – TCE/MA. **A distribuição interna por matéria não consta do edital** e foi fixada por Claude como repartição inicial, explicitamente editável; isso está declarado na descrição de cada simulado exibida ao usuário.

**Caderno livre.** O usuário marca uma ou mais matérias e, opcionalmente, restringe por assunto e por nível. Os seletores de assunto e nível se repopulam conforme as matérias marcadas, e a contagem de itens e de blocos é recalculada a cada mudança.

## Recarregamento a cada cinco questões

Implementado como paginação real, não como troca de DOM. Cada bloco é uma URL própria, e a passagem de bloco é um link comum, que dispara nova navegação e nova requisição ao contador do site.

O contador `counterapi.dev` não existia no molde visual usado como base e foi integrado nesta rota justamente para que o recarregamento cumpra sua finalidade. O disparo é o mesmo `/up` já usado nas demais rotas.

O progresso sobrevive ao recarregamento via `sessionStorage`. Ao iniciar um recorte, a ordem completa dos ids é sorteada uma única vez e gravada, junto com o mapa de respostas. Reloads subsequentes releem essa chave, de modo que a sequência não se altera, itens não se repetem entre blocos e o placar continua de onde parou. A chave é derivada dos parâmetros do recorte, o que permite manter cadernos distintos em paralelo sem interferência. Fechar a aba encerra a sessão. Nada trafega para servidor.

## Interface

Cada item traz enunciado, botões Certo e Errado, e, após a resposta, borda verde ou vermelha, rótulo de acerto ou erro com o gabarito, comentário e fonte quando houver. Os botões travam depois de respondidos. A barra superior mostra bloco atual, total de blocos, respondidas, acertos e erros. A passagem de bloco só é liberada com os cinco itens respondidos.

A tela final traz respondidas, acertos, erros, aproveitamento percentual e placar líquido no critério Cebraspe, em que cada erro anula um acerto. Havendo mais de uma matéria no recorte, acrescenta tabela de desempenho por matéria.

## Como criar um novo simulado nomeado

No script `gerar_rota.py`, acrescente uma entrada à lista `SIMULADOS`:

```python
{
  'slug': 'tce-ma-reta-final',
  'nome': 'Simulado TCE/MA — reta final',
  'desc': 'Descrição exibida ao usuário.',
  'comp': {'Direito Tributário': 20, 'Legislação Tributária': 20, 'Direito Civil': 10},
}
```

A chave `comp` declara quantos itens tirar de cada matéria; a montagem resolve isso em ids e aborta se a matéria não tiver itens suficientes. Para escolher itens específicos em vez de deixar a seleção automática, substitua `comp` por `itens` com a lista de ids. As validações garantem que todo id referenciado existe e que não há repetição dentro do simulado.

## Como acrescentar uma décima segunda matéria

Três passos. Primeiro, escolha um prefixo livre e produza os itens no schema de sete campos. Segundo, acrescente a fonte ao `normalizar.py` seguindo o padrão dos blocos existentes, ou entregue direto em JSON já normalizado. Terceiro, rode `normalizar.py`, `ingerir.py` e `gerar_rota.py` nessa ordem: a taxonomia de matérias, assuntos e níveis da tela inicial é derivada do banco, e nenhuma lista precisa ser editada à mão. Convém acrescentar a matéria à constante `ORDEM` do `ingerir.py`, que apenas define a ordem de exibição.

## Decisões editoriais que o autor deve revisar

**Reescrita dos enunciados de Raciocínio Lógico e Português.** O caderno de 67 itens chegou com enunciados e justificativas inflados por jargão pseudojurídico, a ponto de comprometer a leitura — há justificativa de quatrocentas palavras para explicar que 17 mais 6 é 23. Isso não corresponde ao padrão Cebraspe, que é conciso. Claude reescreveu os 67 itens preservando integralmente o conteúdo técnico, o gabarito e o nível declarado, mas enxugando a redação. Esta é a alteração mais significativa da entrega e é inteiramente reversível.

**Questão com dois gabaritos na origem.** O item sobre a bicondicional em disjunção, `(P bicondicional Q) ou R`, chegou declarando "Gabarito: Certo" no topo e concluindo "Gabarito: Errado" ao final da própria justificativa. A apuração correta é 2 linhas falsas, não 3, o que torna o item Errado. Foi assim registrado (`rlm-049`), e a contradição fica documentada aqui.

**Erro aritmético corrigido.** A justificativa dos anagramas de BANANA exibia "120 / 2 = 60", quando o cálculo é 720 dividido por 12. O resultado, 60, estava certo; a conta exibida, não. Corrigida em `rlm-042`.

**Nomenclatura ajustada.** Duas justificativas chamavam a equivalência da condicional de "silogismo disjuntivo" e invocavam "lógica paraconsistente" fora de contexto. Ambas as menções foram removidas sem alterar gabarito.

**Direito Civil para Controle Externo ficou fora.** O documento traz 50 cards, 20 mapas mentais e 30 questões, mas as questões são de múltipla escolha com cinco alternativas, schema incompatível com o banco Certo ou Errado. Converter exigiria descartar alternativas e reescrever comandos, o que seria autoria nova disfarçada de conversão; incorporar exigiria um segundo tipo de item na plataforma, mudança de arquitetura não solicitada. As justificativas do documento também contêm marcadores de geração no formato `[cite: 3, 4]`. Direito Civil segue com os 69 itens já validados.

**Direito Administrativo veio de OCR.** Os 69 itens foram extraídos por reconhecimento óptico dos cards em imagem, com a normalização aprovada pelo autor: algarismos romanos corrompidos, "CFI88" para "CF/88" e "8" para "§". Conforme combinado, a conferência de fundamento legal fica para a revisão geral futura. É a matéria com maior risco residual de imprecisão em citação de artigo.

**Níveis não atribuídos.** Direito Administrativo, Previdenciário e Penal entram com `não classificado`, 129 itens ao todo, porque as fontes não declaram dificuldade. O filtro de nível simplesmente não oferece opções nessas matérias, sem quebrar.

**Informática.** Aplicada a Variante 1 aprovada: frequência Muito Alta para básico, Alta e Média para intermediário, Ocasional para avançado. O nível avançado ficou com apenas 3 itens, o que torna o filtro pouco útil nessa matéria.

## Fora de escopo, confirmado

Nenhuma ligação com o Glossário e nenhum sistema de sugestão de verbete ao errar questão.

## Validação executada

Corpo compartilhado das demais rotas preservado: o grupo de 17 rotas com corpo byte-idêntico continua com 17 e o mesmo MD5. Apenas duas rotas mudaram, ambas intencionalmente — `/educacional/concursos/` ganhou o card da plataforma e `/educacional/concursos/preparatorio-geral/` teve os quatro simulados substituídos por chamadas. Parse lxml sem erro em todas as rotas; `<div>` balanceado em todas; JSON-LD válido em todas, com o nó `BreadcrumbList` acrescentado na rota nova e `jobTitle: "Auditor Fiscal"` preservado no nó Person. `node --check` sem erro nos scripts inline. Varredura de termos proibidos sem ocorrência — "Serra da" e "Serra do" na rota de Geografia são topônimos maranhenses, falso positivo do padrão. Nenhum emoji. Trinta testes funcionais em jsdom cobrindo os dois modos, feedback imediato, persistência entre reloads, ausência de repetição entre blocos, tela de resultado e recorte vazio: todos passaram.

`_redirects` e `sitemap.xml` receberam a nova rota. O índice de busca `cronos/busca_index.json` subiu de 685 para 697 itens, com um registro da plataforma e um por matéria. Os 616 enunciados não foram indexados, para não distorcer os pesos de campo do Fuse.js.
