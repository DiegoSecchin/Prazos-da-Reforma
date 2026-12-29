# -*- coding: utf-8 -*-
"""Gera fonte/11-glossario.txt: uma resposta direta para cada verbete do glossario
que ainda nao tem pergunta escrita a mao. O texto e a base legal sao os do proprio
verbete (glossario/index.html), sem acrescimo. Rodar antes de validar.py."""
import glob, json, os, re, unicodedata

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
FONTE = os.path.join(RAIZ, 'busca-respostas', 'fonte')
SAIDA = os.path.join(FONTE, '11-glossario.txt')
HOJE, REVISAR = '2026-12-29', '2027-03-31'
PULAR = {'Split payment', 'Saldo credor de ICMS (transição)', 'PFAE: inscrição da pessoa física no CNPJ'}  # ja respondidos

def norm(t):
    t = unicodedata.normalize('NFD', t.lower())
    return ' '.join(re.findall(r'[a-z0-9]+', ''.join(c for c in t if not unicodedata.combining(c))))

def verbetes():
    s = open(os.path.join(RAIZ, 'glossario', 'index.html'), encoding='utf-8').read()
    i = s.index('{"title":"Regimes diferenciados"')
    return json.JSONDecoder().raw_decode(s[s.rfind('[{"title"', 0, i):])[0]

def limpo(t):
    return ' '.join((t or '').replace('|', '/').replace(' — ', ', ').replace(' – ', ', ').split())

def resumo(t):
    frases = re.split(r'(?<=[.!?])\s+(?=[A-ZÀ-Ú])', limpo(t))
    saida = frases[0]
    for f in frases[1:]:
        if len(saida) + len(f) + 1 > 480:
            break
        saida += ' ' + f
    if len(saida) > 480:
        saida = saida[:480].rsplit(';', 1)[0].rsplit(',', 1)[0].rstrip(' ;,:') + '...'
    return saida

def minuscula(t):
    p = t.split(' ', 1)[0]
    return t if sum(c.isupper() for c in p) > 1 else t[0].lower() + t[1:]

def categoria(t):
    if re.search(r'DF-e|NF-e|NFS-e|CT-e|DeRE|[Dd]ocumento', t): return 'documentos-fiscais'
    if 'Seletivo' in t: return 'imposto-seletivo'
    if 'Comitê' in t: return 'comite-gestor'
    if re.search(r'\bCBS\b', t) and not re.search(r'\bIBS\b', t): return 'cbs'
    return 'ibs'

def main():
    feitas, ancoras = set(), set()
    for arq in glob.glob(os.path.join(FONTE, '[01]*.txt')):
        if arq.endswith('11-glossario.txt'): continue
        for linha in open(arq, encoding='utf-8'):
            chave, _, valor = linha.partition(':')
            if chave == 'ancora': ancoras.add(valor.strip())
            if chave in ('pergunta', 'variacoes'):
                feitas.update(norm(q) for q in valor.split('|'))
    itens = []
    for v in verbetes():
        titulo = limpo(v['title'])
        if v['slug'] in ancoras or titulo in PULAR or not v.get('Definição') or not v.get('Base legal'):
            continue
        m = re.match(r'^(.*?)\s*\(([^)]*)\)$', titulo)
        nome, extra = (m.group(1), m.group(2)) if m else (titulo, '')
        curto = extra if re.match(r'^[A-Za-z-]{2,8}$', extra) else ''
        n = minuscula(nome)
        perguntas = ['O que é %s?' % n, 'O que significa %s?' % n, 'Explique %s' % n,
                     '%s o que é' % n, 'O que quer dizer %s?' % n]
        if curto:
            perguntas += ['O que é %s?' % curto, 'O que significa %s?' % curto]
        novas = []
        for q in perguntas:
            if norm(q) not in feitas:
                feitas.add(norm(q)); novas.append(q)
        if len(novas) < 4:
            continue
        sig = sorted(set(re.findall(r'\b(?:IBS|CBS|IS|ICMS|ISS|IPI|PIS|NF-e|NFS-e|CT-e|CNPJ|MEI)\b', titulo)) | ({curto} if curto.isupper() else set()))
        itens.append('\n'.join([
            'id: glo-' + v['slug'],
            'pergunta: ' + novas[0],
            'variacoes: ' + ' | '.join(novas[1:8]),
            'palavras-chave: ' + '; '.join([n.lower()] + ([curto.lower()] if curto else []) + ['glossário']),
            'siglas: ' + '; '.join(sig),
            'categoria: ' + categoria(titulo),
            'tema: ' + n,
            'resposta-curta: ' + resumo(v['Definição']),
            'base-legal: ' + limpo(v['Base legal']),
            'pagina: /glossario',
            'ancora: ' + v['slug'],
            'estado: confirmado',
            'verificado-em: ' + HOJE,
            'revisar-em: ' + REVISAR]))
    cab = ('# GERADO por ferramentas/gerar_perguntas_glossario.py a partir do glossario do site.\n'
           '# Nao editar: o que for escrito aqui se perde na proxima geracao.\n\n')
    open(SAIDA, 'w', encoding='utf-8').write(cab + '\n---\n'.join(itens) + '\n')
    print(len(itens), 'itens do glossario')

if __name__ == '__main__':
    main()
