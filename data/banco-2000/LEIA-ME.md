# Banco de questões — 2.000 questões

Extraído de `banco-completo.json` (produção nova, 2.289 questões).

## Como as 2.000 foram escolhidas

1. Removida a duplicata de enunciado detectada em auditoria: `rlm-121`
   (mantida `rlm-117`). Restaram 2.288.
2. Seleção proporcional por matéria, preservando a composição do banco.
   Dentro de cada matéria, tomadas as questões de menor id.

## Validação

- 2.000 ids únicos, nenhum duplicado
- Zero enunciados duplicados
- Nenhum campo obrigatório ausente; nenhum gabarito fora das alternativas
- Níveis: 30,6% / 46,0% / 23,5% (meta do projeto: 30 / 45 / 25)
- Gabarito: A 383, B 394, C 419, D 386, E 418
- Formato: 1.944 múltipla escolha, 56 certo/errado
- 20 matérias, 169 temas
- `base_legal` preenchida em 468

## Schema (14 campos + `base_legal` opcional)

`id`, `materia`, `tema`, `assunto`, `enunciado`, `alternativas`, `gabarito`,
`justificativa`, `nivel` (1/2/3), `verbetes`, `banca_estilo`, `formato`,
`concursos_alvo`, `criado_em`

## Composição

| Prefixo | Qtd | Matéria |
|---|---:|---|
| `adg-` | 105 | Noções de Administração e Gestão |
| `atu-` | 105 | Atualidades e Realidade Brasileira |
| `bnc-` | 79 | Conhecimentos Bancários e Mercado Financeiro |
| `const-` | 105 | Direito Constitucional |
| `dadm-` | 105 | Direito Administrativo |
| `dhu-` | 79 | Direitos Humanos |
| `dpp-` | 131 | Direito Processual Penal |
| `est-` | 44 | Estatística Básica |
| `eti-` | 96 | Ética, Integridade e Administração Pública Federal |
| `geo-` | 48 | Geografia do Brasil |
| `inf-` | 105 | Noções de Informática |
| `led-` | 87 | Legislação Educacional |
| `lp-` | 217 | Língua Portuguesa |
| `lpe-` | 70 | Legislação Penal Especial |
| `mtf-` | 79 | Matemática e Matemática Financeira |
| `ped-` | 113 | Conhecimentos Pedagógicos |
| `pen-` | 129 | Direito Penal |
| `ppb-` | 70 | Políticas Públicas |
| `prev-` | 129 | Direito Previdenciário |
| `rlm-` | 104 | Raciocínio Lógico e Matemático |

## Conteúdo

```
banco-2000.json          as 2.000 em arquivo único
por-materia/             20 arquivos, um por prefixo
```

## Não incluído

As 289 questões restantes da produção nova, o legado (616, dos quais 276 em
JSON e o restante em markdown ou não recebido) e as 225 produzidas na sessão
de 01/09/2026, que usam schema diferente e têm redundância com matérias
existentes.
