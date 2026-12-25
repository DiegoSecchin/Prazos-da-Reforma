# -*- coding: utf-8 -*-
"""Leitura dos arquivos de perguntas (fonte/*.txt). Usado por gerar_indice.py e validar.py."""
import os, re, glob, json

RAIZ_BUSCA = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
RAIZ_SITE = os.path.abspath(os.path.join(RAIZ_BUSCA, '..'))
FONTE = os.path.join(RAIZ_BUSCA, 'fonte')

CAMPOS = {
    'id': 'id', 'pergunta': 'pergunta', 'variacoes': 'variacoes', 'palavras-chave': 'chaves', 'siglas': 'siglas',
    'categoria': 'categoria', 'tema': 'tema', 'resposta-curta': 'resposta', 'resposta-completa': 'completa',
    'base-legal': 'base', 'pagina': 'pagina', 'ancora': 'ancora', 'estado': 'estado',
    'verificado-em': 'verificado', 'revisar-em': 'revisar', 'relacionadas': 'relacionadas', 'linha-do-tempo': 'tempo', 'gatilhos': 'gatilhos',
}
OBRIGATORIOS = ['id', 'pergunta', 'variacoes', 'chaves', 'categoria', 'tema', 'resposta', 'base', 'pagina', 'ancora',
                'estado', 'verificado', 'revisar']
ESTADOS = ['confirmado', 'pendente', 'proposta', 'sem confirmacao']
CATEGORIAS = ['vigencia-e-cronograma', 'ibs', 'cbs', 'imposto-seletivo', 'split-payment', 'documentos-fiscais',
              'comite-gestor', 'prazos', 'calculadora-e-produtos']
LISTAS = ('variacoes', 'chaves', 'siglas', 'relacionadas')


def ler_arquivo(caminho):
    """Devolve lista de itens (dict). Cada item tem '_arquivo' e '_linha'."""
    itens, atual, ini = [], None, 0
    with open(caminho, encoding='utf-8') as f:
        linhas = f.read().split('\n')
    for n, linha in enumerate(linhas, 1):
        bruta = linha.rstrip('\r')
        if bruta.strip().startswith('#') and atual is None:
            continue
        if bruta.strip() == '---':
            if atual:
                itens.append(atual)
            atual = None
            continue
        if not bruta.strip():
            continue
        if bruta.strip().startswith('#'):
            continue
        m = re.match(r'^([a-z\-]+):\s*(.*)$', bruta)
        if not m or m.group(1) not in CAMPOS:
            if atual is not None:
                atual.setdefault('_erros', []).append('linha %d: não reconhecida: %s' % (n, bruta[:60]))
            continue
        if atual is None:
            atual = {'_arquivo': os.path.basename(caminho), '_linha': n}
        chave, valor = CAMPOS[m.group(1)], m.group(2).strip()
        if chave in LISTAS:
            valor = [v.strip() for v in re.split(r'\s*[|]\s*', valor) if v.strip()] if chave in ('variacoes',) else \
                [v.strip() for v in re.split(r'\s*[;,|]\s*', valor) if v.strip()]
        elif chave == 'tempo':
            valor = [{'quando': p.split(':', 1)[0].strip(), 'texto': p.split(':', 1)[1].strip()}
                     for p in valor.split('|') if ':' in p]
        atual[chave] = valor
    if atual:
        itens.append(atual)
    return itens


def ler_todos():
    itens = []
    for c in sorted(glob.glob(os.path.join(FONTE, '*.txt'))):
        nome = os.path.basename(c)
        if nome.startswith('_') or nome.startswith('sinonimos') or nome.startswith('modelo'):
            continue
        itens.extend(ler_arquivo(c))
    return itens


def ler_sinonimos():
    grupos, entidades = [], []
    caminho = os.path.join(FONTE, 'sinonimos.txt')
    if not os.path.exists(caminho):
        return grupos, entidades
    for linha in open(caminho, encoding='utf-8'):
        linha = linha.strip()
        if not linha or linha.startswith('#'):
            continue
        if linha.lower().startswith('entidades:'):
            entidades = [e.strip() for e in linha.split(':', 1)[1].split(',') if e.strip()]
        elif '=' in linha:
            cab, resto = linha.split('=', 1)
            membros = [p.strip() for p in re.split(r'[|=]', resto) if p.strip()]
            grupos.append([cab.strip()] + membros)
    return grupos, entidades
