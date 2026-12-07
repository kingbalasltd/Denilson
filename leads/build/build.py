#!/usr/bin/env python3
"""Builds leads/data/*.csv and build/jobs.json from the seed rows, the World Bank
contract-award records and the curated company contacts.
Run again after proof capture with --final to merge the verification results."""
import csv, json, re, sys, unicodedata, os, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, 'data')
os.makedirs(DATA, exist_ok=True)
TODAY = '2026-12-07'

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:40]

# ---------------------------------------------------------------- seed + news rows
CM = 'https://clubofmozambique.com/news/mozambique-ane-awards-20-6-billion-meticais-for-inhambane-and-sofala-road-contracts/'
RTP = 'https://www.rtp.pt/noticias/economia/mocambique-reabilita-240-quilometros-de-estradas-no-centro-do-pais-por-179-7-me_n1776769'
MOZ24 = 'https://moz24h.co.mz/ane-adjudica-quase-99-mil-milhoes-de-meticais-para-tres-estradas-em-cabo-delgado/'
# fields: id, project, contractor(s) [company keys], province, sector, status, value_mt, value_text, km, client, source, needles
P = []
def add(id, project, companies, province, sector, status, value_mt, value_text, km, client, source, needles, notes='', lat=None, lon=None, award_date=''):
    P.append(dict(id=id, project=project, companies=companies, province=province, sector=sector, status=status,
                  value_mt=value_mt, value_text=value_text, km=km, client=client, source_url=source,
                  needles=needles, notes=notes, lat=lat, lon=lon, award_date=award_date, origin='seed/news'))

add('S01','N282 Dondo–Semacuze (pavimentação)',['zhongmei'],'Sofala','Estradas','Adjudicado',2827507108,'2 827 507 108 MT (€40,1 M)',50,'ANE – Mais Estradas 2031',CM,['Dondo-Semacuze','Dondo–Semacuze','Zhongmei'],'Obras previstas a partir do 1.º trimestre 2027',-19.55,34.75,'2026-10')
add('S02','N282 Semacuze–Muanza',['zhongmei'],'Sofala','Estradas','Adjudicado',2860017657,'2 860 017 657 MT (€40,6 M)',50,'ANE – Mais Estradas 2031',CM,['Semacuze-Muanza','Semacuze–Muanza','Zhongmei'],'',-19.1,34.75,'2026-10')
add('S03','N282 Muanza–Inhaminga',['mzansi'],'Sofala','Estradas','Adjudicado',2472456197,'2 472 456 197 MT (€35,1 M)',50,'ANE – Mais Estradas 2031',CM,['Mzansi'],'',-18.7,34.95,'2026-10')
add('S04','N282 Inhaminga–Matondo',['portocargas'],'Sofala','Estradas','Adjudicado',2354058210,'2 354 058 210 MT (€33,4 M)',50,'ANE – Mais Estradas 2031',CM,['Portocargas','Porto Cargas','Inhaminga-Matondo'],'Portocargas já é cliente da KingBalas',-18.3,35.0,'2026-10')
for i,(sec,v,vt,km,lat,lon) in enumerate([('R444 Sitila–Funhalouro',2469027132,'2 469 027 132 MT (€35,0 M)',70,-23.3,34.6),('R444 Massinga–Sitila',1612980998,'1 612 980 998 MT (€22,9 M)',40,-23.35,35.1),('N222 Mapinhane–Macumene',1946521803,'1 946 521 803 MT (€27,6 M)',58,-22.3,35.1),('N222 Macumene–Mabote',1839547916,'1 839 547 916 MT (€26,1 M)',57,-22.1,34.6),('R483 Inharrime–Panda',2236729159,'2 236 729 159 MT (€31,8 M)',60,-24.4,34.8)]):
    add(f'S{5+i:02d}',sec,['maripoma','ccbuilding','gwic'],'Inhambane','Estradas','Adjudicado',v,vt,km,'ANE – Mais Estradas 2031',CM,['Maripoma'],'Consórcio Maripoma (MZ e Gana), CC Building, GWIC Moçambique',lat,lon,'2026-10')
