# -*- coding: utf-8 -*-
"""Gera as páginas "O que fazer" do Contador de Prazos.

De onde vêm os dados:
  contador-de-prazos/prazos.js          data, categoria e base legal de cada prazo
  contador-de-prazos/o-que-fazer.json   título, texto do card, passos, consequência, base legal e links

O que este arquivo escreve:
  contador-de-prazos/cards.js                      título e texto curto de cada card
  contador-de-prazos/o-que-fazer/<id>/index.html   uma página por prazo
  sitemap.xml                                      os endereços dessas páginas

Para mudar um texto, edite o-que-fazer.json e rode:  python3 ferramentas/gerar_o_que_fazer.py
Só conferir, sem gravar:                             python3 ferramentas/gerar_o_que_fazer.py --conferir
Para um prazo novo, acrescente-o em prazos.js e em o-que-fazer.json, com o mesmo id.
Python 3, sem instalar nada."""
import html, json, os, re, sys

sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import escrever_prazos as lista

RAIZ = os.path.dirname(AQUI)
SITE = 'https://prazosdareforma.com.br'
PASTA = '/contador-de-prazos/o-que-fazer/'
MESES = 'jan fev mar abr mai jun jul ago set out nov dez'.split()
SEMANA = 'segunda-feira terça-feira quarta-feira quinta-feira sexta-feira sábado domingo'.split()
TIPOS = {'agir': 'Exige providência', 'preparar': 'Convém se preparar', 'acompanhar': 'Só para acompanhar'}
DESTAQUE = {22, 23}  # abrem o dia: aparecem antes dos outros cards da mesma data
e = lambda t: html.escape(t, quote=True)


def ler(caminho):
    with open(os.path.join(RAIZ, caminho), encoding='utf-8') as f:
        return f.read()


def dados():
    """Prazos em ordem de data e o registro de cada um. Para com erro quando falta algum lado."""
    texto = ler('contador-de-prazos/prazos.js')
    prazos, cats = lista.prazos(texto), lista.categorias(texto)
    regs = {r['id']: r for r in json.loads(ler('contador-de-prazos/o-que-fazer.json'))}
    ids = {p['id'] for p in prazos}
    if ids != set(regs):
        raise SystemExit('ERRO: ids diferentes entre prazos.js e o-que-fazer.json: %s' % sorted(ids ^ set(regs)))
    for p in prazos:
        if regs[p['id']]['data'] != p['date']:
            raise SystemExit('ERRO: o prazo %d tem data %s em prazos.js e %s em o-que-fazer.json' % (p['id'], p['date'], regs[p['id']]['data']))
    ordem = {'agir': 0, 'preparar': 1, 'acompanhar': 2}
    prazos.sort(key=lambda p: (p['date'], p['id'] not in DESTAQUE, ordem[regs[p['id']]['tipo']], p['id']))
    return prazos, regs, cats


def cortar(t, n):
    return t if len(t) <= n else t[:n].rsplit(' ', 1)[0].rstrip(' ,;:.(') + '…'


def explicar_no_inicio(r):
    """A explicação de cada sigla fica na primeira vez que ela aparece na página: passa para a frase de abertura."""
    abre, corpo = r['resumo'].rstrip('.') + '.', json.dumps({k: r[k] for k in ('quem', 'passos', 'ate_quando', 'consequencia')}, ensure_ascii=False)
    for sigla in dict.fromkeys(re.findall(r'[\w-]*[A-ZÀ-Ú][\w-]*', abre)):
        m = re.search(r'(?<![\w-])%s( \([^()"]+\))' % re.escape(sigla), corpo)
        if m and re.search(r'[A-Z].*[A-ZÀ-Ú]|^Duimp$', sigla):
            abre = re.sub(r'(?<![\w-])%s(?![\w-])' % re.escape(sigla), lambda _: sigla + m.group(1), abre, count=1)
            corpo = corpo[:m.start(1)] + corpo[m.end(1):]
    return dict(r, **json.loads(corpo), abre=abre)


def itens(passos, natureza, marca):
    li = ''.join('<li>%s</li>\n' % e(p['texto']) for p in passos if p['natureza'] == natureza)
    return '<%s>\n%s</%s>\n' % (marca, li, marca) if li else ''


