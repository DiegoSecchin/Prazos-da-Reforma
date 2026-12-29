# -*- coding: utf-8 -*-
"""Gera fonte/12-classificacao.txt, 13-termos-da-calculadora.txt e 14-prazos.txt a partir de
dados que o site ja publica. O texto e a base legal sao os da pagina; nada e acrescentado.
Precisa de openpyxl para ler a planilha do calendario."""
import glob, html, json, os, re, datetime
import openpyxl
from gerar_perguntas_glossario import RAIZ, FONTE, HOJE, REVISAR, norm, limpo, resumo

feitas = set()

def ler(p): return open(os.path.join(RAIZ, p), encoding='utf-8').read()
def plano(h): return limpo(re.sub(r'\s+([.,;:])', r'\1', html.unescape(re.sub(r'<[^>]+>', ' ', h))))

def item(ident, perguntas, chaves, categoria, tema, resposta, base, pagina, ancora=''):
    novas = []
    for q in perguntas:
        q = limpo(q)
        if norm(q) not in feitas:
            feitas.add(norm(q)); novas.append(q)
    if len(novas) < 4:
        return None
    return '\n'.join(['id: ' + ident, 'pergunta: ' + novas[0], 'variacoes: ' + ' | '.join(novas[1:9]),
        'palavras-chave: ' + '; '.join(chaves), 'siglas: ', 'categoria: ' + categoria, 'tema: ' + limpo(tema),
        'resposta-curta: ' + resumo(resposta), 'base-legal: ' + limpo(base), 'pagina: ' + pagina,
        'ancora: ' + ancora, 'estado: confirmado', 'verificado-em: ' + HOJE, 'revisar-em: ' + REVISAR])

def gravar(nome, itens):
    itens = [i for i in itens if i]
    cab = '# GERADO por ferramentas/gerar_perguntas_dados.py. Nao editar.\n\n'
    open(os.path.join(FONTE, nome), 'w', encoding='utf-8').write(cab + '\n---\n'.join(itens) + '\n')
    print(nome, len(itens))

def codigos(t, nome):
    bloco = t[t.index('const %s = [' % nome):]
    bloco = bloco[:bloco.index('\n];')]
    return re.findall(r'codigo: *"(\w+)", *descricao: *"((?:[^"\\]|\\.)*)"((?:[^}"]|"(?:[^"\\]|\\.)*")*)\}', bloco)

def classificacao():
    tab = ler('tabelas-fiscais/index.html')
    out = []
    for cod, desc, _ in codigos(tab, 'dadosCClassTrib'):
        p = 'classificacao-tributaria/%s/index.html' % cod
        if not os.path.exists(os.path.join(RAIZ, p)):
            continue
        h = ler(p); s = plano(re.sub(r'(?s)<(script|style)\b.*?</\1>', '', h))
        def entre(a, b):
            m = re.search(a + r'\s+(.*?)\s+' + b, s); return m.group(1) if m else ''
        cst = entre(' CST', 'Tipo de al'); red = entre(' Redução', '(?:Alíquotas|Dispositivo)')
        disp = entre(' Dispositivo', '(?:Ler o texto|Crédito)') or 'Tabela oficial de cClassTrib'
        texto = 'cClassTrib %s: %s.' % (cod, desc.rstrip('.'))
        if cst: texto += ' CST %s.' % cst.rstrip('.')
        if red: texto += ' Redução: %s.' % red.rstrip('.')
        out.append(item('cct-' + cod, ['cClassTrib %s' % cod, 'O que é o cClassTrib %s?' % cod, 'código %s' % cod,
            cod, 'classificação tributária %s' % cod, 'quando usar o cclasstrib %s' % cod,
            'para que serve o código %s' % cod, 'cclass %s' % cod],
            ['cclasstrib', cod, 'classificação tributária'], 'documentos-fiscais', 'cClassTrib ' + cod,
            texto, disp, '/classificacao-tributaria/%s/' % cod, 'conteudo'))
    for cod, desc, _ in codigos(tab, 'dadosCST'):
        out.append(item('cst-' + cod, ['CST %s' % cod, 'O que é o CST %s?' % cod, 'código de situação tributária %s' % cod,
            'CST IBS CBS %s' % cod, 'quando usar o CST %s' % cod, 'o que significa CST %s' % cod],
            ['cst', cod], 'documentos-fiscais', 'CST ' + cod,
            'CST %s do IBS e da CBS: %s.' % (cod, desc.rstrip('.')),
            'Tabela de CST e cClassTrib, IT 2025.002', '/tabelas-fiscais', 'tf-panel-cst'))
    for cod, desc, resto in codigos(tab, 'dadosCCredPres'):
        base = re.search(r'baseLegal: *"([^"]*)"', resto)
        out.append(item('ccp-' + cod, ['cCredPres %s' % cod, 'O que é o cCredPres %s?' % cod,
            'código de crédito presumido %s' % cod, 'crédito presumido código %s' % cod, 'quando usar o cCredPres %s' % cod],
            ['ccredpres', 'crédito presumido'], 'documentos-fiscais', 'cCredPres ' + cod,
            'cCredPres %s: %s' % (cod, desc), base.group(1) if base else 'LC 214/2025', '/tabelas-fiscais', 'tf-panel-ccred'))
    gravar('12-classificacao.txt', out)