for i,(sec,co,v,km,lat,lon) in enumerate([('N324 Namacurra–Macuse','chico',3338.8e6,46,-17.6,37.0),('N324 Malei–Maganja da Costa','chico',3121.2e6,56,-17.3,37.4),('N324 Maganja da Costa–Rio Muedebo','nasser',1911.9e6,40,-17.2,37.6),('N324 Rio Muedebo–Rio Munhiga','nasser',2452.5e6,49,-17.0,38.0),('N324 Rio Munhiga–Pebane','nasser',2329.8e6,49,-17.1,38.1)]):
    vt = f"{v/1e6:,.1f} M MT".replace(',', ' ').replace('.', ',')
    add(f'S{10+i:02d}',sec,[co],'Zambézia','Estradas','Adjudicado',v,vt,km,'ANE – Mais Estradas 2031',RTP,['Henan' if co=='chico' else 'Nasser'],'Mobilização prevista no 1.º trimestre 2027',lat,lon,'2026-11')
add('S15','N301 Matambo–Marara (reabilitação, portagem, pontes)',['chico'],'Tete','Estradas','Em curso',None,'—',None,'ANE','https://www.chinadaily.com.cn/a/202603/20/WS69bcb4dba310d6866eb3ee95.html',['CHICO','Henan','Matambo'],'',-16.0,33.0)
add('S16','Drenagem pluvial da Beira – Fase 2',['zhongmei'],'Sofala','Drenagem','Em curso',30788481*63.9,'USD 30 788 481 (≈ 1,97 mil M MT)',None,'Banco Mundial P171040','https://projects.worldbank.org/en/projects-operations/procurement-detail/OP00277802',['ZHONGMEI ENGINEERING GROUP','Zhongmei'],'Adjudicado Mar 2024 à JV Zhongmei + Jiangxi Water and Hydropower Construction Group (registo BM). Fonte original (allbusiness.africa) bloqueia navegadores automáticos',-19.83,34.85)
add('S17','Protecção costeira da Beira',['mhk'],'Sofala','Protecção costeira','Em curso (NÃO CONFIRMADO)',None,'—',None,'AIAS / Banco Mundial IDA-D5190','https://projects.worldbank.org/en/projects-operations/procurement-detail/OP00334641',['Coastal Protection'],'Concurso BM lançado Jan 2025. Empreiteiro NÃO confirmado: a menção a MHK Buildcon/AMPS vem só de um documento no Scribd (fonte fraca); nenhum registo de adjudicação público encontrado',-19.82,34.86)
add('S18','Reassentamento do Estoril, Beira: infra-estruturas + 99 casas',['sogecoa'],'Sofala','Habitação','Adjudicado',368385016.21,'368 385 016 MT',None,'Banco Mundial P171040','https://projects.worldbank.org/en/projects-operations/procurement-detail/OP00411911',['SOGECOA'],'',-19.8,34.88,'2025-11')
add('S19','Estrada alternativa de acesso ao Porto da Beira + Terminal Logístico do Dondo (PPP ~USD 160 M)',['zhongmei','unionportlink'],'Sofala','Estradas / Logística','Acordos assinados',None,'~USD 160 M',None,'Governo (PPP)','https://clubofmozambique.com/news/mozambique-picks-chinese-investors-to-build-one-stop-border-post/',['Zhongmei','Union Portlink'],'',-19.65,34.8)
add('S20','Posto fronteiriço de paragem única de Machipanda (PPP)',['zhongmei','unionportlink'],'Manica','Fronteira / Edifícios','Empreiteiro seleccionado',None,'—',None,'Governo (PPP)','https://clubofmozambique.com/news/mozambique-picks-chinese-investors-to-build-one-stop-border-post/',['Machipanda'],'',-18.98,32.73)
add('S21','Drenagem da Baixa de Maputo – Sistema 1',['motaengil'],'Maputo Cidade','Drenagem','Em curso (pode estar a terminar)',1174334368+12367999.92*63.9,'1 174 334 368 MT + USD 12 367 999,92',None,'CM Maputo / Banco Mundial P171449','https://projects.worldbank.org/en/projects-operations/procurement-detail/OP00293587',['MOTA-ENGIL','Mota-Engil','MOTA ENGIL'],'Adjudicado Mai 2024, 18 meses. Contrato misto MZN + USD (USD convertido a ~63,9 MT para o total)',-25.97,32.57,'2024-05')
add('S22','Afungi Área 4 – obras iniciais (PRIVADO, GNL)',['motaengil','bonatti'],'Cabo Delgado','Privado (GNL)','Em curso',None,'USD 207 M (€178 M)',None,'Mozambique Rovuma Venture (ExxonMobil) — PRIVADO','https://eco.sapo.pt/2026/09/07/mota-engil-assina-contrato-de-178-milhoes-de-euros-em-mocambique/',['Mota-Engil','Bonatti'],'Projecto privado, não público',-10.85,40.5,'2026-09')
add('S23','N1 Benfica–Zimpeto (6,7 km) e 3 de Fevereiro–Incoluane (17 km)',[],'Maputo Cidade','Estradas','Em contratação (empreiteiro não divulgado)',None,'USD 50 M (Fundo Saudita)',23.7,'ANE','https://clubofmozambique.com/news/mozambique-ane-to-continue-patching-n1-potholes-until-permanent-rehabilitation/',['Zimpeto','Saudi'],'Nenhuma fonte pública nomeia o empreiteiro (Dez 2026)',-25.87,32.55)
for i,(sec,v,km,lat,lon) in enumerate([('R698 Montepuez–Namuno',3620761489.80,62,-13.2,39.3),('R760 Mecúfi–Mazeze',3396371772.54,75,-13.3,40.3),('R760 Mazeze–Chiúre',2864754317.02,60,-13.4,39.9)]):
    vt = f"{v:,.0f} MT".replace(',', ' ')
    add(f'S24{"abc"[i]}',sec,['varinda'],'Cabo Delgado','Estradas','Adjudicado',v,vt,km,'ANE – Mais Estradas 2031',MOZ24,['VARINDA','Varinda'],'Total dos 3 lotes: 9 881 887 579 MT (197 km). O valor de 9,4 mil M na lista inicial estava errado',lat,lon,'2026-10')