def pagina(p, r, cat, ant, prox):
    import datetime
    r = explicar_no_inicio(r)
    ano, mes, dia = p['date'].split('-')
    br = '%s/%s/%s' % (dia, mes, ano)
    sem = SEMANA[datetime.date(int(ano), int(mes), int(dia)).weekday()]
    acompanhar = r['tipo'] == 'acompanhar'
    titulo = '%s: %s' % (r['titulo'], ('o que muda em ' if acompanhar else 'o que fazer · ') + br)
    desc = cortar('%s. %s' % (r['resumo'].rstrip('.'), re.sub(r' \([^)]*\)', '', r['passos'][0]['texto'])), 158)
    url = SITE + PASTA + '%d/' % p['id']
    ld = json.dumps({'@context': 'https://schema.org', '@type': 'Article', 'headline': titulo, 'description': desc, 'inLanguage': 'pt-BR',
        'mainEntityOfPage': url, 'author': {'@type': 'Organization', 'name': 'Prazos da Reforma Tributária'}}, ensure_ascii=False).replace('<', '\\u003c')
    passos = r['passos']
    if acompanhar:
        fazer = '<h2>O que observar</h2>\n' + itens(passos, 'informacao', 'ul')
    else:
        norma, dica, saber = itens(passos, 'norma', 'ol'), itens(passos, 'recomendacao', 'ul'), itens(passos, 'informacao', 'ul')
        fazer = '<h2>O que fazer</h2>\n'
        fazer += ('<p class="oqf-sub">O que a norma determina</p>\n' + norma) if norma else ''
        fazer += ('<p class="oqf-sub">Recomendação prática</p>\n' + dica) if dica else ''
        fazer += ('<p class="oqf-sub">Bom saber</p>\n' + saber) if saber else ''
    corpo = '''<section class="oqf-data" aria-label="Data do prazo">
<p class="oqf-dia"><span>%s</span><span>%s %s</span></p>
<p class="oqf-quando"><strong data-prazo-data="%s">%s</strong><span>%s · %s</span><span class="oqf-tipo oqf-%s">%s</span></p>
</section>
<p class="abre">%s</p>
<h2>%s</h2>
<p>%s</p>
%s<h2>%s</h2>
<p>%s</p>
''' % (dia, MESES[int(mes) - 1], ano, p['date'], br, sem, e(cat), r['tipo'], TIPOS[r['tipo']], e(r['abre']),
       'Para quem interessa' if acompanhar else 'Quem precisa fazer', e(r['quem']), fazer, 'Quando' if acompanhar else 'Até quando', e(r['ate_quando']))
    if r['consequencia']:
        corpo += '<h2>O que acontece se não fizer</h2>\n<p>%s</p>\n' % e(r['consequencia'])
    corpo += '<h2>Base legal</h2>\n<ul>\n%s</ul>\n' % ''.join('<li><a href="%s" target="_blank" rel="noopener noreferrer">%s</a>, %s</li>\n' % (e(f['link']), e(f['norma']), e(f['artigo'])) for f in r['fundamento'])
    corpo += '<h2>Para continuar no site</h2>\n<ul>\n%s</ul>\n' % ''.join('<li><a href="%s">%s</a></li>\n' % (e(l['url']), e(l['titulo'])) for l in r['links_do_site'])
    nav = []
    if ant:
        nav.append('<a href="%s%d/">← %s</a>' % (PASTA, ant['id'], e(ant['titulo'])))
    nav.append('<a href="/contador-de-prazos/#cdn-%d">Voltar ao Contador</a>' % p['id'])
    if prox:
        nav.append('<a href="%s%d/">%s →</a>' % (PASTA, prox['id'], e(prox['titulo'])))
    corpo += '<nav class="oqf-nav" aria-label="Outros prazos">%s</nav>' % ''.join(nav)
    return '''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%(t)s</title>
<meta name="description" content="%(d)s">
<link rel="canonical" href="%(u)s">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#142843">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Prazos da Reforma Tributária">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="%(t)s">
<meta property="og:description" content="%(d)s">
<meta property="og:url" content="%(u)s">
<meta property="og:image" content="https://prazosdareforma.com.br/assets/og-prazos-reforma.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/assets/cores.css">
<link rel="stylesheet" href="/assets/fontes/fontes-topo.css">
<link rel="stylesheet" href="/classificacao-tributaria/estilo.css">
<link rel="stylesheet" href="/assets/pagina-leve.css">
<link rel="stylesheet" href="/contador-de-prazos/o-que-fazer.css">
<script type="application/ld+json">%(ld)s</script>
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo">
<div class="faixa faixa-compacta">
<div class="topo-pilha"><div class="topo-esquerda"><a class="seta-voltar" href="/contador-de-prazos/#cdn-%(i)d" aria-label="Voltar ao Contador de Prazos" title="Voltar ao Contador de Prazos">←</a><a class="marca-reforma" href="/">Prazos da Reforma</a></div>
<h1 class="titulo-topo">%(h)s</h1></div>
</div>
</header>
<main id="conteudo" class="leitura oqf">
%(c)s
</main>
<footer class="rodape">
<nav class="in" aria-label="Seções do site">
<a href="/contador-de-prazos/">Contador de prazos</a>
<a href="/calculadora-ibs-cbs/">Calculadora</a>
<a href="/guias-praticos/">Guias práticos</a>
<a href="/lc-214/">Tira-Dúvidas LC 214</a>
<a href="/classificacao-tributaria/">Classificação tributária</a>
<a href="/tabelas-fiscais/">Tabelas fiscais</a>
</nav>
</footer>
<script src="/contador-de-prazos/dias.js" defer></script>
<script src="/cronos/contador-visitas.js" defer></script>
</body>
</html>
''' % {'t': e(titulo), 'd': e(desc), 'u': url, 'ld': ld, 'i': p['id'], 'h': e(r['titulo']), 'c': corpo}


