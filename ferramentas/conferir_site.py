# -*- coding: utf-8 -*-
"""Confere o site antes de publicar. Termina com erro quando encontra:

1. trecho com data vencida, da lista "trechos-vencidos" de datas-oficiais.json;
2. data diferente da registrada em datas-oficiais.json nos guias, no Contador, em
   busca-respostas ou nas páginas vigiadas;
3. GUIAS, RADAR_DATA, M ou GLOSS_SITE diferentes entre a página inicial e as cópias, ou
   página própria (Contador, Split payment, Obrigações acessórias, Contencioso) diferente
   dos dados que as cópias mostram;
4. título repetido entre páginas do sitemap, canonical diferente de og:url ou endereço do
   sitemap sem arquivo;
5. página do sitemap com HTML acima de 1,8 MB;
6. prazo sem a página "O que fazer", ou página diferente de contador-de-prazos/o-que-fazer.json.

Uso, na pasta do site:  python3 ferramentas/conferir_site.py  (no Windows, python)
Python 3, sem instalar nada. Só lê os arquivos. Também roda sozinho no GitHub, em cada pull
request e em cada envio à main (.github/workflows/conferir.yml).

Mudou um prazo por ato novo? Troque a data em datas-oficiais.json e rode de novo: a lista de
erros mostra onde ela aparece no site."""
import html, json, os, re, sys

sys.dont_write_bytecode = True
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import escrever_prazos as lista_prazos
import gerar_o_que_fazer as o_que_fazer

RAIZ = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(AQUI)
SITE = 'https://prazosdareforma.com.br'
LIMITE = 1800000
VETORES = ('GUIAS', 'RADAR_DATA', 'M', 'GLOSS_SITE')
MESES = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split()
erros = []


def erro(onde, texto):
    erros.append((onde, texto))


def ler(caminho):
    with open(os.path.join(RAIZ, caminho), encoding='utf-8') as f:
        return f.read()


def existe(caminho):
    return os.path.isfile(os.path.join(RAIZ, caminho))


def brasileira(iso):
    a, m, d = iso.split('-')
    return ('1º' if d == '01' else d) + '/' + m + '/' + a


def formas(iso):
    """Expressão que aceita a data como 01/03/2027, 1º/03/2027, 1º/3/2027 ou 1º de março de 2027."""
    a, m, d = iso.split('-')
    dia = r'(?:0?1º?|1o)' if d == '01' else '0?' + str(int(d))
    return re.compile(r'(?<!\d)%s(?:/0?%d/%s|\s+de\s+%s(?:\s+de\s+%s)?)(?!\d)' % (dia, int(m), a, MESES[int(m) - 1], a))


def visivel(marcacao):
    """Texto que a pessoa lê, sem marcação e com espaço simples."""
    t = re.sub(r'(?s)<(script|style|svg)\b.*?</\1>', ' ', marcacao)
    t = html.unescape(re.sub(r'<[^>]+>', ' ', t)).replace('\xa0', ' ')
    return re.sub(r'\s+([.,;:!?)])', r'\1', re.sub(r'\s+', ' ', t)).strip()


def compacto(t):
    """Texto para procurar trechos: espaço simples e sem espaço entre itens de uma lista."""
    return re.sub(r'",\s*"', '","', re.sub(r'\s+', ' ', t))


def datas_do_texto(t):
    """Datas completas escritas num texto, em AAAA-MM-DD."""
    achadas = set()
    for d, m, a in re.findall(r'(?<!\d)(\d{1,2})º?/(\d{1,2})/(\d{4})(?!\d)', t):
        achadas.add('%s-%02d-%02d' % (a, int(m), int(d)))
    for d, m, a in re.findall(r'(?<!\d)(\d{1,2})º?\s+de\s+(%s)\s+de\s+(\d{4})' % '|'.join(MESES), t):
        achadas.add('%s-%02d-%02d' % (a, MESES.index(m) + 1, int(d)))
    return achadas