add('S25','Nametil–Moma (131 km: Nametil–Chalaua, Chalaua–Moma)',[],'Nampula','Estradas','Concurso',None,'—',131,'ANE','https://www.wamphulafax.co.mz/2026/07/24/asfaltagem-da-estrada-nametil-moma-mais-perto-de-se-tornar-realidade/',['Moma'],'Concurso lançado Jul 2026; adjudicação ainda não publicada',-16.0,39.2)
add('S26','N1 Inchope–Gorongosa (concepção e construção)',[],'Sofala','Estradas','Concurso (propostas até 05/01/2027)',None,'—',70,'ANE / Banco Mundial P174639','https://projects.worldbank.org/en/projects-operations/procurement-detail/OP00480107',['Inchope'],'Oportunidade futura. Data-limite 05/01/2027 segundo GTAI',-18.9,34.1)
add('S27','N1 Chimuara–Nicoadala, Lotes 1 e 2 (concepção e construção)',[],'Zambézia','Estradas','Concurso',None,'—',165,'ANE / Banco Mundial P174639','https://projects.worldbank.org/en/projects-operations/procurement-detail/OP00478521',['Chimuara','Nicoadala'],'Oportunidade futura. Lote 1: https://projects.worldbank.org/en/projects-operations/procurement-detail/OP00474905',-17.6,36.4)
add('S28','41 pontes metálicas (3 226 m) – Estradas Resilientes do Norte',[],'Niassa, Nampula, Cabo Delgado, Zambézia','Pontes','Concurso',None,'—',None,'ANE / Banco Mundial P500488','https://www.rtp.pt/noticias/economia/mocambique-lanca-concursos-para-41-pontes-metalicas-somando-3-226-metros_n1783059',['41 pontes','3.226'],'Oportunidade futura',-14.5,38.5)
add('S29','Ponte Natete (N13, Ribáuè) – reconstrução',[],'Nampula','Pontes','Concurso (doação japonesa assinada Ago 2026)',None,'¥1 691 M',None,'JICA','https://www.jica.go.jp/english/information/press/2026/20260831_12.html',['Natete'],'Oportunidade futura',-14.97,38.3)
add('S30','Novo módulo 15 000 m³/dia, ETA da Mutua (Dondo/Beira)',[],'Sofala','Água','Propostas fechadas Fev 2026 (empreiteiro não divulgado)',None,'—',None,'FIPAG / BEI','https://www.eib.org/files/procurement/non-eu-notices/20190331-11-tenderinv-cn-2025-12-01.pdf',['Mutua','15 000','15,000'],'Adjudicação não encontrada em fontes públicas',-19.6,34.75)
add('N01','EN104 Nametil–Angoche (asfaltagem ~100 km)',['motaengil'],'Nampula','Estradas','Em curso (conclusão prevista Dez 2026)',None,'—',100,'ANE','https://www.wamphulafax.co.mz/2026/09/02/nametil-angoche-ligado-por-estrada-asfaltada-ate-dezembro/',['Mota-Engil','Mota Engil'],'Obras desde Set 2023',-16.4,39.6)
add('N02','Nampula: asfaltagem Monapo–Quixaxe, Liupo–Angoche, N12 Nacala-a-Velha (concurso)',[],'Nampula','Estradas','Concurso',None,'—',133,'ANE – Mais Estradas 2031','https://ikweli.co.mz/2026/03/11/promessas-eleitorais-de-tio-salim-comecam-a-se-concretizar-mais-de-300-quilometros-de-estrada-serao-asfaltados-em-nampula/',['Quixaxe','Liupo'],'Oportunidade futura',-15.0,40.3)
add('N03','Manica: asfaltagem de 150 km (Espungabera–Chiurairwe, Chimoio–Macate, Dombe–Chitausse)',[],'Manica','Estradas','Concurso / planeado (obras previstas Mar 2027)',None,'—',150,'ANE – Mais Estradas 2031','https://aimnews.org/2026/11/04/manica-governo-vai-asfaltar-150-quilometros-de-estradas/',['150'],'Oportunidade futura',-19.4,33.2)