def curta(r):
    f = r['fundamento'][0]
    norma = f['norma'].split(', com a redação')[0].replace('Lei Complementar nº ', 'LC ').replace('Ato das Disposições Constitucionais Transitórias', 'ADCT')
    return norma + (', ' + f['artigo'] if re.match(r'(art|item|cláusula|item)', f['artigo']) and len(f['artigo']) < 60 else '')


def arquivos():
    """Tudo o que deve existir, como {caminho: texto}. O sitemap entra só com as linhas próprias."""
    prazos, regs, cats = dados()
    saida = {}
    linhas = ['%d:{t:%s,r:%s,n:%s,k:"%s"%s}' % (p['id'], json.dumps(regs[p['id']]['titulo'], ensure_ascii=False), json.dumps(regs[p['id']]['resumo'], ensure_ascii=False),
              json.dumps(curta(regs[p['id']]), ensure_ascii=False), regs[p['id']]['tipo'], ',d:1' if p['id'] in DESTAQUE else '') for p in prazos]
    saida['contador-de-prazos/cards.js'] = ('/* Título (t), texto (r), norma (n), tipo (k) e destaque no dia (d) de cada card do Contador. Gerado por ferramentas/gerar_o_que_fazer.py\n'
        '   a partir de o-que-fazer.json: mude lá, e não aqui. */\nvar CARDS={\n' + ',\n'.join(linhas) + '\n};\n')
    for i, p in enumerate(prazos):
        viz = lambda j: regs[prazos[j]['id']] if 0 <= j < len(prazos) else None
        saida[PASTA.strip('/') + '/%d/index.html' % p['id']] = pagina(p, regs[p['id']], cats[p['cat']][0], viz(i - 1), viz(i + 1))
    return saida, prazos


def linhas_sitemap(prazos, dia):
    return ''.join('  <url><loc>%s%s%d/</loc><lastmod>%s</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>\n' % (SITE, PASTA, p['id'], dia) for p in prazos)


def conferir():
    """Lista do que falta ou está diferente do que os dados geram."""
    saida, prazos = arquivos()
    ruins = [c for c, t in saida.items() if not os.path.isfile(os.path.join(RAIZ, c)) or ler(c) != t]
    mapa = ler('sitemap.xml')
    ruins += ['sitemap.xml: falta o prazo %d' % p['id'] for p in prazos if '%s%s%d/<' % (SITE, PASTA, p['id']) not in mapa]
    pasta = os.path.join(RAIZ, PASTA.strip('/'))
    validas = {str(p['id']) for p in prazos}
    ruins += ['página sem prazo: ' + n for n in (os.listdir(pasta) if os.path.isdir(pasta) else []) if n not in validas]
    return ruins


def main():
    if '--conferir' in sys.argv:
        ruins = conferir()
        print('Páginas "O que fazer" iguais aos dados.' if not ruins else 'ERRO: rode python3 ferramentas/gerar_o_que_fazer.py\n   ' + '\n   '.join(ruins))
        sys.exit(1 if ruins else 0)
    import datetime
    saida, prazos = arquivos()
    for c, t in saida.items():
        alvo = os.path.join(RAIZ, c)
        os.makedirs(os.path.dirname(alvo), exist_ok=True)
        with open(alvo, 'w', encoding='utf-8', newline='\n') as f:
            f.write(t)
    mapa = re.sub(r'[ \t]*<url><loc>%s[^\n]*\n' % re.escape(SITE + PASTA), '', ler('sitemap.xml'))
    hoje = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).date().isoformat()
    with open(os.path.join(RAIZ, 'sitemap.xml'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(mapa.replace('</urlset>', linhas_sitemap(prazos, hoje) + '</urlset>'))
    print('%d páginas "O que fazer", cards.js e sitemap escritos.' % len(prazos))


if __name__ == '__main__':
    main()