def redirecionadas():
    """Endereços que o servidor sempre desvia (regra com !). O arquivo deles não aparece para ninguém."""
    fora = set()
    if existe('_redirects'):
        for linha in ler('_redirects').splitlines():
            p = linha.split()
            if len(p) >= 3 and p[0].startswith('/') and p[-1].endswith('!'):
                fora.add(p[0].strip('/'))
    return fora


def endereco(caminho):
    return re.sub(r'(^|/)index\.html$', '', caminho).strip('/')


def arquivos(extensoes, fora):
    for pasta, subpastas, nomes in os.walk(RAIZ):
        subpastas[:] = sorted(s for s in subpastas if not s.startswith('.') and s not in ('ferramentas', 'node_modules'))
        for n in sorted(nomes):
            if n.endswith(extensoes):
                c = os.path.relpath(os.path.join(pasta, n), RAIZ).replace(os.sep, '/')
                if endereco(c) not in fora:
                    yield c


def objetos(texto):
    """Lê um vetor em que as chaves já estão entre aspas; aceita vírgula sobrando no fim."""
    return json.loads(re.sub(r',(\s*[\]}])', r'\1', texto))


# 1. Trechos vencidos -----------------------------------------------------------------------
def conferir_trechos(oficial, fora):
    trechos = [t if isinstance(t, dict) else {'texto': t} for t in oficial['trechos-vencidos']]
    for c in arquivos(('.html', '.js', '.json', '.txt', '.xml'), fora):
        bruto = ler(c)
        t = compacto(bruto)
        for x in trechos:
            procurado = compacto(x['texto'])
            vezes = t.count(procurado)
            if vezes and x.get('exceto-em'):
                vezes -= compacto(lista_prazos.vetor(bruto, x['exceto-em']) or '').count(procurado)
            if vezes:
                erro(c, 'trecho com data vencida: %s' % x['texto'])


# 2. Datas oficiais ---------------------------------------------------------------------------
def itens_de_respostas():
    itens = {}
    pasta = os.path.join(RAIZ, 'busca-respostas', 'fonte')
    for n in sorted(os.listdir(pasta)) if os.path.isdir(pasta) else []:
        if re.match(r'\d\d-.*\.txt$', n):
            for bloco in re.split(r'\n---\s*\n', ler('busca-respostas/fonte/' + n)):
                m = re.search(r'(?m)^id:\s*(\S+)', bloco)
                if m:
                    itens[m.group(1)] = (n, ' '.join(re.findall(r'(?m)^resposta-(?:curta|completa):\s*(.+)$', bloco)))
    return itens


def conferir_datas(oficial, guias):
    contador = {p['id']: p for p in lista_prazos.prazos(ler('contador-de-prazos/prazos.js'))}
    respostas = itens_de_respostas()
    linhas = [(g['num'], p) for g in guias for p in g.get('prazos') or []]
    for num, p in linhas:
        if p[2] and re.search(r'\d{2}/\d{2}/\d{4}', p[1]) and p[2] not in datas_do_texto(p[1]) and '–' not in p[1]:
            erro('guia %s' % num, '"%s" mostra %s, mas a data interna é %s' % (p[0], p[1], p[2]))
    for o in oficial['obrigacoes']:
        nome, data = o['nome'], o['data']
        for i in o.get('contador', []):
            if i not in contador:
                erro('Contador', 'o prazo %s (%s) não existe em prazos.js' % (i, nome))
            elif contador[i]['date'] != data:
                erro('Contador', 'prazo %s, "%s": está em %s, e a data oficial é %s (%s)' % (i, contador[i]['ementa'], brasileira(contador[i]['date']), brasileira(data), o['base']))
        if 'guias' in o:
            achadas = [(n, p) for n, p in linhas if re.search(o['guias']['linha'], p[0])]
            if len(achadas) < o['guias']['quantas']:
                erro('guias', '%s: %d linha(s) no quadro de prazos, e deviam ser %d. Se um guia mudou de texto, ajuste "linha" ou "quantas" em datas-oficiais.json' % (nome, len(achadas), o['guias']['quantas']))
            for n, p in achadas:
                if p[2] != data:
                    erro('guia %s' % n, '"%s" está em %s, e a data oficial é %s (%s)' % (p[0], p[1], brasileira(data), o['base']))
        for i in o.get('respostas', []):
            if i not in respostas:
                erro('busca-respostas', 'o item %s (%s) não existe' % (i, nome))
            elif not formas(data).search(respostas[i][1]):
                erro('busca-respostas/fonte/' + respostas[i][0], 'item %s: a resposta não traz %s, data oficial de "%s"' % (i, brasileira(data), nome))
        for c in o.get('paginas', []):
            if not existe(c):
                erro(c, 'página não encontrada')
            elif not formas(data).search(visivel(ler(c))):
                erro(c, 'a página não traz %s, data oficial de "%s"' % (brasileira(data), nome))
    oficiais = {o['data'] for o in oficial['obrigacoes']}
    for c, aceitas in oficial['paginas-vigiadas'].items():
        if c == 'leia-me' or not existe(c):
            continue
        for d in sorted(datas_do_texto(visivel(ler(c)))):
            if d >= '2026-10-01' and d not in oficiais and d not in aceitas:
                erro(c, 'a data %s não está em datas-oficiais.json. Confira no ato e registre, ou corrija a página' % brasileira(d))