def termos():
    out = []
    s = ler('index.html'); i = s.index('var COF_TERMS = [')
    for t in json.JSONDecoder().raw_decode(s[s.index('[', i):])[0]:
        n, curto = t['term'], t.get('short', '')
        slug = re.sub(' ', '-', norm(n))
        if not curto or n in ('Split payment', 'Cashback', 'cClassTrib', 'Alíquota de referência',
                         'CBS', 'IBS', 'Imposto Seletivo', 'CST', 'IVA Dual'):  # ja respondidos
            continue
        out.append(item('cof-' + slug, ['O que é %s na calculadora?' % n, 'O que é %s?' % n, 'O que significa %s?' % n,
            'Explique %s' % n, '%s o que é' % n, 'O que quer dizer %s?' % n, 'Para que serve %s?' % n],
            [n.lower(), 'calculadora'], 'calculadora-e-produtos', n, '%s: %s' % (n, t.get('full') or curto),
            'Glossário da Calculadora de Tributos do site', '/calculadora', 'calc-sec-body'))
    gravar('13-termos-da-calculadora.txt', out)

def prazos():
    ws = openpyxl.load_workbook(os.path.join(RAIZ, 'assets/downloads/calendario-prazos-reforma-tributaria.xlsx'))['Exige ação']
    out, n = [], 0
    for r in list(ws.iter_rows(values_only=True))[1:]:
        data, assunto, ident, desc, base = r[0], r[6], r[7], r[8], r[9]
        if not (isinstance(data, datetime.datetime) and assunto and desc and base):
            continue
        n += 1; a = limpo(assunto); d = data.strftime('%d/%m/%Y')
        out.append(item('prz-%02d' % n, ['Qual o prazo: %s?' % a, 'Quando é %s?' % a, 'prazo %s' % a,
            'data %s' % a, 'até quando %s' % a, '%s prazo' % a],
            [a.lower(), 'prazo'], 'prazos', a, '%s. %s: %s' % (d, a, limpo(desc).rstrip('.') + '.'),
            base, '/contador-de-prazos', 'sec-contador'))
    gravar('14-prazos.txt', out)

def main():
    for arq in glob.glob(os.path.join(FONTE, '*.txt')):
        if os.path.basename(arq)[:2] in ('12', '13', '14') or arq.endswith(('modelo.txt', 'sinonimos.txt')):
            continue
        for linha in open(arq, encoding='utf-8'):
            chave, _, valor = linha.partition(':')
            if chave in ('pergunta', 'variacoes'):
                feitas.update(norm(q) for q in valor.split('|'))
    classificacao(); termos(); prazos()

if __name__ == '__main__':
    main()
