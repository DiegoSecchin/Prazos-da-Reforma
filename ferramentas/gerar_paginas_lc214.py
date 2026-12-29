# -*- coding: utf-8 -*-
"""Gera lc-214/ (indice e uma pagina por artigo), a partir de ferramentas/lc214-artigos.json,
que guarda o texto atualizado publicado pela Camara dos Deputados. Atualiza o sitemap."""
import html, json, os, re

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://prazosdareforma.com.br'
D = json.load(open(os.path.join(RAIZ, 'ferramentas', 'lc214-artigos.json'), encoding='utf-8'))
DATA = D['consultado']; DATA_BR = '/'.join(reversed(DATA.split('-')))

# tema curto de cada artigo, para titulo e indice
TEMAS = {'10': 'quando ocorre o fato gerador', '12': 'base de cálculo do IBS e da CBS',
    '26': 'quem não é contribuinte e nanoempreendedor', '31': 'split payment na liquidação financeira',
    '41': 'regime regular e Simples Nacional', '47': 'crédito de IBS e CBS', '57': 'bens de uso ou consumo pessoal',
    '60': 'documento fiscal eletrônico', '62': 'obrigações da União, estados e municípios e NFS-e',
    '125': 'alíquota zero da cesta básica', '126': 'regimes diferenciados do IBS e da CBS',
    '130': 'redução de 60% nos serviços de saúde', '171': 'crédito presumido de bens móveis usados',
    '251': 'bens imóveis e locação por pessoa física', '257': 'redutor de ajuste nos imóveis',
    '271': 'cooperativas', '343': 'IBS de 0,1% em 2026', '346': 'CBS de 0,9% em 2026',
    '348': 'dispensa de recolhimento em 2026', '409': 'Imposto Seletivo'}
NUMS = sorted(D['artigos'], key=int)
e = lambda t: html.escape(t, quote=True)

def pagina(caminho, titulo, desc, voltar, corpo):
    url = SITE + caminho
    ld = json.dumps({'@context': 'https://schema.org', '@type': 'Article', 'headline': titulo, 'description': desc,
        'inLanguage': 'pt-BR', 'dateModified': DATA, 'mainEntityOfPage': url,
        'author': {'@type': 'Person', 'name': 'Diego Secchin'}}, ensure_ascii=False).replace('<', '\\u003c')
    h = '''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%(t)s</title>
<meta name="description" content="%(d)s">
<link rel="canonical" href="%(u)s">
<meta name="robots" content="index,follow">
<meta name="author" content="Diego Secchin">
<meta name="theme-color" content="#142843">
<link rel="icon" type="image/webp" href="/assets/ptj-logo.webp">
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
<script type="application/ld+json">%(ld)s</script>
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo">
<div class="faixa faixa-compacta">
<div class="topo-pilha"><div class="topo-esquerda"><a class="seta-voltar" href="%(v)s" aria-label="Voltar" title="Voltar">←</a><a class="marca-reforma" href="/">Prazos da Reforma</a></div>
<h1 class="titulo-topo">%(t)s</h1></div>
</div>
</header>
<main id="conteudo" class="leitura">
%(c)s
</main>
<footer class="rodape">
<nav class="in" aria-label="Seções do site">
<a href="/lc-214/">LC 214 por artigo</a>
<a href="/calculadora-ibs-cbs/">Calculadora</a>
<a href="/guias-praticos/">Guias práticos</a>
<a href="/contador-de-prazos/">Contador de prazos</a>
<a href="/classificacao-tributaria/">Classificação tributária</a>
<a href="/tabelas-fiscais/">Tabelas fiscais</a>
</nav>
</footer>
<script src="/cronos/contador-visitas.js" defer></script>
</body>
</html>
''' % {'t': e(titulo), 'd': e(desc), 'u': url, 'ld': ld, 'v': voltar, 'c': corpo}
    alvo = os.path.join(RAIZ, caminho.strip('/'), 'index.html')
    os.makedirs(os.path.dirname(alvo), exist_ok=True)
    open(alvo, 'w', encoding='utf-8').write(h)

def cortar(t, n):
    return t if len(t) <= n else t[:n].rsplit(' ', 1)[0].rstrip(' ,;:') + '…'

def main():
    for i, n in enumerate(NUMS):
        a = D['artigos'][n]
        caput = re.sub(r'^Art\. ?\d+(º|o)?\.? ?', '', a['p'][0])
        texto = '\n'.join('<p>%s</p>' % e(p) for p in a['p'])
        ant = ['<a href="/lc-214/art-%s/">← Art. %s</a>' % (NUMS[i-1], NUMS[i-1])] if i else []
        prox = ['<a href="/lc-214/art-%s/">Art. %s →</a>' % (NUMS[i+1], NUMS[i+1])] if i + 1 < len(NUMS) else []
        nav = ' · '.join(ant + ['<a href="/lc-214/">Todos os artigos</a>'] + prox)
        corpo = '''<p class="abre">Texto atualizado do art. %s da Lei Complementar nº 214, de 16 de janeiro de 2025, sobre %s.</p>
<p class="base">%s</p>
<p>Atenção ao calendário: por acordo homologado no STF, a cobrança da CBS, do IBS e do Imposto Seletivo começa em 1º de março de 2027. O texto da lei não foi alterado pelo acordo. <a href="/reforma-tributaria-adiada/">Veja o que muda</a>.</p>
<h2>Texto do artigo</h2>
%s
<p class="base">Fonte: <a href="%s" target="_blank" rel="noopener">texto atualizado publicado pela Câmara dos Deputados</a>, consultado em %s. Em caso de divergência, vale a publicação oficial.</p>
<p>%s</p>''' % (n, e(TEMAS[n]), e(' › '.join(a['ctx'])), texto, D['fonte'], DATA_BR, nav)
        pagina('/lc-214/art-%s/' % n, 'Art. %s da LC 214/2025: %s' % (n, TEMAS[n]),
               cortar('Texto atualizado do art. %s da LC 214/2025: %s' % (n, caput), 158), '/lc-214/', corpo)
    lista = '\n'.join('<li><a href="/lc-214/art-%s/">Art. %s: %s</a></li>' % (n, n, e(TEMAS[n])) for n in NUMS)
    pagina('/lc-214/', 'LC 214/2025 por artigo: texto atualizado do IBS e da CBS',
        'Artigos mais consultados da Lei Complementar nº 214/2025, com o texto atualizado: imóveis e locação, split payment, créditos, documento fiscal e outros.',
        '/', '<p class="abre">Os artigos mais consultados da Lei Complementar nº 214/2025, cada um com o texto atualizado e a fonte oficial.</p>\n<ul>\n%s\n</ul>' % lista)

    p = os.path.join(RAIZ, 'sitemap.xml'); s = open(p, encoding='utf-8').read()
    s = re.sub(r'[ \t]*<url><loc>%s/lc-214/[^\n]*\n' % SITE, '', s)
    novas = ''.join('  <url><loc>%s%s</loc><lastmod>%s</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>\n'
                    % (SITE, c, DATA) for c in ['/lc-214/'] + ['/lc-214/art-%s/' % n for n in NUMS])
    open(p, 'w', encoding='utf-8').write(s.replace('</urlset>', novas + '</urlset>'))
    print(len(NUMS) + 1, 'paginas')

if __name__ == '__main__':
    main()
