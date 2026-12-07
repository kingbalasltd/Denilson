#!/usr/bin/env python3
"""Merges dataset.json + proof/index.json -> data/*.csv, messages/*, index.html"""
import csv, json, os, re, urllib.parse, datetime, html
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
D = json.load(open(os.path.join(HERE, 'dataset.json')))
PIDX = json.load(open(os.path.join(ROOT, 'proof', 'index.json'))) if os.path.exists(os.path.join(ROOT, 'proof', 'index.json')) else {}
EUR = 70.4  # MT per € (implied by ANE figures: 20 618 846 181 MT = €292,8 M)
TODAY = '2026-12-07'
SENDER_PHONE = '+258 83 108 5097'
P, CO = D['projects'], D['companies']

def pstat(pid):
    r = PIDX.get(pid)
    return (r or {}).get('status', 'pending')
# ---------------------------------------------------------------- projects
for p in P:
    r = PIDX.get(p['id'], {})
    p['proof_status'] = r.get('status', 'pending')
    p['verified'] = 'yes' if p['proof_status'] == 'ok' else 'no'
    p['quote'] = r.get('quote', '')
    p['proof_crop'] = ('proof/' + r['crop']) if r.get('crop') else ''
    p['proof_full'] = ('proof/' + r['full']) if r.get('full') else ''
    p['captured'] = r.get('captured', '')
    p['contractor'] = ' + '.join(CO[k]['name'] for k in p['companies'] if k in CO)
    p['tender'] = p['status'].startswith('Concurso') or 'Propostas fechadas' in p['status']
    p['private'] = 'Privado' in p['sector']
    if p['province'] in ('', '—'): p['province'] = 'Não indicado'

# ---------------------------------------------------------------- companies + contacts
for k, c in CO.items():
    c['projects'] = [p['id'] for p in P if k in p['companies']]
    out = []
    for i, (f, v, src, conf, needle) in enumerate(c['contacts']):
        r = PIDX.get(f'C-{k}-{i}', {})
        d = re.sub(r'\D', '', v)
        wa = ''
        if f == 'mobile' and d.startswith('258') and len(d) == 12 and d[3] == '8': wa = d
        out.append(dict(field=f, value=v, source_url=src, confidence=conf, date_checked=(r.get('captured', '')[:10] or TODAY),
                        proof_status=r.get('status', 'pending'), proof_crop=('proof/' + r['crop']) if r.get('crop') else '',
                        whatsapp_digits=wa, whatsapp_status=('mobile – WhatsApp não confirmado' if wa else '')))
    c['contact_rows'] = out
    c['total_value'] = sum((p['value_mt'] or 0) for p in P if p['id'] in c['projects'])

def main_project(c):
    ps = [p for p in P if p['id'] in c['projects'] and not p['private'] and not p['tender']] or [p for p in P if p['id'] in c['projects']]
    return sorted(ps, key=lambda p: -(p['value_mt'] or 0))[0] if ps else None

