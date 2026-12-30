# -*- coding: utf-8 -*-
"""Gera o calendário para download, em PDF e em planilha, a partir dos dados do Contador.

Lê contador-de-prazos/prazos.js e contador-de-prazos/o-que-fazer.json e escreve
assets/downloads/calendario-prazos-reforma-tributaria.pdf e .xlsx, além de ferramentas/calendario.sha256,
que o conferidor usa para saber se o PDF é o dos dados atuais.

Rode depois de mudar um prazo:  python3 ferramentas/gerar_calendario.py
Precisa de Python 3 com openpyxl e reportlab (pip install openpyxl reportlab fonttools brotli).
O nome curto da coluna Assunto fica em ferramentas/calendario-assuntos.json; sem ele, vale o título do card."""
import copy, datetime, hashlib, json, os, re, sys

sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import gerar_o_que_fazer as gof

RAIZ = os.path.dirname(AQUI)
BASE = os.path.join(RAIZ, 'assets', 'downloads', 'calendario-prazos-reforma-tributaria')
MESES = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split()
SECOES = (('Prazos que exigem ação ou preparo', ('agir', 'preparar')), ('Notícias e eventos', ('acompanhar',)))
MARCOS = (
    ('Janeiro', 'Os documentos fiscais seguem o cronograma de cada operação e regime. O destaque de teste pode ser obrigatório antes da cobrança.'),
    ('1º de março', 'Cobrança da CBS, novas alíquotas do IBS e implementação do Imposto Seletivo, conforme acordo homologado no STF e sujeito a referendo.'),
    ('30 de abril', 'Para a competência de março, vence o saldo do IBS. Na CBS, vence o saldo estimado, dispensado se o saldo integral for pago até essa data.'),
    ('31 de maio', 'Vencimento do saldo da CBS de março, considerado o pagamento anterior. O Ato Conjunto 15/2026 exclui débitos de importação de bens materiais.'),
)


def separar(base):
    """Texto da base legal e o endereço oficial, quando houver."""
    m = re.search(r'https?://[^\s<>"]+', base)
    if not m:
        return base, None
    return re.sub(r'[\s:;,]+$', '', base[:m.start()] + base[m.end():]).strip(), re.sub(r'[).,;]+$', '', m.group(0))