# ---------------------------------------------------------------- World Bank award rows
PROV = [('Cabo Delgado',['cabo delgado','pemba','montepuez','mueda','meluco','mecufi','quirimbas','chiure','ancuabe']),
        ('Niassa',['niassa','lichinga','cuamba','marrupa','mandimba','ngauma']),
        ('Nampula',['nampula','nacala','angoche','moma','meconta','lalaua','muecate','rapale','errati','erati','mecuburi','topuito','mogovolas','corra','memba','monapo','ribaue','malema','larde','liupo','mossuril']),
        ('Zambézia',['zambezia','quelimane','mocuba','gurue','nicoadala','lugela','inhassunge','ile','namarroi','milange','morrumbala','maganja','pebane','alto molocue','mopeia']),
        ('Tete',['tete','zumbo','cahora bassa','tsangano','mutarara','magoe','angonia','moatize','changara','chiuta','marara','macanga','nhacapirire']),
        ('Manica','manica chimoio messica gondola sussundenga barue catandica macossa vanduzi'.split()),
        ('Sofala',['sofala','beira','dondo','nhamatanda','buzi','gorongosa','caia','chibabava','marromeu','cheringoma','munhava','muanza','metuchira']),
        ('Inhambane',['inhambane','tofo','maxixe','vilankulo','massinga','morrumbene','homoine','jangamo','zavala','inharrime','govuro']),
        ('Gaza',['gaza','xai-xai','xai xai','chokwe','chibuto','bilene','manjacaze','mabalane','guija','massingir']),
        ('Maputo Província',['matola','machava','boane','marracuene','manhica','moamba','namaacha','magude','tchumene']),
        ('Maputo Cidade',['maputo','katembe','ka tembe','zimpeto','xipamanine','mavalane','kampfumo'])]
MANUAL_PROV = {'OP00477043':'Várias','OP00477055':'Várias','OP00460680':'Várias','OP00468061':'Maputo Cidade','OP00332325':'Maputo Cidade','OP00457996':'Maputo Cidade','OP00402451':'Maputo Cidade','OP00472208':'Maputo Cidade','OP00478328':'Maputo Cidade','OP00430862':'Maputo Cidade','OP00430823':'Maputo Cidade','OP00482830':'Várias (Norte)','OP00439421':'Várias (Centro)','OP00439417':'Várias (Sul)'}
def province_of(text):
    t = unicodedata.normalize('NFKD', text).encode('ascii','ignore').decode().lower()
    hits = []
    for p, kws in PROV:
        for k in kws:
            if re.search(r'(?<![a-z])'+re.escape(k)+r'(?![a-z])', t):
                hits.append(p); break
    if 'Maputo Cidade' in hits and len(hits) > 1:
        hits.remove('Maputo Cidade')
    if not hits: return ''
    return hits[0] if len(hits) == 1 else ', '.join(hits[:3]) if len(hits) <= 3 else 'Várias'
def sector_of(t):
    t = t.lower()
    for s, ks in [('Drenagem',['drena','drainage']),('Pontes',['ponte','bridge']),('Estradas',['estrada','road','asfalt','troço','n1 ','brt']),
                  ('Água',['água','agua','water','furos','borehole','abastecimento','tanques pis','piscicol','irriga']),
                  ('Escolas',['escol','school','learning','infant','ensino']),('Saúde',['saúde','saude','hospital','sanitar','maternidade','health']),
                  ('Mercados',['mercado','market','feira','fair']),('Resíduos',['landfill','aterro','resíduo','waste','retoma'])]:
        if any(k in t for k in ks): return s
    return 'Edifícios'