# ---------------------------------------------------------------- messages
def msgs(c):
    p = main_project(c)
    if not p: return None
    emp = c['name'].split(' (')[0]
    proj = p['project'].split(' (')[0] if len(p['project']) < 90 else p['project'][:87].rsplit(' ', 1)[0] + '…'
    prov = p['province']; km = p['km']
    n = len(c['projects'])
    mais = 'Mais Estradas' in p['client']
    wb = p['origin'] == 'worldbank'
    sig_pt = f"Bilal Adamo\nKingBalas Ltd — Beira, Moçambique\nWhatsApp: {SENDER_PHONE}"
    sig_en = f"Bilal Adamo\nKingBalas Ltd — Beira, Mozambique\nWhatsApp: {SENDER_PHONE}"
    if c.get('warm'):
        wpt = (f"Olá, equipa {emp}! 👋\nAqui é o Bilal, da KingBalas.\nMuitos parabéns pelo troço {proj} da N282 — grande conquista! 🎉\n"
               f"Com a mobilização prevista para o 1.º trimestre de 2027, se quiserem podemos preparar já o controlo dos camiões, máquinas e combustível dessa frente de obra no sistema.\n"
               f"Quando tiverem 10 minutos, combinamos um café aqui na Beira?")
        ept = (f"Assunto: Parabéns pelo {proj}\n\nOlá equipa {emp},\n\nOs nossos sinceros parabéns pela adjudicação do troço {proj} ({km} km, {prov}), no programa Mais Estradas 2031.\n\n"
               f"Como já trabalhamos juntos, teríamos todo o gosto em preparar, antes da mobilização (1.º trimestre de 2027), o controlo de camiões, máquinas, combustível e materiais para esta frente de obra — com relatórios diários no telemóvel.\n\n"
               f"Podemos marcar 15 minutos para conversar, presencialmente na Beira?\n\nUm abraço,\n{sig_pt}")
        return dict(project=p, wa_pt=wpt, em_pt=ept, wa_en='', em_en='', subj_pt=f"Parabéns pelo {proj}", subj_en='')
    where_pt = f"{proj} ({prov})"
    if mais:
        hook_pt = f"Parabéns pela adjudicação do troço {where_pt} — vimos a notícia da adjudicação da ANE."
        hook_en = f"Congratulations on winning the {proj} lot in {prov} — we saw the ANE award news."
        when_pt = "Com o arranque previsto para o 1.º trimestre de 2027, criamos"
        when_en = "With works due to start in Q1 2027, we build"
        when_e_pt = "Com a mobilização prevista para o 1.º trimestre de 2027, este é o momento certo para começar com controlo total."
        when_e_en = "With mobilisation expected in Q1 2027, now is the right moment to start with full control."
        prog_pt = f", no âmbito do programa Mais Estradas 2031"; prog_en = " under the Mais Estradas 2031 programme"
    else:
        src_pt = 'vimos o registo de adjudicação do Banco Mundial' if wb else 'vimos a notícia'
        src_en = 'we saw the World Bank award record' if wb else 'we saw the news'
        hook_pt = f"Parabéns pela obra {where_pt} — {src_pt}." + (f" E pelas outras {n-1} obras adjudicadas." if n > 1 else '')
        hook_en = f"Congratulations on the {proj} contract in {prov} — {src_en}." + (f" And on your {n-1} other awards." if n > 1 else '')
        when_pt = "Criamos"; when_en = "We build"
        when_e_pt = "Quanto mais cedo a obra começa com controlo, menos combustível, horas de máquina e material se perdem."
        when_e_en = "The earlier a site starts with proper control, the less fuel, machine hours and material go missing."
        prog_pt = prog_en = ''
    kmtxt_pt = f"{km} km, " if km else ''; kmtxt_en = kmtxt_pt
    wpt = (f"Bom dia, equipa {emp} 👋\nSou o Bilal, da KingBalas Ltd (Beira).\n{hook_pt}\n"
           f"{when_pt} sistemas à medida para obras: controlo de camiões e máquinas, combustível, materiais e relatórios diários da frente de obra — tudo no telemóvel.\n"
           f"Posso mostrar uma demo de 10 minutos esta semana? Se não for do vosso interesse, é só dizer e não voltamos a contactar.")
    wen = (f"Hi {emp} team 👋\nI'm Bilal from KingBalas Ltd in Beira.\n{hook_en}\n"
           f"{when_en} custom site systems: truck & equipment tracking, fuel control, materials and daily site reports — all from your phone.\n"
           f"Could I show you a 10-minute demo this week? If it's not relevant, just say so and we won't message again.")
    subj_pt = f"{proj}: controlo de frota e obra desde o primeiro dia"
    subj_en = f"{proj}: fleet and site control from day one"
    ept = (f"Exmos. Senhores da {emp},\n\nOs nossos parabéns pela adjudicação de {proj} ({kmtxt_pt}{prov}){prog_pt}.\n\n"
           f"Somos a KingBalas Ltd, empresa de software sediada na Beira. Desenvolvemos sistemas à medida para empresas de construção e transporte:\n"
           f"• Controlo de camiões e máquinas (horas, viagens, avarias)\n• Gestão de combustível e materiais por frente de obra\n• Relatórios diários com fotos, acessíveis no telemóvel e no escritório\n\n"
           f"{when_e_pt}\n\nTeríamos todo o gosto em apresentar uma demonstração de 10–15 minutos (presencial na Beira ou online). Que dia vos daria jeito esta semana ou na próxima?\n\n"
           f"Com os melhores cumprimentos,\n{sig_pt}\n\nSe preferir não receber mais mensagens nossas, basta responder \"remover\".")
    een = (f"Dear {emp} team,\n\nCongratulations on being awarded {proj} ({kmtxt_en}{prov}){prog_en}.\n\n"
           f"KingBalas Ltd is a software company based in Beira. We build custom systems for construction and transport companies:\n"
           f"• Truck and equipment tracking (hours, trips, breakdowns)\n• Fuel and materials control per work front\n• Daily site reports with photos, on phone and desktop\n\n"
           f"{when_e_en}\n\nWe'd be glad to give you a 10–15 minute demo, in person in Beira or online. Which day would suit you this week or next?\n\n"
           f"Kind regards,\n{sig_en}\n\nIf you'd rather not hear from us again, just reply \"remove\".")
    return dict(project=p, wa_pt=wpt, wa_en=wen, em_pt=ept, em_en=een, subj_pt=subj_pt, subj_en=subj_en)

