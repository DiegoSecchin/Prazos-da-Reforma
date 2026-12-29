# Respostas diretas da busca (Prazos da Reforma)

Esta pasta guarda as perguntas e respostas prontas da busca do site principal. Não há inteligência artificial em tempo de execução, não há chamada a serviço externo e a busca não coleta nem envia o que a pessoa digita. O navegador baixa `indice.json` só quando a pessoa clica no campo de busca pela primeira vez.

## O que cada pasta tem

- `fonte/`: os arquivos de perguntas, um por categoria (`01-vigencia-e-cronograma.txt`, `02-ibs.txt` e assim por diante). É aqui que se trabalha. `modelo.txt` mostra um item em branco e `sinonimos.txt` guarda sinônimos e siglas. `10-perguntas-do-dia-a-dia.txt` reúne as perguntas em linguagem comum, mantidas à mão. O `09-calculadora-e-produtos.txt` é gerado por `ferramentas/gerar_perguntas_calculadora.js`: o que for escrito direto nele se perde na próxima geração, e os temas que já têm resposta à mão ficam na lista `MANUAIS` do gerador.
- `12` a `14` são gerados por `ferramentas/gerar_perguntas_dados.py` e `16-produtos.txt` (códigos, termos da calculadora, prazos da planilha e produtos da calculadora; precisa de `openpyxl` e `node`). `15-google.txt` é mantido à mão, a partir dos termos do Search Console. O motor dá preferência às respostas escritas à mão.
- `11-glossario.txt` é gerado por `ferramentas/gerar_perguntas_glossario.py` a partir dos verbetes do glossário. Rode o gerador sempre que o glossário mudar.
- `ferramentas/`: `validar.py` confere os arquivos e `gerar_indice.py` cria o `indice.json`. Precisam de Python 3, sem instalar nada.
- `motor.js`: o motor de busca que roda no navegador. Normalmente não se mexe nele.
- `indice.json`: gerado. Não editar à mão.
- `testes/`: consultas de teste e resultados da calibração.

## Como acrescentar uma pergunta

1. Abra o arquivo da categoria em `fonte/` e copie um item de `modelo.txt` no fim, depois de uma linha com `---`.
2. Preencha todos os campos. A resposta só pode afirmar o que a página do site afirma. Não preencha item sem fonte.
3. Dado pendente ou proposta deve aparecer como tal na resposta e no campo `estado`. Valores aceitos: `confirmado`, `pendente`, `proposta`, `sem confirmacao`.
4. Em `pagina` e `ancora`, aponte o trecho do site onde a informação aparece. O validador confere se a página e a âncora existem no pacote.
5. Rode, na pasta `busca-respostas/ferramentas`: `python validar.py` e, se não houver erro, `python gerar_indice.py`. Depois publique o pacote.

## O que o validador barra

Campo obrigatório vazio, item sem base legal ou sem página, link ou âncora que não existe no pacote, pergunta duplicada (inclusive entre variações), id repetido, estado ou categoria inválidos, menos de 3 ou mais de 8 variações, pergunta relacionada inexistente e data inválida. Ele apenas alerta, sem bloquear, quando `revisar-em` venceu, quando um número da resposta não aparece na página citada e quando a resposta curta passa de 480 caracteres.

## Como o motor decide

Ele compara a pergunta digitada com as perguntas e variações de cada item (sem acento, sem diferença de maiúscula, com sinônimos, siglas e correção de erro de digitação), pontua por relevância e pelo tipo de pergunta (quando, quanto, quem, o que é, prazo, como). Só responde quando a confiança é alta: todas as palavras importantes precisam aparecer, a sigla ou o ano citado precisa estar no item e não pode haver empate com outro item. Na dúvida não responde, e a busca comum do site continua como está.

Quando a pontuação não encontra resposta, o motor tenta o campo opcional `gatilhos`, usado nas perguntas do dia a dia. Formato: `assunto + intenção ? opcionais @quem`, com regras alternativas separadas por `;`. Cada grupo antes do `?` precisa aparecer, nenhuma outra palavra pode sobrar (além da lista neutra do `motor.js`) e só um item pode atender. Perguntas de quando, quanto, quem ou prazo exigem a marca `@`.

## Regras fixas

Zero invenção. Fonte primária. Sem emoji. Sem travessão como pausa. Prazos com a regra B1 do Contador de Prazos. Nas checagens no navegador, use `?sem-contagem=1`.