CENTER = {'Cabo Delgado':(-12.97,40.52),'Niassa':(-13.31,35.24),'Nampula':(-15.12,39.27),'Zambézia':(-17.87,36.89),'Tete':(-16.16,33.59),
          'Manica':(-19.12,33.48),'Sofala':(-19.84,34.84),'Inhambane':(-23.86,35.38),'Gaza':(-25.05,33.64),'Maputo Província':(-25.96,32.46),'Maputo Cidade':(-25.97,32.58)}


ACC = {'Adequao':'Adequação','Comunitrios':'Comunitários','COMUNITRIOS':'COMUNITÁRIOS','CONSTRUO':'CONSTRUÇÃO','CONTRATAO':'CONTRATAÇÃO','ONTRATAO':'ONTRATAÇÃO',
 'Construo':'Construção','construo':'construção','Contratao':'Contratação','Delegao':'Delegação','Direco':'Direcção','Direo':'Direção','EDIFCIOS':'EDIFÍCIOS',
 'ESCRITRIOS':'ESCRITÓRIOS','Escritrios':'Escritórios','escritrios':'escritórios','Espaos':'Espaços','Hortcolas':'Hortícolas','Identificao':'Identificação',
 'Iluminao':'Iluminação','iluminao':'iluminação','Instalaes':'Instalações','instalaes':'instalações','MUNICPIO':'MUNICÍPIO','Multimdias':'Multimédias',
 'Municpio':'Município','municpio':'município','Nvel':'Nível','Pas':'País','Pblica':'Pública','pblica':'pública','Pblicos':'Públicos','Pisccolas':'Piscícolas',
 'pisccolas':'piscícolas','Preparao':'Preparação','Prioritrias':'Prioritárias','Provncias':'Províncias','Reabilitao':'Reabilitação','reabilitao':'reabilitação',
 'Regio':'Região','REQUALIFICAO':'REQUALIFICAÇÃO','Requalificao':'Requalificação','requalificao':'requalificação','Resduos':'Resíduos','Sade':'Saúde',
 'Servios':'Serviços','Slidos':'Sólidos','TCNICO':'TÉCNICO','TROO':'TROÇO','URBANIZAO':'URBANIZAÇÃO','destrudas':'destruídas','gua':'água','Moambique':'Moçambique'}
def accents(t):
    return re.sub(r'[A-Za-z]+', lambda m: ACC.get(m.group(0), m.group(0)), t)
def cname(n):
    n = n.replace('CONSTRUES','CONSTRUÇÕES').replace('CONTRUES','CONSTRUÇÕES').replace('SERVIOS','SERVIÇOS').replace('CONSTRUO','CONSTRUÇÃO').replace('COSTRUÇÕES','CONSTRUÇÕES')
    return re.sub(r'\s+',' ',n).strip()
def ckey(n):
    k = slug(cname(n))
    k = re.sub(r'-(lda|limitada|s-a|sa|ldt|su|e-i|ei|lda-)$','',k)
    aliases = {'construcoes-a-varinda':'varinda','china-road-and-bridge-corporation-crbc':'crbc','crbc-china-road-and-bridge-corporation':'crbc','china-road-and-bridge-corporation':'crbc',
               'china-henan-international-cooperation-group-ltd-chico':'chico','serralharia-e-construcoes-nasser':'nasser','sogecoa-mocambique':'sogecoa',
               'strain':'strain-construcoes','strain-construcoes-limitada':'strain-construcoes','oga-construcoes':'oga-construcoes','mt-emprendimentos':'m-t-empreendimentos',
               'm-t-empreendiemntos':'m-t-empreendimentos','m-t-emprendimentos':'m-t-empreendimentos','amila-construcoes':'amila-construcoes','blm-construcoes':'blm-construcoes',
               'nantong-construcoes':'nantong-construction','natong-costrucoes-group':'nantong-construction','natong-construcoes-group':'nantong-construction','jiangsu-geology-engineering-co':'sugec',
               'jiangsu-geology-enginnering-co':'sugec','jiangsu-geology-and-engineering-co-ltd-sugec':'sugec','rrj-engenharia-e-servicos':'rrj-engenharias-e-servicos',
               'maguta-construcoes':'maguta-construcoes','signo-construcoes':'signo-construcoes','vista-engenharia-e-construcoes':'vista-engenharia','sogitel':'sogitel',
               'nanjing-tongli-construction-group-co-ltd':'nanjing-tongli','china-jiangsu-international-mozambique':'cjim','ccl-construcoes':'ccl-construcoes'}
    for a,b in aliases.items():
        if k.startswith(a): return b
    return k

