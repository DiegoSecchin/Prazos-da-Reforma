# -*- coding: utf-8 -*-
"""Gera busca-respostas/indice.json a partir de fonte/*.txt. Rode validar.py antes.
Uso: python gerar_indice.py"""
import os, json, datetime, sys
sys.path.insert(0, os.path.dirname(__file__))
import lib

def main():
    itens = lib.ler_todos()
    grupos, entidades = lib.ler_sinonimos()
    saida = []
    for it in itens:
        o = {k: it[k] for k in ('id', 'pergunta', 'variacoes', 'chaves', 'siglas', 'categoria', 'tema', 'resposta',
                                'completa', 'base', 'pagina', 'ancora', 'estado', 'verificado', 'revisar',
                                'relacionadas', 'tempo', 'gatilhos') if it.get(k)}
        saida.append(o)
    indice = {'versao': 1, 'sinonimos': grupos, 'entidades': entidades, 'itens': saida}
    destino = os.path.join(lib.RAIZ_BUSCA, 'indice.json')
    with open(destino, 'w', encoding='utf-8') as f:
        json.dump(indice, f, ensure_ascii=False, separators=(',', ':'))
    print('indice.json: %d itens, %d bytes' % (len(saida), os.path.getsize(destino)))

if __name__ == '__main__':
    main()
