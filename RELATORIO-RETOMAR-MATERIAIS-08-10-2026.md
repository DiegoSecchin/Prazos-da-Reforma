# Lista do acesso Retomar estudo em arquivo único: rodada de 8 de outubro de 2026

Pacote `prazosdareforma-08out2026-v2.zip`, gerado a partir de `prazosdareforma-08out2026-v1.zip` (SHA-256 `617c6a0e056c4c1664bbeafa47b6d8d262b65d8254ed94753eabe4de5f0a793f`) em cópia isolada. O ZIP de entrada não veio anexado à mensagem; a base usada foi a cópia entregue na rodada anterior, com o mesmo SHA-256 informado no relatório dela. Nenhuma publicação foi feita.

## Inventário

24 arquivos contêm o contêiner `#retomar-estudo` e, logo depois, o script inline com `MATERIAIS`, um por arquivo: os 23 shells e a 24ª cópia, `questoes-de-concurso/reforma-tributaria.html`, que segue no pacote apesar do redirecionamento e foi atualizada do mesmo modo. Dois arquivos do TCE-MA (`educacional/concursos/tce-ma/edital/` e `historia/`) trazem a palavra "MATERIAIS" no texto do edital, sem relação com o acesso.

## Prova de igualdade

O script do acesso era idêntico byte a byte nos 24 arquivos, e a lista extraída e normalizada é uma só: 5 materiais, 83 capítulos (20, 20, 18 e 25) e 15 conceitos, com os nomes da tabela da rodada de 06/10 (Contabilidade Geral, Controle Externo, Direito Civil · Parte Geral, Direito Penal e Raciocínio Lógico e Matemático) e as faixas `capitulo-01` a `capitulo-NN` e `conceito-1` a `conceito-15`. O objeto do arquivo novo é igual à lista retirada.

## O que mudou

- Novo `/assets/retomar-estudo-materiais.js`: somente a definição `window.PRAZO_MATERIAIS`, sem lógica, armazenamento, rede, emoji ou travessão.
- Em cada uma das 24 homes, três substituições mínimas no trecho do acesso:
  1. `<script src="/assets/retomar-estudo-materiais.js"></script>` logo antes do script do acesso, sem `defer` nem `async`;
  2. as linhas da lista viraram `var MATERIAIS=window.PRAZO_MATERIAIS;` e `if(!MATERIAIS||typeof MATERIAIS!=='object')return;`. Como o contêiner já nasce oculto, a falta do arquivo mantém o acesso oculto;
  3. o comentário que mandava atualizar `MATERIAIS` em todos os arquivos passou a apontar para o arquivo novo.
- Validação, montagem do link a partir da lista e inserção dos textos como texto seguem idênticas. Desfazer as três substituições reproduz cada original byte a byte.

## Arquivos

Alterados (24): as homes da raiz, de `atualizacoes/`, `calculadora/`, `calculadoraoficial/`, `cgibs/`, `contador-de-prazos/`, `contencioso-tributario/`, `delegacoes-normativas/`, `documentos-fiscais/`, `glossario/`, `guias-praticos/` e suas subpastas `elisao-e-evasao/`, `fcbf-relatorio/`, `nfs-e/`, `obrigacoes-acessorias/` e `simples-nacional/`, `imoveis/`, `inovacoes-normativas/`, `projetos-de-lei/`, `questoes/`, `radar-da-reforma/`, `repasses-fundos-transferencias/`, `tabelas-fiscais/` e `questoes-de-concurso/reforma-tributaria.html`.

Novos (2): `assets/retomar-estudo-materiais.js` e este relatório. Os outros 564 arquivos são idênticos ao pacote de entrada por SHA-256, inclusive `assets/revisao-normativa.css`, `assets/retomar-estudo.css`, `assets/retomar-estudo-registro.js`, os quatro livretos, o RLM, o `_redirects` e o Cronos. Dentro das homes, blocos `.rev-normativa`, navegação dos guias, Lacunas Normativas, cor dos guias e estrutura da home ficaram intactos.