USD_MT = 63.9  # BdM reference rate (approx.)
A = json.load(open(os.path.join(HERE,'wb_awards_raw.json')))
seen = set(); W = []
for o in sorted(A, key=lambda o: o['award'], reverse=True):
    pr = re.sub(r'[^0-9.]','', o['price'].split(';')[-1])
    k = (pr, o['bidders'][0]['name'][:6].upper())
    if k in seen: continue
    if o['id'] == 'OP00411911': continue  # same as seed row S18
    seen.add(k); W.append(o)

WBCO = {}  # key -> dict(name, addr, country, emails, phones, source)
EMAIL_SKIP = {'tanaypatil@magna.co.mz','chenlh@crbc.com','pinto.boane@panleenmoz.com','babaji.praneeth@gmail.com'}  # named individuals: not used
for n, o in enumerate(W, 1):
    text = o['scope'] + ' ' + o['bid']
    prov = MANUAL_PROV.get(o['id']) or province_of(text)
    keys = []
    for b in o['bidders']:
        key = ckey(b['name']); keys.append(key)
        ems = [e.replace('EMAIL-','').replace('Email-','').rstrip('.-') for e in re.findall(r'[\w.\-]+@[\w\-]+\.[a-z]{2,3}(?:\.[a-z]{2})?', b['addr'])]
        ems = [re.sub(r'^(EMAIL-|Email-)','',e) for e in ems if e not in EMAIL_SKIP]
        phs = re.findall(r'\+?\d[\d \-]{7,}\d', b['addr'].replace('/', ' / '))
        c = WBCO.setdefault(key, dict(name=cname(b['name']).title() if b['name'].isupper() else cname(b['name']), addr='', country=b['country'], emails=[], phones=[], sources=[]))
        clean_addr = re.split(r'(?i)e-?mail|tel', b['addr'])[0].strip(' :,.-')
        if len(clean_addr) > len(c['addr']) and clean_addr.lower() not in ('maputo','mozambique','moçambique','nampula'): c['addr'] = clean_addr
        for e in ems:
            if e not in c['emails']: c['emails'].append(e)
        for p in phs:
            if p not in c['phones']: c['phones'].append(p)
        c['sources'].append(o['id'])
    m = re.match(r'(?:USD ([\d.]+); )?MZN ([\d.]+)', o['price'])
    val = float(m.group(2)) if m else None
    usd = float(m.group(1)) if m and m.group(1) else 0
    vtxt = (f"{val:,.0f} MT".replace(',', ' ') + (f" + USD {usd:,.0f}".replace(",", " ") if usd else '')) if val else o['price']
    if usd: val += usd * USD_MT
    lat, lon = CENTER.get(prov.split(',')[0], (None, None))
    P.append(dict(id='WB'+o['id'][2:], project=accents(o['scope'].strip(' :–-') or o['bid']), companies=keys, province=prov or '—', sector=sector_of(text),
                  status='Adjudicado', value_mt=val, value_text=vtxt, km=None,
                  client=accents(f"Banco Mundial {o['pid']} — {o['pname'][:60]}"), source_url=f"https://projects.worldbank.org/en/projects-operations/procurement-detail/{o['id']}",
                  needles=[b['name'] for b in o['bidders']], notes=f"Duração: {o['dur']}" if o['dur'] else '', lat=lat, lon=lon,
                  award_date=o['award'].replace('/','-'), origin='worldbank'))

# ---------------------------------------------------------------- companies
# contact: (field, value, source_url, confidence, needle)
CO = {}
def co(key, name, origin, contacts=(), address='', addr_src='', notes='', warm=False, lang='pt'):
    CO[key] = dict(key=key, name=name, origin=origin, address=address, address_source=addr_src, contacts=list(contacts), notes=notes, warm=warm, lang=lang)