OUTREACH = []; MSG = {}
for k, c in CO.items():
    m = msgs(c)
    if not m: continue
    MSG[k] = m
    langs = ['en'] if c['lang'] == 'en' else ['pt']
    if c['lang'] == 'en' and c['origin'] != 'China': langs = ['en', 'pt']
    if c.get('warm'): langs = ['pt']
    phones = [x for x in c['contact_rows'] if x['whatsapp_digits']]
    emails = [x for x in c['contact_rows'] if x['field'] == 'email']
    for L in langs:
        body_wa = m['wa_' + L]; body_em = m['em_' + L]; subj = m['subj_' + L]
        if phones:
            for ph in phones: OUTREACH.append(dict(company=c['name'], channel='whatsapp', lang=L, to=ph['value'], subject='', body=body_wa))
        if emails:
            for em in emails: OUTREACH.append(dict(company=c['name'], channel='email', lang=L, to=em['value'], subject=subj, body=body_em))
        if not phones and not emails:
            OUTREACH.append(dict(company=c['name'], channel='(sem contacto)', lang=L, to='not found', subject=subj, body=body_wa))
    c['msg'] = dict(lang=langs[0], wa=m['wa_' + langs[0]], em=m['em_' + langs[0]], subj=m['subj_' + langs[0]],
                    wa_alt=(m['wa_pt'] if langs[0] == 'en' and m['wa_pt'] else ''), project=m['project']['project'])

# ---------------------------------------------------------------- files
os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True); os.makedirs(os.path.join(ROOT, 'messages'), exist_ok=True)
def wcsv(name, rows, cols):
    with open(os.path.join(ROOT, name), 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction='ignore'); w.writeheader()
        for r in rows: w.writerow(r)
wcsv('data/projects.csv', [dict(p, value_mt=(f"{p['value_mt']:.2f}" if p['value_mt'] else ''), companies=';'.join(p['companies'])) for p in P],
     ['id','project','contractor','companies','province','sector','status','award_date','value_mt','value_text','km','client','source_url','verified','proof_status','quote','captured','proof_crop','proof_full','notes','origin'])
crow = []
for c in CO.values():
    def first(f): return next((x for x in c['contact_rows'] if x['field'] == f), None)
    ph = first('phone'); mo = first('mobile'); em = first('email')
    crow.append(dict(key=c['key'], company=c['name'], origin=c['origin'], projects_won=len(c['projects']), total_value_mt=f"{c['total_value']:.0f}",
        phone=ph['value'] if ph else 'not found', phone_source=ph['source_url'] if ph else '', phone_confidence=ph['confidence'] if ph else '', phone_date_checked=ph['date_checked'] if ph else '',
        mobile=mo['value'] if mo else 'not found', whatsapp_status=(mo['whatsapp_status'] if mo else ''), mobile_source=mo['source_url'] if mo else '', mobile_confidence=mo['confidence'] if mo else '', mobile_date_checked=mo['date_checked'] if mo else '',
        email=em['value'] if em else 'not found', email_source=em['source_url'] if em else '', email_confidence=em['confidence'] if em else '', email_date_checked=em['date_checked'] if em else '',
        address=c['address'] or 'not found', address_source=c['address_source'], notes=c['notes'], warm_client='yes' if c.get('warm') else ''))