## Validação

Ambiente: Chromium (Playwright), servidor local que imita o Netlify, rede externa bloqueada; base e entrega testadas nas mesmas condições.

| Verificação | Resultado |
|---|---|
| Cinco materiais | Registro feito por visita real (capítulos 7, 12, 18 e 25 e conceito 4); a home mostra material e ponto corretos e o clique abre o capítulo ou conceito gravado. Igual à base |
| Sequência | Direito Penal, Contabilidade Geral e RLM: vale o mais recente em cada passo |
| Sem progresso | Acesso oculto e sem espaço reservado; grade de cards na mesma posição da base em 4 variantes e 4 larguras (32 medições, com e sem acesso) |
| 32 casos inválidos | Todos ocultos, grade na mesma posição e nenhuma requisição ao domínio injetado, na base e na entrega |
| Armazenamento bloqueado | Home, livreto e RLM funcionam, acesso oculto, nenhum erro de JavaScript |
| Arquivo novo indisponível | Com falha de rede e com arquivo vazio: acesso oculto, grade na mesma posição, página funcionando e nenhum erro de JavaScript. Na falha de rede, o console traz só a mensagem de rede do próprio navegador sobre o arquivo bloqueado; com o arquivo vazio, nenhuma mensagem nova |
| CLS | 20 medições por versão, alternando base e entrega, sem outros processos: computador 0,0309 a 0,0390 na base e 0,0311 a 0,0486 na entrega; celular 0,0284 a 0,0443 na base e 0,0284 a 0,0443 na entrega. A única leitura acima da base (0,0486, computador, com acesso) veio do topo da página e do contador de visitas, os mesmos elementos que oscilam na base; o acesso não aparece entre as origens dos deslocamentos |
| Larguras de 320, 390, 768 e 1365 px | Sem rolagem horizontal e acesso dentro da tela |
| Teclado, axe-core e impressão | Tab após o carrossel alcança o link, com foco de 2 px; Enter abre o destino. axe-core sem violações. PDF da home com 5 páginas e sem o acesso. Igual à base |
| HTML renderizado do acesso | Idêntico à base nos 24 arquivos |
| Requisições | A única nova é `/assets/retomar-estudo-materiais.js`; o contador de visitas muda só o parâmetro aleatório da chamada |
| Código | `node --check` no script do acesso e no arquivo novo; scripts inline das homes idênticos entre si; JSON-LD válido |
| Links internos | 58 destinos únicos nas homes, nenhum quebrado; o único novo é o arquivo da lista |
| Pacote | `index.html` e `_redirects` na raiz, integridade conferida arquivo a arquivo |

Sem teste: outros navegadores, leitores de tela reais e o Netlify real.

## Ferramenta de conferência

Fica fora do pacote: `ferramentas/verificar-materiais.py` (Python 3, sem dependências).

1. Extrair o pacote em uma pasta.
2. Rodar `python3 verificar-materiais.py caminho/da/pasta`.
3. Código 0 indica nenhuma divergência; 1 lista as divergências; 2 indica arquivo ausente.

A lista guarda nome, pasta, tipo e quantidade de cada material. A ferramenta compara os capítulos (`data-chapter="true"`) e os conceitos do RLM com essas faixas, confere se cada título de capítulo começa pelo número que o acesso exige e compara os nomes com o catálogo e com o título de cada livreto. No pacote final, deu zero divergências. Em cópias temporárias, detectou capítulo retirado da lista, capítulo a mais na lista, título com número trocado, nome trocado e lista ausente.

## Fora desta rodada

- RLM: abrir direto por `#conceito-N` ainda não atualiza o progresso próprio da página (pendência registrada em 06/10).
- Nada das rodadas anteriores foi revertido ou corrigido, e nenhum problema novo foi encontrado.

## Publicação

Extrair o pacote e enviar ao Netlify a pasta que contém `index.html` e `_redirects`. Depois da publicação, convém abrir um capítulo de um livreto e conferir o acesso na página inicial.