WBURL = lambda op: f'https://projects.worldbank.org/en/projects-operations/procurement-detail/{op}'
co('zhongmei','Zhongmei Engineering Group','China',[],'Sede: Nanchang, China; escritório em MZ não encontrado','',lang='en',notes='Contacto MZ não publicado. Abordar via obra (Beira drenagem Fase 2) ou parceiros.')
co('chico','China Henan International Cooperation Group (CHICO)','China',[('phone','+86 371 6634 5779',WBURL('OP00468061'),'Medium','+8637166345779'),('email','chicojtg@c-chico.com',WBURL('OP00468061'),'Medium','chicojtg@c-chico.com')],'11 Dong Ming Road, Zhengzhou, Henan, China (sede)',WBURL('OP00468061'),lang='en',notes='Contactos da sede na China (registo do Banco Mundial, BRT Maputo). Escritório MZ não publicado.')
co('crbc','China Road and Bridge Corporation (CRBC) Moçambique','China',[('phone','+258 21 494 281',WBURL('OP00408529'),'Medium','21494281'),('email','crbc-mz@126.com',WBURL('OP00408529'),'Medium','crbc-mz@126.com')],'Av. do Zimbabwe 1708, Maputo',WBURL('OP00408529'),lang='en')
co('nasser','Serralharia e Construções Nasser, Lda','Moçambique',[('phone','+258 26 213 579',WBURL('OP00471809'),'Medium','26213579')],'Av. do Trabalho – EN8, CP 52, Nampula',WBURL('OP00471809'),notes='Ganhou 3 lotes da N324 (Zambézia, ~6,7 mil M MT) + água em Nampula/Búzi')
co('mzansi','Mzansi Civils & Tar','África do Sul',[('phone','+27 12 669 3296','https://mzansicivils.co.za/','High','669 3296')],'Plot 35 Krause Street, Laezonia, Pretória (África do Sul)','https://mzansicivils.co.za/',lang='en',notes='Contacto da sede na África do Sul; escritório MZ não publicado')
co('portocargas','Portocargas (Porto Cargas)','Moçambique',[('phone','+258 87 465 2699','https://www.zoominfo.com/c/portocargas/461449530','Low','465 2699')],'Av. Eduardo Mondlane 671, Beira','https://www.zoominfo.com/c/portocargas/461449530',warm=True,notes='CLIENTE ACTUAL da KingBalas — mensagem calorosa, não prospecção')
co('maripoma','Maripoma Enterprise (consórcio)','Gana / Moçambique',[('phone','+233 302 765 890','https://maripoma.com/index.php/contact-us/','Medium','765'),('email','maripomaltd@yahoo.com','https://maripoma.com/index.php/contact-us/','Medium','maripomaltd@yahoo.com')],'Boundary Road, East Legon, Accra (Gana)','https://maripoma.com/index.php/contact-us/',lang='en',notes='Página de contacto antiga; contacto MZ do consórcio não publicado')
co('ccbuilding','CC Building, Limitada','Moçambique',[],'',notes='Membro do consórcio Maripoma; contacto não encontrado')
co('gwic','GWIC Moçambique, Limitada','Moçambique',[],'',notes='Membro do consórcio Maripoma; contacto não encontrado')
co('varinda','Construção A. Varinda, S.A. (Grupo Abubacar)','Moçambique',[('phone','+258 227 220 221','https://www.bizfeira.com/pt/empresas/construcao-a-varinda-grupo-abubacar/','Medium','227'),('email','cav.grupoabubacar@gmail.com','https://www.bizfeira.com/pt/empresas/construcao-a-varinda-grupo-abubacar/','Medium','cav.grupoabubacar')],'Estrada Nacional 106, Pemba, Cabo Delgado','https://www.bizfeira.com/pt/empresas/construcao-a-varinda-grupo-abubacar/',notes='Ganhou 3 lotes em Cabo Delgado (9,88 mil M MT) + escolas em Tete (BM)')
co('sogecoa','SOGECOA (MOZ), Lda','China / Moçambique',[('mobile','+258 85 999 9555','http://po.sogecoamz.com/Contact.aspx?ClassID=23','High','859999555'),('mobile','+258 85 555 5666','http://po.sogecoamz.com/Contact.aspx?ClassID=23','High','855555666'),('email','sogecoa.mzha@aliyun.com','http://po.sogecoamz.com/Contact.aspx?ClassID=23','High','sogecoa.mzha@aliyun.com')],'Av. Vladimir Lenine 1985 (Hotel Glória, 2.º andar), Maputo','http://po.sogecoamz.com/Contact.aspx?ClassID=23',lang='pt')
co('motaengil','Mota-Engil Engenharia e Construção África (MZ)','Portugal / Moçambique',[('phone','+258 21 430 134','https://www.mozambiqueyp.com/company/924/Mota_engil_Engenharia_E_Construções_Sa','Medium','430 134'),('mobile','+258 84 763 7094','https://www.mozambiqueyp.com/company/924/Mota_engil_Engenharia_E_Construções_Sa','Medium','763 7094')],'Av. Vladimir Lenine, Edifício Millennium 14º/15º, Maputo','https://www.mozambiqueyp.com/company/924/Mota_engil_Engenharia_E_Construções_Sa')
co('bonatti','Bonatti SpA','Itália',[],'Itália',lang='en',notes='Projecto privado (GNL)')
co('unionportlink','Union Portlink Capital','—',[],'',lang='en')
co('mhk','MHK Buildcon LLP / AMPS Infra Construção (NÃO CONFIRMADO)','Índia / Moçambique',[],'',lang='en',notes='Empreiteiro não confirmado')
co('cmc-africa-austral','CMC África Austral, Lda','Itália / Moçambique',[('phone','+258 21 780 357','https://www.vivermaputo.com/index.php/diretorio-empresarial/item/cmc-africa-austral-lda.html','Low','780357')],'Matola / Maputo (endereço registado no BM: Dondo, Sofala)',WBURL('OP00438046'),notes='Registo do BM indica Dondo, Sofala — perto da Beira')