# 3. Cópias e páginas próprias ------------------------------------------------------------------
def diferenca(a, b):
    i = next((k for k, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
    return re.sub(r'\s+', ' ', b[max(0, i - 40):i + 60])


def conferir_copias(inicial, fora):
    modelo = {v: lista_prazos.vetor(inicial, v) for v in VETORES}
    n = 0
    for c in arquivos(('.html',), fora):
        if c == 'index.html' or os.path.getsize(os.path.join(RAIZ, c)) < 500000:
            continue
        t = ler(c)
        if 'var SECTION_ROUTES' not in t:
            continue
        n += 1
        for v in VETORES:
            atual = lista_prazos.vetor(t, v)
            if atual != modelo[v]:
                erro(c, '%s diferente da página inicial, perto de: %s' % (v, diferenca(modelo[v] or '', atual or '(não encontrado)')))
    return n


def textos(valor):
    if isinstance(valor, str):
        yield valor
    elif isinstance(valor, dict):
        for v in valor.values():
            yield from textos(v)
    elif isinstance(valor, list):
        for v in valor:
            yield from textos(v)


def conferir_paginas_proprias(inicial, guias):
    p = 'contador-de-prazos/index.html'
    if lista_prazos.prazos(inicial) != lista_prazos.prazos(ler('contador-de-prazos/prazos.js')):
        erro('contador-de-prazos/prazos.js', 'prazos diferentes do vetor M da página inicial. Mude nos dois lugares')
    if RAIZ == os.path.dirname(AQUI) and not lista_prazos.conferir():
        erro(p, 'a lista escrita na página não é a de prazos.js. Rode: python3 ferramentas/escrever_prazos.py')
    if RAIZ == os.path.dirname(AQUI):
        for ruim in o_que_fazer.conferir():
            erro('contador-de-prazos/o-que-fazer', '%s. Rode: python3 ferramentas/gerar_o_que_fazer.py' % ruim)
    p = 'guias-praticos/obrigacoes-acessorias/index.html'
    pagina = visivel(ler(p))
    g = next(g for g in guias if g['num'] == 18)
    for campo in ('sub', 'passos', 'prazos', 'checklist'):
        for t in textos(g.get(campo)):
            t = visivel(t)
            if t and not re.match(r'\d{4}-\d\d-\d\d$|\[', t) and t not in pagina:
                erro(p, 'texto do guia 18 que está nas cópias e falta nesta página: %s' % t[:140])
    p = 'guias-praticos/split-payment/index.html'
    pagina = visivel(ler(p))
    for t in textos(objetos(lista_prazos.vetor(inicial, 'GC_SPLIT_CARTOES'))):
        t = visivel(t)
        if ' ' in t and t not in pagina:
            erro(p, 'texto do guia de split payment que está nas cópias e falta nesta página: %s' % t[:140])
    p = 'contencioso-tributario/index.html'
    trechos = []
    for t in (inicial, ler(p)):
        m = re.search(r'<div[^>]*id="cont-sec-body"[^>]*>', t)
        nivel, fim = 1, m.end()
        for d in re.finditer(r'<(/?)div\b', t[m.end():]):
            nivel += -1 if d.group(1) else 1
            if nivel == 0:
                fim = m.end() + d.start()
                break
        trechos.append(visivel(t[m.end():fim]))
    if trechos[0] != trechos[1]:
        erro(p, 'texto diferente do Contencioso das cópias, perto de: %s' % diferenca(trechos[0], trechos[1]))


# 4 e 5. Sitemap ----------------------------------------------------------------------------------
def atributo(pagina, padrao, nome):
    for m in re.finditer(r'<(?:link|meta)\b[^>]*>', pagina):
        if re.search(padrao, m.group(0)):
            v = re.search(nome + r'\s*=\s*"([^"]*)"', m.group(0))
            return html.unescape(v.group(1)) if v else None
    return None


def conferir_sitemap():
    titulos, enderecos = {}, re.findall(r'<loc>\s*([^<\s]+)\s*</loc>', ler('sitemap.xml'))
    for u in enderecos:
        c = html.unescape(u)[len(SITE):].strip('/') if u.startswith(SITE) else None
        if c is None:
            erro('sitemap.xml', 'endereço de outro site: %s' % u)
            continue
        c = c if c.endswith('.html') else (c + '/index.html').lstrip('/')
        if not existe(c):
            erro('sitemap.xml', 'endereço sem arquivo: %s' % u)
            continue
        tamanho = os.path.getsize(os.path.join(RAIZ, c))
        if tamanho > LIMITE:
            erro(c, 'HTML com %.2f MB. O limite é 1,8 MB, margem interna para o limite de leitura do Googlebot por recurso' % (tamanho / 1e6))
        t = ler(c)
        m = re.search(r'(?is)<title>(.*?)</title>', t)
        titulo = visivel(m.group(1)) if m else ''
        if not titulo:
            erro(c, 'página sem título')
        elif titulo in titulos:
            erro(c, 'mesmo título de %s: "%s"' % (titulos[titulo], titulo))
        else:
            titulos[titulo] = c
        canonical, og = atributo(t, r'rel="canonical"', 'href'), atributo(t, r'property="og:url"', 'content')
        if canonical != og:
            erro(c, 'canonical (%s) diferente de og:url (%s)' % (canonical or 'ausente', og or 'ausente'))
    return len(enderecos)


def conferir_calendario():
    """Confere consistência editorial e a edição dos arquivos para download."""
    import datetime
    import hashlib
    import zipfile
    from xml.etree import ElementTree

    fonte = 'contador-de-prazos/prazos.js'
    itens = lista_prazos.prazos(ler(fonte))
    por_id = {p['id']: p for p in itens}
    if len(por_id) != len(itens) or {33, 34}.intersection(por_id):
        erro(fonte, 'ID repetido ou marco de 2029 já consolidado em 29 ou 30')
    for k, termos in {
        21: ['EFD-Contribuições permanece', 'não é prazo geral'],
        22: ['10,5%', '10,4%', '0,05% estadual', '0,05% municipal'],
        23: ['IS integra a base de cálculo do IBS e da CBS', '02/02/2027', '01/03/2027'],
        29: ['90%, 80%, 70% e 60%', 'Senado'],
        30: ['consumo familiar'],
        32: ['prazo remanescente', 'demais saldos'],
    }.items():
        for termo in termos:
            if termo not in por_id.get(k, {}).get('obs', ''):
                erro(fonte, 'rever o marco %d e a regra para "%s"' % (k, termo))
    pagina = 'contador-de-prazos/index.html'
    t = ler(pagina)
    corte = lista_prazos.atual(t)[2]
    if 'Datas anteriores a ' + '/'.join(reversed(corte.split('-'))) not in t:
        erro(pagina, 'mostrar o corte de data na lista estática')
    busca = 'cronos/busca_index.json'
    marcos = [r for r in json.loads(ler(busca))['itens'] if r['id'].startswith('marco-')]
    indice = {r['id']: r['conteudo'] for r in marcos}
    if len(marcos) != len(itens):
        erro(busca, 'quantidade de marcos diferente do Contador')
    for p in itens:
        texto = indice.get('marco-%d' % p['id'], '')
        if p['ementa'] not in texto or p['obs'] not in texto:
            erro(busca, 'marco %d diferente do Contador' % p['id'])

    pasta = 'assets/downloads/calendario-prazos-reforma-tributaria'
    # O resumo identifica o par cadastro/PDF já conferido, sem interpretar o PDF.
    pdf = pasta + '.pdf'
    with open(os.path.join(RAIZ, pdf), 'rb') as f:
        conteudo = f.read()
    dados = json.dumps(itens, sort_keys=True).encode()
    if hashlib.sha256(dados + conteudo).hexdigest() != ler('ferramentas/calendario.sha256').strip():
        erro(pdf, 'rever o PDF com os dados do Contador e atualizar calendario.sha256 após a revisão')

    excel = pasta + '.xlsx'
    try:
        with zipfile.ZipFile(os.path.join(RAIZ, excel)) as z:
            def xml(nome):
                return ElementTree.fromstring(z.read('xl/' + nome + '.xml'))

            strings = []
            if 'xl/sharedStrings.xml' in z.namelist():
                strings = [''.join(s.itertext()) for s in xml('sharedStrings')]
            def valores(n):
                resultado = []
                for linha in xml('worksheets/sheet%d' % n).findall('.//{*}row')[1:]:
                    celulas = {}
                    for cel in linha.findall('{*}c'):
                        valor = cel.findtext('{*}v', '')
                        if cel.get('t') == 's':
                            valor = strings[int(valor)]
                        elif cel.get('t') == 'inlineStr':
                            valor = ''.join(cel.itertext())
                        elif cel.get('t') == 'e':
                            erro(excel, 'erro na aba %d, célula %s' % (n, cel.get('r')))
                        celulas[cel.get('r').rstrip('0123456789')] = valor
                    resultado.append((int(float(celulas['A'])), celulas['H'], celulas['I'], celulas['L']))
                return resultado

            inicio = datetime.date(1899, 12, 30)
            esperados = sorted(((datetime.date.fromisoformat(p['date']) - inicio).days,
                                p['ident'], p['ementa'], p['obs']) for p in itens)
            if sorted(valores(4)) != esperados or sorted(valores(2) + valores(3)) != esperados:
                erro(excel, 'data, identificação, descrição ou observação diferente do Contador')
    except (OSError, KeyError, ValueError, IndexError, zipfile.BadZipFile, ElementTree.ParseError) as exc:
        erro(excel, 'não foi possível conferir as abas: %s' % exc)


def main():
    with open(os.path.join(AQUI, 'datas-oficiais.json'), encoding='utf-8') as f:
        oficial = json.load(f)
    fora = redirecionadas()
    inicial = ler('index.html')
    guias = objetos(lista_prazos.vetor(inicial, 'GUIAS'))
    conferir_trechos(oficial, fora)
    conferir_datas(oficial, guias)
    copias = conferir_copias(inicial, fora)
    conferir_paginas_proprias(inicial, guias)
    conferir_calendario()
    paginas = conferir_sitemap()
    if erros:
        print('O site NÃO pode ser publicado assim. Problemas encontrados: %d\n' % len(erros))
        anterior = None
        for onde, texto in sorted(erros):
            if onde != anterior:
                print(onde)
                anterior = onde
            print('   ' + texto)
        sys.exit(1)
    print('Site conferido, sem erro: %d datas oficiais, %d trechos vencidos, %d cópias iguais à página inicial e %d endereços do sitemap.' % (
        len(oficial['obrigacoes']), len(oficial['trechos-vencidos']), copias, paginas))


if __name__ == '__main__':
    main()
