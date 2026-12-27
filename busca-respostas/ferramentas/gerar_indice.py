# -*- coding: utf-8 -*-
"""Gera busca-respostas/indice.json a partir de fonte/*.txt. Rode validar.py antes.
Uso: python gerar_indice.py"""
import os, json, re, sys, html
sys.path.insert(0, os.path.dirname(__file__))
import lib

def campos_nfse():
    """Usa os campos e destinos do guia, sem manter uma segunda lista de códigos."""
    caminho = os.path.join(lib.RAIZ_SITE, 'documentos-fiscais', 'erros-nfs-e', 'index.html')
    with open(caminho, encoding='utf-8') as f:
        avisos = re.findall(r'<div class="aviso" id="(e\d{4}|sp-632)">(.*?)</div>', f.read(), re.S)
    campos = {}
    for codigo, bloco in avisos:
        campo = re.search(r'<span class="base">Campo: (.*?)\. Fonte:', bloco, re.S)
        if not campo or codigo in campos:
            raise ValueError('Confira o código e o campo da NFS-e: ' + codigo)
        campos[codigo] = html.unescape(re.sub('<[^>]+>', '', campo[1])).strip()
    if not campos:
        raise ValueError('Guia da NFS-e sem códigos de aviso')
    return campos


def main():
    itens = lib.ler_todos()
    grupos, entidades = lib.ler_sinonimos()
    saida = []
    for it in itens:
        o = {k: it[k] for k in ('id', 'pergunta', 'variacoes', 'chaves', 'siglas', 'categoria', 'tema', 'resposta',
                                'completa', 'base', 'pagina', 'ancora', 'estado', 'verificado', 'revisar',
                                'relacionadas', 'tempo', 'gatilhos') if it.get(k)}
        saida.append(o)
    indice = {'versao': 1, 'sinonimos': grupos, 'entidades': entidades, 'itens': saida, 'camposNfse': campos_nfse()}
    destino = os.path.join(lib.RAIZ_BUSCA, 'indice.json')
    with open(destino, 'w', encoding='utf-8') as f:
        json.dump(indice, f, ensure_ascii=False, separators=(',', ':'))
    print('indice.json: %d itens, %d bytes' % (len(saida), os.path.getsize(destino)))

if __name__ == '__main__':
    main()
