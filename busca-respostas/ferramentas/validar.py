# -*- coding: utf-8 -*-
"""Valida fonte/*.txt. Erros (saída 1): campo obrigatório vazio, item sem fonte, link ou âncora inexistente no
pacote, pergunta duplicada, estado ou categoria inválidos, variações fora de 3 a 8, relacionada inexistente.
Alertas (não bloqueiam): 'revisar-em' vencido, número da resposta ausente na página citada, resposta longa.
Uso: python validar.py"""
import os, re, sys, datetime, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
import lib

def norm(s):
    s = unicodedata.normalize('NFD', str(s)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

_cache = {}
def pagina(rota):
    """Devolve (caminho, html) da rota do pacote ou (None, None)."""
    rota = rota.split('#')[0].split('?')[0]
    if not rota.startswith('/') or rota.startswith('//'):
        return None, None
    base = os.path.join(lib.RAIZ_SITE, rota.lstrip('/'))
    for c in (os.path.join(base, 'index.html'), base + '.html', base):
        if os.path.isfile(c):
            if c not in _cache:
                _cache[c] = open(c, encoding='utf-8', errors='ignore').read()
            return c, _cache[c]
    return None, None

def numeros(txt):
    return set(m.replace(' ', '') for m in re.findall(r'\d+(?:[.,]\d+)*\s?%?', txt))

def texto_da_pagina(html):
    t = re.sub(r'<style[^>]*>.*?</style>', ' ', html, flags=re.S)
    t = re.sub(r'<[^>]+>', ' ', t)   # os textos dentro de scripts (dados da página) também valem
    return t

def main():
    hoje = datetime.date.today()
    itens = lib.ler_todos()
    erros, alertas = [], []
    ids = {}
    vistas = {}
    for it in itens:
        loc = '%s:%s' % (it['_arquivo'], it['_linha'])
        rotulo = '%s (%s)' % (it.get('id', '?'), loc)
        for e in it.get('_erros', []):
            erros.append('%s %s' % (loc, e))
        for c in lib.OBRIGATORIOS:
            if not it.get(c):
                erros.append('%s: campo obrigatório vazio: %s' % (rotulo, c))
        if not it.get('base') or not it.get('pagina'):
            erros.append('%s: item sem fonte (base legal e página são obrigatórias)' % rotulo)
        i = it.get('id')
        if i:
            if not re.match(r'^[a-z0-9\-]+$', i):
                erros.append('%s: id deve usar só letras minúsculas, números e hífen' % rotulo)
            if i in ids:
                erros.append('%s: id repetido (também em %s)' % (rotulo, ids[i]))
            ids[i] = loc
        for regra in (it.get('gatilhos') or '').split(';'):
            r = regra.strip()
            if r and (r.count('?') > 1 or not r.split('?')[0].replace('+', ' ').strip() or re.search(r'@(?!(quem|quando|quanto|prazo)\b)', r)):
                erros.append('%s: gatilho mal formado: "%s"' % (rotulo, r))
        v = it.get('variacoes') or []
        if v and not (3 <= len(v) <= 8):
            erros.append('%s: variações devem ser de 3 a 8 (há %d)' % (rotulo, len(v)))
        if it.get('estado') and it['estado'] not in lib.ESTADOS:
            erros.append('%s: estado inválido "%s" (use: %s)' % (rotulo, it['estado'], ', '.join(lib.ESTADOS)))
        if it.get('categoria') and it['categoria'] not in lib.CATEGORIAS:
            erros.append('%s: categoria desconhecida "%s"' % (rotulo, it['categoria']))
        for q in [it.get('pergunta', '')] + v:
            n = norm(q)
            if not n:
                continue
            if n in vistas and vistas[n] != i:
                erros.append('%s: pergunta duplicada com %s: "%s"' % (rotulo, vistas[n], q))
            vistas[n] = i
        for campo in ('verificado', 'revisar'):
            if it.get(campo):
                try:
                    d = datetime.date.fromisoformat(it[campo])
                    if campo == 'verificado' and d > hoje:
                        erros.append('%s: verificado-em está no futuro' % rotulo)
                    if campo == 'revisar' and d < hoje:
                        alertas.append('ALERTA %s: "revisar-em" vencido em %s' % (rotulo, it[campo]))
                except ValueError:
                    erros.append('%s: %s-em com data inválida (use AAAA-MM-DD)' % (rotulo, campo))
        if it.get('pagina'):
            caminho, html = pagina(it['pagina'])
            if not caminho:
                erros.append('%s: página não existe no pacote: %s' % (rotulo, it['pagina']))
            elif it.get('ancora'):
                a = it['ancora'].lstrip('#')
                # Âncora válida: id/name estático, ou literal gerado por script (id, slug, #âncora) na própria página.
                if not re.search(r'(\b(id|name)=["\']%s["\']|[#"\']%s["\'])' % (re.escape(a), re.escape(a)), html):
                    erros.append('%s: âncora "%s" não existe em %s' % (rotulo, a, it['pagina']))
                else:
                    pg = texto_da_pagina(html).replace(' ', ' ')
                    pgn = set(n.replace(' ', '') for n in numeros(pg))
                    for n in numeros(it.get('resposta', '') + ' ' + it.get('completa', '') + ' ' + ' '.join(t['quando'] + ' ' + t['texto'] for t in it.get('tempo', []))):
                        nn = n.replace(' ', '')
                        if nn not in pgn and not re.match(r'^\d$', nn):
                            alertas.append('ALERTA %s: o número "%s" da resposta não aparece na página citada; confira' % (rotulo, n))
        if len(it.get('resposta', '')) > 480:
            alertas.append('ALERTA %s: resposta curta com mais de 480 caracteres (use de 1 a 3 frases)' % rotulo)
    for it in itens:
        for r in it.get('relacionadas', []):
            if r not in ids:
                erros.append('%s: pergunta relacionada inexistente: %s' % (it.get('id'), r))
    for a in alertas:
        print(a)
    for e in erros:
        print('ERRO', e)
    print('\n%d itens lidos, %d erros, %d alertas' % (len(itens), len(erros), len(alertas)))
    sys.exit(1 if erros else 0)

if __name__ == '__main__':
    main()
