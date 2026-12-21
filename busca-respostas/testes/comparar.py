# -*- coding: utf-8 -*-
"""Compara a busca atual (resultados salvos em atual.json, gerados no navegador) com o novo motor nas mesmas consultas.
Acerto da busca atual: algum resultado entre os N primeiros aponta para a mesma fonte que o item cita."""
import json, sys, os, subprocess
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
idx = {i['id']: i for i in json.load(open(os.path.join(raiz, 'indice.json'), encoding='utf-8'))['itens']}
atual = json.load(open(sys.argv[1], encoding='utf-8'))

def mesma_fonte(item, r):
    if item['pagina'] == '/glossario':
        return r['type'] == 'Glossário' and r['slug'] == item['ancora']
    rota = r['route'].split('#')
    alvo = item['pagina'].rstrip('/')
    if rota[0].rstrip('/') != alvo:
        return False
    return (rota[1] if len(rota) > 1 else '') == item['ancora'] if alvo == '/radar-da-reforma' else True

cob = [a for a in atual if a['tipo'] == 'coberta']
p1 = sum(1 for a in cob if a['top'] and mesma_fonte(idx[a['id']], a['top'][0]))
p3 = sum(1 for a in cob if any(mesma_fonte(idx[a['id']], r) for r in a['top']))
fora = [a for a in atual if a['tipo'] != 'coberta']
devolve = sum(1 for a in fora if a['n'] > 0)
print(json.dumps({'cobertas': len(cob), 'atual_pos1': p1, 'atual_top3': p3, 'atual_pos1_pct': round(100 * p1 / len(cob), 1),
                  'atual_top3_pct': round(100 * p3 / len(cob), 1), 'sem_cobertura_ou_fora_do_tema': len(fora),
                  'atual_devolve_resultados_nessas': devolve}, ensure_ascii=False, indent=1))