# companies that only appear in WB records: build from the parsed data
def fmt_phone(p):
    d = re.sub(r'\D','',p)
    if d.startswith('00'): d = d[2:]
    if d.startswith('258'): d = d[3:]
    if len(d) == 9 and d[0] in '28': return '+258 ' + (f'{d[:2]} {d[2:5]} {d[5:]}' if d[0]=='8' else f'{d[:2]} {d[2:5]} {d[5:]}'), d
    if len(d) == 8 and d[0] == '2': return '+258 ' + f'{d[:2]} {d[2:5]} {d[5:]}', d   # fixed line (8 digits)
    return None, None
for key, c in WBCO.items():
    if key in CO:
        continue
    contacts = []
    src = WBURL(c['sources'][0])
    for p in c['phones']:
        for part in re.split(r'\s*/\s*', p):
            f, d = fmt_phone(part)
            if f:
                contacts.append(('mobile' if d[0]=='8' else 'phone', f, src, 'Medium', d[-6:]))
    for e in c['emails']:
        contacts.append(('email', e, src, 'Medium', e))
    origin = 'China' if c['country'] == 'China' or 'CHINA' in c['name'].upper() or 'JIANGSU' in c['name'].upper() or 'NANJING' in c['name'].upper() or 'GANSU' in c['name'].upper() or 'ZHEJIANG' in c['name'].upper() or 'ANHUI' in c['name'].upper() or 'KAIYUAN' in c['name'].upper() else 'Moçambique'
    co(key, c['name'], origin, contacts, c['addr'], src if c['addr'] else '', lang='en' if origin=='China' else 'pt')
# dedupe contacts
for c in CO.values():
    s=set(); out=[]
    for x in c['contacts']:
        if (x[0],x[1]) in s: continue
        s.add((x[0],x[1])); out.append(x)
    c['contacts']=out

CLIENTS = [
 ('ANE – Administração Nacional de Estradas (sede)','+258 21 476 163','','Av. de Moçambique 1225, Maputo','https://www.ane.gov.mz'),
 ('MOPHRH – Ministério das Obras Públicas','','','Av. Karl Marx 606, Maputo',''),
 ('AIAS, IP','','procurement.psu.aias@gmail.com','Maputo','https://www.netherlandsandyou.nl/web/mozambique/w/request-for-bid-coastal-protection-construction-works-in-city-of-beira'),
 ('Fundo de Estradas – Tete','+258 20 300 360','','Bairro Mpadue, Tete',''),
 ('PNUD Moçambique – aquisições','+258 21 481 400','procurement.mozambique@undp.org','Av. Kenneth Kaunda 931, Maputo',''),
 ('UFSA – Unidade Funcional de Supervisão das Aquisições','','','Maputo','https://www.ufsa.gov.mz'),
]

json.dump(dict(projects=P, companies=CO, clients=CLIENTS), open(os.path.join(HERE,'dataset.json'),'w'), ensure_ascii=False, indent=1, default=str)
# jobs for proof capture: one per project row + one per contact source page
jobs = []
for p in P:
    jobs.append(dict(id=p['id'], kind='project', url=p['source_url'], needles=p['needles']))
for c in CO.values():
    for i,(f,v,src,conf,needle) in enumerate(c['contacts']):
        jobs.append(dict(id=f"C-{c['key']}-{i}", kind='contact', url=src, needles=[needle]))
json.dump(jobs, open(os.path.join(HERE,'jobs.json'),'w'), ensure_ascii=False, indent=1)
print('projects', len(P), 'companies', len(CO), 'jobs', len(jobs))
print('no province:', [p['id'] for p in P if p['province'] in ('', '—')])