def planilha(prazos, regs, cats, hoje):
    import openpyxl
    from openpyxl.utils import get_column_letter
    from openpyxl.worksheet.table import TableColumn
    with open(os.path.join(AQUI, 'calendario-assuntos.json'), encoding='utf-8') as f:
        assuntos = json.load(f)
    wb = openpyxl.load_workbook(BASE + '.xlsx')
    abas = {'Exige ação': ('agir', 'preparar'), 'Notícias e eventos': ('acompanhar',), 'Todos os prazos': ('agir', 'preparar', 'acompanhar')}
    larg = [17, 19, 15, 18, 21, 20, 33, 40, 58, 48, 18, 91, 17, 25, 18]
    for nome, tipos in abas.items():
        ws = wb[nome]
        estilo = [[copy.copy(ws.cell(l, c)._style) for c in range(1, 15)] for l in (2, 3)]
        cab = copy.copy(ws.cell(1, 14)._style)
        itens = [p for p in prazos if regs[p['id']]['tipo'] in tipos]
        ws.delete_rows(2, ws.max_row)
        ws.cell(1, 15, 'O que fazer')._style = cab
        for n, p in enumerate(itens):
            l, r = n + 2, regs[p['id']]
            texto, url = separar(p['base'])
            valores = [datetime.datetime.fromisoformat(p['date']),
                       '=CHOOSE(WEEKDAY(A%d),"domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado")' % l,
                       '=IF(A%d<TODAY(),"Anterior",IF(A%d=TODAY(),"Hoje","Futura"))' % (l, l), '=IF(A%d>=TODAY(),A%d-TODAY(),"")' % (l, l),
                       gof.TIPOS[r['tipo']], cats[p['cat']][0], assuntos.get(str(p['id']), r['titulo']), p['ident'], p['ementa'], texto,
                       '=HYPERLINK("%s","Abrir fonte")' % url if url and len(url) < 250 else None, p['obs'],
                       'Sim' if p.get('recurring') else 'Não', 'Sim' if p.get('pending') else 'Não',
                       '=HYPERLINK("%s%s%d/","O que fazer")' % (gof.SITE, gof.PASTA, p['id'])]
            for c, v in enumerate(valores, 1):
                cel = ws.cell(l, c, v)
                cel._style = copy.copy(estilo[n % 2][min(c, 14) - 1 if c < 15 else 10])
            linhas = max(-(-len(str(v)) // max(1, int(w * 1.05))) for v, w in ((p['ident'], 40), (p['ementa'], 58), (texto, 48), (p['obs'], 91), (valores[6], 33)))
            ws.row_dimensions[l].height = max(34, 16 * linhas + 18)
        for c, w in enumerate(larg, 1):
            ws.column_dimensions[get_column_letter(c)].width = w
        for l in [k for k in ws.row_dimensions if k > len(itens) + 1]:
            del ws.row_dimensions[l]
        t = list(ws.tables.values())[0]
        t.ref = 'A1:O%d' % (len(itens) + 1)
        if t.autoFilter:
            t.autoFilter.ref = t.ref
        if len(t.tableColumns) < 15:
            t.tableColumns.append(TableColumn(id=15, name='O que fazer'))
    ws = wb['Como usar']
    na = sum(1 for p in prazos if regs[p['id']]['tipo'] != 'acompanhar') + 1
    ws['B3'] = 'Prazos da Reforma    /    prazosdareforma.com.br    /    Edição de %d de %s de %d' % (hoje.day, MESES[hoje.month - 1], hoje.year)
    ws['C6'] = 'Reúne os prazos que exigem providência e os que pedem preparo. Filtre por tributo, por tipo ou por data.'
    ws['C14'] = 'Consulte a coluna J para a referência, a coluna K para abrir o documento e a coluna O para ver o que fazer.'
    ws['C17'] = "=COUNT('Exige ação'!A2:A%d)" % na
    ws['C18'] = "=COUNT('Notícias e eventos'!A2:A%d)" % (len(prazos) - na + 2)
    ws['C19'] = "=COUNT('Todos os prazos'!A2:A%d)" % (len(prazos) + 1)
    ws['C20'] = "=COUNTIF('Exige ação'!A2:A%d,\">=\"&TODAY())" % na
    wb.save(BASE + '.xlsx')
    gravar_resultados({n: [p for p in prazos if regs[p['id']]['tipo'] in t] for n, t in abas.items()}, prazos, regs, hoje)


def gravar_resultados(por_aba, prazos, regs, hoje):
    """Guarda o resultado de cada fórmula no arquivo, para aparecer também em visualizadores que não calculam."""
    import zipfile
    from xml.sax.saxutils import escape
    exige = [p for p in prazos if regs[p['id']]['tipo'] != 'acompanhar']
    futuras = sum(1 for p in exige if p['date'] >= hoje.isoformat())
    prontos = [{'C17': len(exige), 'C18': len(prazos) - len(exige), 'C19': len(prazos), 'C20': futuras}]
    for itens in por_aba.values():
        v = {}
        for l, p in enumerate(itens, 2):
            d = datetime.date.fromisoformat(p['date'])
            n = (d - hoje).days
            v['B%d' % l], v['C%d' % l] = gof.SEMANA[d.weekday()], 'Anterior' if n < 0 else 'Futura' if n else 'Hoje'
            v['D%d' % l], v['K%d' % l], v['O%d' % l] = (n if n >= 0 else ''), 'Abrir fonte', 'O que fazer'
        prontos.append(v)
    with zipfile.ZipFile(BASE + '.xlsx') as z:
        partes = [(i, z.read(i.filename)) for i in z.infolist()]

    def resultado(v):
        def troca(m):
            if m.group(1) not in v:
                return m.group(0)
            r = v[m.group(1)]
            atributos = re.sub(r'\s+t="[^"]*"', '', m.group(2)) + ('' if isinstance(r, int) else ' t="str"')
            return '<c r="%s"%s>%s<v>%s</v></c>' % (m.group(1), atributos, m.group(3), escape(str(r)))
        return troca
    with zipfile.ZipFile(BASE + '.xlsx', 'w', zipfile.ZIP_DEFLATED) as z:
        for i, corpo in partes:
            m = re.fullmatch(r'xl/worksheets/sheet(\d)\.xml', i.filename)
            if m:
                corpo = re.sub(r'<c r="([A-Z]+\d+)"([^>]*)>(<f>.*?</f>)<v\s*/?>(?:</v>)?</c>', resultado(prontos[int(m.group(1)) - 1]), corpo.decode('utf-8')).encode('utf-8')
            z.writestr(i, corpo)


def fontes():
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    win, lin = 'C:/Windows/Fonts/', '/usr/share/fonts/truetype/'
    for nome, op in (('Texto', (win + 'arial.ttf', lin + 'liberation/LiberationSans-Regular.ttf', '/Library/Fonts/Arial.ttf')),
                     ('Texto-Forte', (win + 'arialbd.ttf', lin + 'liberation/LiberationSans-Bold.ttf', '/Library/Fonts/Arial Bold.ttf')),
                     ('Titulo', (win + 'georgiab.ttf', lin + 'gelasio/Gelasio-Bold.ttf', lin + 'liberation/LiberationSerif-Bold.ttf', '/Library/Fonts/Georgia Bold.ttf'))):
        achada = next((c for c in op if os.path.isfile(c)), None)
        if not achada:
            raise SystemExit('ERRO: nenhuma fonte encontrada para ' + nome)
        if nome == 'Titulo':
            try:  # a mesma letra dos títulos do site, quando houver fonttools e brotli
                import io
                from fontTools.ttLib import TTFont as Fonte
                f, pronta = Fonte(os.path.join(RAIZ, 'assets', 'fontes', 'playfair-display-latin-700-normal.woff2')), io.BytesIO()
                f.flavor = None
                f.save(pronta)
                pronta.seek(0)
                achada = pronta
            except Exception:
                pass
        pdfmetrics.registerFont(TTFont(nome, achada))


def pdf(prazos, regs, cats, hoje):
    from reportlab.lib.colors import HexColor
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.pdfgen import canvas
    from reportlab.platypus import Paragraph
    fontes()
    AZUL, COBRE, LINK, CINZA, FIO, FUNDO = (HexColor(c) for c in ('#142843', '#c0431a', '#245987', '#53667e', '#dce5ee', '#f5f7fa'))
    L, A = A4
    M = 36
    est = lambda nome, fonte, corpo, entre, cor: ParagraphStyle(nome, fontName=fonte, fontSize=corpo, leading=entre, textColor=cor)
    forte, texto, ref = est('f', 'Texto-Forte', 11, 14, AZUL), est('t', 'Texto', 9.6, 13.4, HexColor('#12233b')), est('r', 'Texto', 8.4, 11.4, CINZA)
    data = '%d de %s de %d' % (hoje.day, MESES[hoje.month - 1], hoje.year)
    esc = lambda t: t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    X = M + 128
    grupos = [(t, [p for p in prazos if regs[p['id']]['tipo'] in tipos]) for t, tipos in SECOES]

    def bloco(p):
        base, url = separar(p['base'])
        partes = [Paragraph(esc(p['ementa']), forte), Paragraph(esc(p['obs']), texto),
                  Paragraph('<a href="%s" color="#245987">Fonte / %s</a>' % (esc(url), esc(base)) if url else 'Referência / ' + esc(base), ref),
                  Paragraph('<a href="%s%s%d/" color="#c0431a"><b>O que fazer</b></a>' % (gof.SITE, gof.PASTA, p['id']), est('l', 'Texto-Forte', 9, 12, COBRE))]
        alt = [x.wrap(L - M - X, 9999)[1] for x in partes]
        return partes, alt, sum(alt) + 4 * 3 + 26

    # distribui os blocos nas páginas antes de desenhar, para saber o total e onde cada parte começa
    paginas = []
    for s, (titulo, itens) in enumerate(grupos):
        y, atual = A - 118, []
        for p in itens:
            b = bloco(p)
            if atual and y - b[2] < 62:
                paginas.append((s, atual))
                y, atual = A - 118, []
            atual.append((p, b, y))
            y -= b[2]
        paginas.append((s, atual))
    total = len(paginas) + 1
    comeco = [next(i for i, (s, _) in enumerate(paginas) if s == k) + 2 for k in range(len(grupos))]

    c = canvas.Canvas(BASE + '.pdf', pagesize=A4, invariant=1)
    c.setTitle('Calendário de prazos da Reforma Tributária | 2023 a 2033')
    c.setAuthor('Prazos da Reforma')
    c.setSubject('Prazos do IBS, da CBS e do Imposto Seletivo')

    def rodape(n):
        c.setStrokeColor(FIO); c.line(M, 46, L - M, 46)
        c.setFont('Texto', 8.4); c.setFillColor(CINZA); c.drawString(M, 31, 'prazosdareforma.com.br   /   ' + data)
        c.setFont('Texto-Forte', 8.4); c.setFillColor(AZUL); c.drawRightString(L - M, 31, '%02d   /   %02d' % (n, total))

    c.setFillColor(AZUL); c.rect(0, A - 242, L, 242, stroke=0, fill=1)
    c.setFillColor(COBRE); c.rect(M, A - 46, 34, 4, stroke=0, fill=1)
    c.setFillColor(HexColor('#ffffff')); c.setFont('Texto-Forte', 9.5)
    c.drawString(M, A - 72, 'PRAZOS DA REFORMA     /     EDIÇÃO DE %02d.%02d.%d' % (hoje.day, hoje.month, hoje.year))
    c.setFont('Titulo', 33); c.drawString(M, A - 132, 'Calendário de prazos'); c.drawString(M, A - 173, 'da Reforma Tributária')
    c.setFont('Texto', 12); c.drawString(M, A - 213, '2023 a 2033     /     %d registros em ordem de data por seção' % len(prazos))
    y = A - 268
    for k, (titulo, itens) in enumerate(grupos):
        c.setFillColor(FUNDO); c.roundRect(M, y - 50, L - 2 * M, 50, 8, stroke=0, fill=1)
        c.setFillColor(COBRE); c.setFont('Titulo', 20); c.drawString(M + 14, y - 32, str(len(itens)))
        c.setFillColor(AZUL); c.setFont('Texto-Forte', 12.5); c.drawString(M + 60, y - 30, titulo)
        c.setFont('Texto-Forte', 9.5); c.setFillColor(LINK); c.drawRightString(L - M - 14, y - 29, 'Página %02d' % comeco[k])
        c.linkAbsolute('', 'parte%d' % k, (M, y - 50, L - M, y))
        y -= 59
    c.setFillColor(AZUL); c.setFont('Titulo', 18); c.drawString(M, y - 34, 'Marcos do primeiro semestre de 2027')
    y -= 62
    for nome, t in MARCOS:
        par = Paragraph(esc(t), texto); _, h = par.wrap(L - M - X, 999)
        c.setFillColor(COBRE); c.rect(M, y - 38, 3, 38, stroke=0, fill=1)
        c.setFillColor(AZUL); c.setFont('Texto-Forte', 10.5); c.drawString(M + 12, y - 11, nome)
        par.drawOn(c, X, y - h)
        y -= 55
    aviso = Paragraph('Uma data pode indicar início de efeitos, competência, publicação ou vencimento. Confira o alcance da regra antes de agir. '
                      'As referências em azul abrem a fonte, e o link em cobre abre o passo a passo no site.', texto)
    _, h = aviso.wrap(L - 2 * M - 28, 999)
    c.setFillColor(FUNDO); c.roundRect(M, y - h - 36, L - 2 * M, h + 26, 8, stroke=0, fill=1)
    aviso.drawOn(c, M + 14, y - h - 23)
    rodape(1); c.showPage()

    for n, (s, itens) in enumerate(paginas, 2):
        c.setFillColor(AZUL); c.rect(0, A - 5, L, 5, stroke=0, fill=1)
        c.setFont('Texto-Forte', 8.4); c.setFillColor(CINZA); c.drawString(M, A - 38, 'PRAZOS DA REFORMA     /     CALENDÁRIO')
        c.setFillColor(AZUL); c.drawRightString(L - M, A - 38, '%02d   /   %02d' % (s + 1, len(grupos)))
        c.setFont('Titulo', 21); c.drawString(M, A - 77, grupos[s][0])
        if n == comeco[s]:
            c.bookmarkPage('parte%d' % s); c.addOutlineEntry(grupos[s][0], 'parte%d' % s, 0)
        for p, (partes, alt, tam), y in itens:
            c.setStrokeColor(FIO); c.line(M, y + 12, L - M, y + 12)
            a, m, d = p['date'].split('-')
            c.setFillColor(COBRE); c.setFont('Texto-Forte', 11); c.drawString(M, y - 10, '%s/%s/%s' % (d, m, a))
            c.setFillColor(AZUL); c.setFont('Texto-Forte', 8.6); yy = y - 25
            for t in [cats[p['cat']][0]] + (['Recorrente'] if p.get('recurring') else []) + (['Regulamentação pendente'] if p.get('pending') else []):
                c.drawString(M, yy, t); yy -= 13
            yy = y
            for x, h in zip(partes, alt):
                x.drawOn(c, X, yy - h); yy -= h + 4
        rodape(n); c.showPage()
    c.save()
    return total


def main():
    prazos, regs, cats = gof.dados()
    hoje = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).date()
    planilha(prazos, regs, cats, hoje)
    n = pdf(prazos, regs, cats, hoje)
    itens = gof.lista.prazos(gof.ler('contador-de-prazos/prazos.js'))
    with open(BASE + '.pdf', 'rb') as f:
        resumo = hashlib.sha256(json.dumps(itens, sort_keys=True).encode() + f.read()).hexdigest()
    with open(os.path.join(AQUI, 'calendario.sha256'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(resumo + '\n')
    print('Calendário escrito: %d prazos, PDF com %d páginas e planilha.' % (len(prazos), n))


if __name__ == '__main__':
    main()
