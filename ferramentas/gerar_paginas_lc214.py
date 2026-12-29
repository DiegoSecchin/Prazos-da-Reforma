# -*- coding: utf-8 -*-
"""Gera lc-214/ (indice e uma pagina por artigo), a partir de ferramentas/lc214-artigos.json,
que guarda o texto atualizado publicado pela Camara dos Deputados. Atualiza o sitemap."""
import html, json, os, re

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://prazosdareforma.com.br'
D = json.load(open(os.path.join(RAIZ, 'ferramentas', 'lc214-artigos.json'), encoding='utf-8'))
DATA = D['consultado']; DATA_BR = '/'.join(reversed(DATA.split('-')))

TEMAS = json.load(open(os.path.join(RAIZ, 'ferramentas', 'lc214-temas.json'), encoding='utf-8'))
INSTA = 'https://instagram.com/diegosecchin'
# So o simbolo: o nome e o @ nunca aparecem no texto da pagina.
ICONE = ('<a href="%s" target="_blank" rel="noopener noreferrer" aria-label="Perguntar no Instagram" title="Perguntar no Instagram" '
    'style="display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;border:1px solid var(--pr-borda-forte,#6b7785);border-radius:12px">'
    '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="5"/>'
    '<circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a>') % INSTA
PASSOS = {'calc': ('/calculadora-ibs-cbs/', 'Calcular o IBS e a CBS de uma operação'),
    'doc': ('/documentos-fiscais/', 'Ver as mudanças nos documentos fiscais'), 'imv': ('/imoveis/', 'Ver as regras de imóveis por perfil'),
    'tab': ('/tabelas-fiscais/', 'Buscar o código nas Tabelas Fiscais'), 'ctr': ('/contador-de-prazos/', 'Ver os prazos no Contador'),
    'split': ('/guias-praticos/split-payment/', 'Ver o guia de split payment'), 'simples': ('/guias-praticos/simples-nacional/', 'Ver o guia do Simples Nacional'),
    'cnpj': ('/guias-praticos/cnpj-pessoa-fisica/', 'Ver o guia do CNPJ da pessoa física')}
NUMS = sorted(D['artigos'], key=int)
e = lambda t: html.escape(t, quote=True)

def pagina(caminho, titulo, desc, voltar, corpo):
    url = SITE + caminho
    ld = json.dumps({'@context': 'https://schema.org', '@type': 'Article', 'headline': titulo, 'description': desc,
        'inLanguage': 'pt-BR', 'dateModified': DATA, 'mainEntityOfPage': url,
        'author': {'@type': 'Organization', 'name': 'Prazos da Reforma Tributária'}}, ensure_ascii=False).replace('<', '\\u003c')
    h = '''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%(t)s</title>
<meta name="description" content="%(d)s">
<link rel="canonical" href="%(u)s">
<meta name="robots" content="index,follow">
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
<a href="/lc-214/">Tira-Dúvidas LC 214</a>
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
        T = TEMAS[n]; destino, rotulo = PASSOS[T['passo']]
        duvida = ('<h2>Ainda com dúvida?</h2>\n<p>%s</p>\n'
                  '<p>Próximo passo: <a href="%s">%s</a></p>') % (ICONE, destino, rotulo)
        corpo = '''<p class="abre">Texto atualizado do art. %s da Lei Complementar nº 214, de 16 de janeiro de 2025, sobre %s.</p>
<p class="base">%s</p>
<p>Atenção ao calendário: por acordo homologado no STF, a cobrança da CBS, do IBS e do Imposto Seletivo começa em 1º de março de 2027. O texto da lei não foi alterado pelo acordo. <a href="/reforma-tributaria-adiada/">Veja o que muda</a>.</p>
<h2>Texto do artigo</h2>
%s
<p class="base">Fonte: <a href="%s" target="_blank" rel="noopener">texto atualizado publicado pela Câmara dos Deputados</a>, consultado em %s. Em caso de divergência, vale a publicação oficial.</p>
%s
<p>%s</p>''' % (n, e(T['tema']), e(' › '.join(a['ctx'])), texto, D['fonte'], DATA_BR, duvida, nav)
        pagina('/lc-214/art-%s/' % n, 'Art. %s da LC 214/2025: %s' % (n, T['tema']),
               cortar('Texto atualizado do art. %s da LC 214/2025: %s' % (n, caput), 158), '/lc-214/', corpo)
    lista = '\n'.join('<li data-n="%s" data-t="%s"><a href="/lc-214/art-%s/">Art. %s: %s</a><br><span class="base">%s</span></li>'
        % (n, e((TEMAS[n]['tema'] + ' ' + TEMAS[n]['pergunta']).lower()), n, n, e(TEMAS[n]['tema']), e(TEMAS[n]['pergunta'])) for n in NUMS)
    corpo = '''<p class="abre">Digite o número do artigo ou o assunto. Cada resposta traz o texto atualizado da Lei Complementar nº 214/2025 e o próximo passo.</p>
<p><label for="q">Artigo ou assunto</label><br><input id="q" type="search" placeholder="Ex.: 251 ou locação" autocomplete="off" style="width:100%%;max-width:420px;min-height:44px;padding:.5rem .8rem;font:inherit;border:1px solid var(--pr-borda-forte,#6b7785);border-radius:10px"></p>
<p id="nada" hidden>Esse artigo ou assunto ainda não está no Tira-Dúvidas. <a href="%s" target="_blank" rel="noopener">Consulte o texto completo da lei</a> ou <a href="%s" target="_blank" rel="noopener noreferrer">pergunte no Instagram</a>.</p>
<ul id="lista">
%s
</ul>
<h2>Ainda com dúvida?</h2>
<p>%s</p>
<script>
(function(){var q=document.getElementById('q'),li=[].slice.call(document.querySelectorAll('#lista li')),n=document.getElementById('nada');
function s(t){return t.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();}
function f(){var v=s(q.value).replace(/^\\s*art(igo)?\\.?\\s*/,'').trim(),num=/^\\d+$/.test(v),vis=0;
li.forEach(function(x){var ok=!v||(num?x.getAttribute('data-n')===v:v.split(/\\s+/).every(function(w){return s(x.getAttribute('data-t')).indexOf(w)>=0;}));x.hidden=!ok;if(ok)vis++;});n.hidden=vis>0;}
q.addEventListener('input',f);var p=new URLSearchParams(location.search).get('q');if(p){q.value=p;f();}})();
</script>''' % (D['fonte'], INSTA, lista, ICONE)
    pagina('/lc-214/', 'Tira-Dúvidas LC 214: artigos do IBS e da CBS explicados',
        'Digite o número do artigo ou o assunto e consulte o texto atualizado da Lei Complementar nº 214/2025: imóveis, split payment, créditos, cashback e mais.',
        '/', corpo)

    p = os.path.join(RAIZ, 'sitemap.xml'); s = open(p, encoding='utf-8').read()
    s = re.sub(r'[ \t]*<url><loc>%s/lc-214/[^\n]*\n' % SITE, '', s)
    novas = ''.join('  <url><loc>%s%s</loc><lastmod>%s</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>\n'
                    % (SITE, c, DATA) for c in ['/lc-214/'] + ['/lc-214/art-%s/' % n for n in NUMS])
    open(p, 'w', encoding='utf-8').write(s.replace('</urlset>', novas + '</urlset>'))
    print(len(NUMS) + 1, 'paginas')

if __name__ == '__main__':
    main()
