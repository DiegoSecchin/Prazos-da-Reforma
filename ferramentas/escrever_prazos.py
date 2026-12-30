# -*- coding: utf-8 -*-
"""Escreve a lista de prazos no HTML do Contador a partir de contador-de-prazos/prazos.js.

Rode depois de mudar um prazo:  python3 ferramentas/escrever_prazos.py
Só confere, sem gravar:         python3 ferramentas/escrever_prazos.py --conferir

A lista escrita fica em "Todos os prazos em lista", abaixo dos cards, e serve também aos buscadores
e a quem abre a página sem JavaScript. O título de cada prazo vem de o-que-fazer.json.
Python 3, sem instalar nada."""
import datetime, html, json, os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DADOS = os.path.join(RAIZ, 'contador-de-prazos', 'prazos.js')
PAGINA = os.path.join(RAIZ, 'contador-de-prazos', 'index.html')
TITULOS = os.path.join(RAIZ, 'contador-de-prazos', 'o-que-fazer.json')
INICIO, FIM = '<!-- lista de prazos -->', '<!-- fim da lista de prazos -->'
MESES = 'Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro'.split()


def vetor(texto, nome):
    """Devolve o texto do vetor ou objeto literal `nome`, do colchete inicial ao final."""
    m = re.search(r'\bvar ' + nome + r'\s*=\s*([\[{])', texto)
    if not m:
        return None
    i = j = m.end() - 1
    nivel, aspas = 0, None
    while j < len(texto):
        c = texto[j]
        if aspas:
            if c == '\\':
                j += 1
            elif c == aspas:
                aspas = None
        elif c in '"\'`':
            aspas = c
        elif c in '[{':
            nivel += 1
        elif c in ']}':
            nivel -= 1
            if nivel == 0:
                return texto[i:j + 1]
        j += 1
    return None


def prazos(texto):
    """Lista de prazos (vetor M) como dicionários, com a data em AAAA-MM-DD, em ordem de data."""
    bruto = vetor(texto, 'M')
    bruto = re.sub(r'new Date\((\d+),\s*(\d+),\s*(\d+)\)',
                   lambda m: '"%04d-%02d-%02d"' % (int(m.group(1)), int(m.group(2)) + 1, int(m.group(3))), bruto)
    return sorted(json.loads(bruto), key=lambda p: p['date'])


def categorias(texto):
    c = {}
    for m in re.finditer(r"(\w+):\s*\{label:'([^']*)'[^}]*bd:'([^']*)'\}", vetor(texto, 'CAT')):
        c[m.group(1)] = (m.group(2), m.group(3))
    return c


def e(t):
    return html.escape(str(t), quote=False)


def base_legal(base):
    m = re.search(r'https?://[^\s<>"]+', base)
    if not m:
        return e(base)
    url = re.sub(r'[).,;]+$', '', m.group(0))
    txt = re.sub(r'[\s:;,]+$', '', base[:m.start()] + base[m.end():]).strip()
    return (e(txt) + ' · ' if txt else '') + '<a class="v17-fonte" href="%s" target="_blank" rel="noopener noreferrer">Fonte oficial</a>' % html.escape(url)


def cartao(p, cats, titulos):
    selos = [e(cats[p['cat']][0])]
    if p.get('pending'):
        selos.append('Regulamentação pendente')
    if p.get('recurring'):
        selos.append('Recorrente')
    leia = p.get('leia')
    ano, mes, dia = p['date'].split('-')
    return ('<article class="ct-item" id="cdn-%d"><p class="ct-meta"><time datetime="%s">%s/%s/%s</time> · %s</p><h4>%s</h4><p>%s</p>'
            '<p class="ct-obs">%s</p><p class="ct-base">%s%s</p><a href="/contador-de-prazos/o-que-fazer/%d/">O que fazer?</a></article>') % (
        p['id'], p['date'], dia, mes, ano, ' · '.join(selos), e(titulos.get(p['id'], p['ident'])), e(p['ementa']), e(p['obs']), base_legal(p['base']),
        ' · <a class="v17-fonte" href="%s">%s</a>' % (html.escape(leia['url']), e(leia['texto'])) if leia else '', p['id'])


def lista(itens, cats, titulos):
    saida, anterior = [], None
    for p in itens:
        ano, mes, _ = p['date'].split('-')
        if (ano, mes) != anterior:
            saida.append('<h3>%s de %s</h3>' % (MESES[int(mes) - 1], ano))
            anterior = (ano, mes)
        saida.append(cartao(p, cats, titulos))
    return '\n'.join(saida)


def trecho(texto_js, corte):
    todos, cats = prazos(texto_js), categorias(texto_js)
    futuros = [p for p in todos if p['date'] >= corte]
    passados = [p for p in todos if p['date'] < corte]
    with open(TITULOS, encoding='utf-8') as f:
        titulos = {r['id']: r['titulo'] for r in json.load(f)}
    return ('%s\n<div id="list" data-corte="%s">\n%s\n</div>\n<div id="list-passados">\n'
            '<h2>Datas anteriores a %s</h2>\n%s\n</div>\n%s') % (
        INICIO, corte, lista(futuros, cats, titulos), "/".join(reversed(corte.split("-"))), lista(passados, cats, titulos), FIM)


def atual(pagina):
    i, j = pagina.index(INICIO), pagina.index(FIM) + len(FIM)
    return i, j, re.search(r'id="list" data-corte="([\d-]+)"', pagina[i:j]).group(1)


def conferir():
    """True quando a lista escrita no HTML é a que os dados geram, na mesma data de corte."""
    pagina = open(PAGINA, encoding='utf-8').read()
    i, j, corte = atual(pagina)
    return pagina[i:j] == trecho(open(DADOS, encoding='utf-8').read(), corte)


def main():
    if '--conferir' in sys.argv:
        ok = conferir()
        print('Lista do Contador igual aos dados.' if ok else 'ERRO: a lista escrita difere de prazos.js. Rode: python3 ferramentas/escrever_prazos.py')
        sys.exit(0 if ok else 1)
    pagina = open(PAGINA, encoding='utf-8').read()
    i, j, _ = atual(pagina)
    hoje = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).date().isoformat()
    nova = pagina[:i] + trecho(open(DADOS, encoding='utf-8').read(), hoje) + pagina[j:]
    with open(PAGINA, 'w', encoding='utf-8', newline='\n') as f:
        f.write(nova)
    print('Lista escrita em contador-de-prazos/index.html (%d prazos).' % len(prazos(open(DADOS, encoding='utf-8').read())))


if __name__ == '__main__':
    main()