wcsv('data/companies.csv', crow, list(crow[0].keys()))
wcsv('data/contacts_long.csv', [dict(company=c['name'], **x) for c in CO.values() for x in c['contact_rows']], ['company','field','value','whatsapp_status','confidence','source_url','date_checked','proof_status','proof_crop'])
wcsv('data/clients.csv', [dict(body=a, phone=b or 'not found', email=c_ or 'not found', address=d, source_url=e) for a, b, c_, d, e in D['clients']], ['body','phone','email','address','source_url'])
srcs = sorted({p['source_url'] for p in P} | {x['source_url'] for c in CO.values() for x in c['contact_rows']})
json.dump([dict(url=u, used_by=[p['id'] for p in P if p['source_url'] == u] + [c['key'] for c in CO.values() for x in c['contact_rows'] if x['source_url'] == u]) for u in srcs],
          open(os.path.join(ROOT, 'data/sources.json'), 'w'), ensure_ascii=False, indent=1)
wcsv('messages/outreach.csv', OUTREACH, ['company','channel','lang','to','subject','body'])
def md(name, key, title, subjkey=None):
    with open(os.path.join(ROOT, 'messages', name), 'w') as f:
        f.write(f"# {title}\n\nGerado {TODAY}. Rever antes de enviar. Não foi enviada nenhuma mensagem.\n\n")
        for k, m in MSG.items():
            if not m.get(key): continue
            c = CO[k]
            to = [x['value'] for x in c['contact_rows'] if (x['whatsapp_digits'] if 'wa' in key else x['field'] == 'email')]
            f.write(f"## {c['name']}\n*Obra: {m['project']['project']} · Para: {', '.join(to) or 'contacto não encontrado'}*\n\n")
            if subjkey: f.write(f"**Assunto:** {m[subjkey]}\n\n")
            f.write("```\n" + m[key] + "\n```\n\n")
md('whatsapp_pt.md', 'wa_pt', 'WhatsApp — Português'); md('whatsapp_en.md', 'wa_en', 'WhatsApp — English')
md('email_pt.md', 'em_pt', 'Email — Português', 'subj_pt'); md('email_en.md', 'em_en', 'Email — English', 'subj_en')

# ---------------------------------------------------------------- html payload
def jp(p): return {k: p[k] for k in ['id','project','contractor','companies','province','sector','status','award_date','value_mt','value_text','km','client','source_url','verified','proof_status','quote','captured','proof_crop','proof_full','notes','lat','lon','tender','private']}
def jc(c):
    return dict(key=c['key'], name=c['name'], origin=c['origin'], address=c['address'], address_source=c['address_source'], notes=c['notes'], warm=bool(c.get('warm')),
                projects=c['projects'], total=c['total_value'], contacts=c['contact_rows'], msg=c.get('msg'))
payload = dict(projects=[jp(p) for p in P], companies=sorted([jc(c) for c in CO.values()], key=lambda c: (-c['warm'], -c['total'])),
               clients=D['clients'], eur=EUR, generated=TODAY)
tpl = open(os.path.join(HERE, 'template.html'), encoding='utf-8').read()
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(tpl.replace('/*__DATA__*/null', json.dumps(payload, ensure_ascii=False).replace('</', '<\\/')))
print('projects', len(P), 'verified', sum(p['verified'] == 'yes' for p in P), '| companies', len(CO), '| outreach rows', len(OUTREACH))
print('proof status', {s: sum(1 for p in P if p['proof_status'] == s) for s in set(p['proof_status'] for p in P)})
