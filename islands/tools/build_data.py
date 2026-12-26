"""Builds islands/data/*.json from world-countries (ODbL) + flag-icons (MIT).
Usage: python3 -I build_data.py <world-countries/countries.json> <flag-icons/flags/4x3> <out islands dir>
"""
import json, sys, shutil, os

src, flagdir, out = sys.argv[1], sys.argv[2], sys.argv[3]
d = json.load(open(src))
countries = [c for c in d if c['unMember']]

TIER1 = "US GB FR DE IT ES RU CN JP CA BR AU IN MX AR KR TR GR SE CH NL PT EG UA PL NO FI IE".split()
TIER2 = ("BE AT DK CZ HU RO BG RS HR SK SI EE LV LT BY KZ GE AM AZ IL SA AE IR IQ PK TH VN ID MY PH SG NZ ZA NG KE MA DZ TN "
         "CL CO PE VE CU UY BO PY EC IS LU MT CY MC MN KP").split()

CAP_RU = {
 'US':'Вашингтон','GB':'Лондон','FR':'Париж','DE':'Берлин','IT':'Рим','ES':'Мадрид','RU':'Москва','CN':'Пекин',
 'JP':'Токио','CA':'Оттава','BR':'Бразилиа','AU':'Канберра','IN':'Нью-Дели','MX':'Мехико','AR':'Буэнос-Айрес',
 'KR':'Сеул','TR':'Анкара','GR':'Афины','SE':'Стокгольм','CH':'Берн','NL':'Амстердам','PT':'Лиссабон','EG':'Каир',
 'UA':'Киев','PL':'Варшава','NO':'Осло','FI':'Хельсинки','IE':'Дублин','BE':'Брюссель','AT':'Вена','DK':'Копенгаген',
 'CZ':'Прага','HU':'Будапешт','RO':'Бухарест','BG':'София','RS':'Белград','HR':'Загреб','SK':'Братислава',
 'SI':'Любляна','EE':'Таллин','LV':'Рига','LT':'Вильнюс','BY':'Минск','KZ':'Астана','GE':'Тбилиси','AM':'Ереван',
 'AZ':'Баку','SA':'Эр-Рияд','AE':'Абу-Даби','IR':'Тегеран','IQ':'Багдад','PK':'Исламабад',
 'TH':'Бангкок','VN':'Ханой','ID':'Джакарта','MY':'Куала-Лумпур','PH':'Манила','SG':'Сингапур','NZ':'Веллингтон',
 'NG':'Абуджа','KE':'Найроби','MA':'Рабат','DZ':'Алжир','TN':'Тунис','CL':'Сантьяго','CO':'Богота',
 'PE':'Лима','VE':'Каракас','CU':'Гавана','UY':'Монтевидео','EC':'Кито','IS':'Рейкьявик','LU':'Люксембург',
 'MT':'Валлетта','CY':'Никосия','MN':'Улан-Батор','KP':'Пхеньян','PY':'Асунсьон','MC':'Монако',
}

CAP_RU.update({
 'AL':'Тирана','AD':'Андорра-ла-Велья','BA':'Сараево','LI':'Вадуц','MD':'Кишинёв','ME':'Подгорица','MK':'Скопье',
 'SM':'Сан-Марино','VA':'Ватикан','AG':'Сент-Джонс','BS':'Нассау','BB':'Бриджтаун','BZ':'Бельмопан','CR':'Сан-Хосе',
 'DM':'Розо','DO':'Санто-Доминго','SV':'Сан-Сальвадор','GD':'Сент-Джорджес','GT':'Гватемала','GY':'Джорджтаун',
 'HT':'Порт-о-Пренс','HN':'Тегусигальпа','JM':'Кингстон','NI':'Манагуа','PA':'Панама','KN':'Бастер','LC':'Кастри',
 'VC':'Кингстаун','SR':'Парамарибо','TT':'Порт-оф-Спейн','AF':'Кабул','BH':'Манама','BD':'Дакка','BT':'Тхимпху',
 'BN':'Бандар-Сери-Бегаван','KH':'Пномпень','JO':'Амман','KW':'Эль-Кувейт','KG':'Бишкек','LA':'Вьентьян','LB':'Бейрут',
 'MV':'Мале','MM':'Нейпьидо','NP':'Катманду','OM':'Маскат','QA':'Доха','LK':'Коломбо','SY':'Дамаск','TJ':'Душанбе',
 'TL':'Дили','TM':'Ашхабад','UZ':'Ташкент','YE':'Сана','AO':'Луанда','BJ':'Порто-Ново','BW':'Габороне',
 'BF':'Уагадугу','BI':'Гитега','CM':'Яунде','CV':'Прая','CF':'Банги','TD':'Нджамена','KM':'Морони','CD':'Киншаса',
 'DJ':'Джибути','GQ':'Малабо','ER':'Асмэра','ET':'Аддис-Абеба','GA':'Либревиль','GM':'Банжул','GH':'Аккра',
 'GN':'Конакри','GW':'Бисау','CI':'Ямусукро','LS':'Масеру','LR':'Монровия','LY':'Триполи','MG':'Антананариву',
 'MW':'Лилонгве','ML':'Бамако','MR':'Нуакшот','MU':'Порт-Луи','MZ':'Мапуту','NA':'Виндхук','NE':'Ниамей',
 'CG':'Браззавиль','RW':'Кигали','SN':'Дакар','SC':'Виктория','SL':'Фритаун','SO':'Могадишо','SS':'Джуба',
 'SD':'Хартум','ST':'Сан-Томе','TZ':'Додома','TG':'Ломе','UG':'Кампала','ZM':'Лусака','ZW':'Хараре','FJ':'Сува',
 'KI':'Южная Тарава','MH':'Маджуро','FM':'Паликир','PW':'Нгерулмуд','PG':'Порт-Морсби','WS':'Апиа',
 'SB':'Хониара','TO':'Нукуалофа','TV':'Фунафути','VU':'Порт-Вила',
})
# SZ (two capitals), NR (no official capital), IL/BO/ZA (disputed or several) are left out on purpose.
NAME_FIX = {'SZ':'Эсватини'}

# Currency: base word in Russian (no country adjective, so the question is not given away).
CUR_RU = {
 'EUR':'евро','USD':'доллар США','GBP':'фунт стерлингов','JPY':'иена','CNY':'юань','RUB':'рубль','INR':'рупия',
 'CHF':'швейцарский франк','CAD':'доллар','AUD':'доллар','NZD':'доллар','BRL':'реал','MXN':'песо','ARS':'песо',
 'CLP':'песо','COP':'песо','UYU':'песо','DOP':'песо','PHP':'песо','KRW':'вона','KPW':'вона','TRY':'лира',
 'SEK':'крона','NOK':'крона','DKK':'крона','ISK':'крона','CZK':'крона','PLN':'злотый','HUF':'форинт','RON':'лей',
 'MDL':'лей','BGN':'лев','RSD':'динар','MKD':'денар','ALL':'лек','UAH':'гривна','BYN':'рубль','KZT':'тенге',
 'GEL':'лари','AMD':'драм','AZN':'манат','TMT':'манат','UZS':'сум','KGS':'сом','TJS':'сомони','MNT':'тугрик',
 'THB':'бат','VND':'донг','IDR':'рупия','MYR':'ринггит','SGD':'доллар','KHR':'риель','LAK':'кип','MMK':'кьят',
 'BDT':'така','PKR':'рупия','LKR':'рупия','NPR':'рупия','MVR':'руфия','AFN':'афгани','IRR':'риал','IQD':'динар',
 'SAR':'риял','AED':'дирхам','QAR':'риал','OMR':'риал','YER':'риал','KWD':'динар','BHD':'динар','JOD':'динар',
 'SYP':'фунт','LBP':'фунт','EGP':'фунт','SDG':'фунт','SSP':'фунт','MAD':'дирхам','DZD':'динар','TND':'динар',
 'LYD':'динар','NGN':'найра','GHS':'седи','KES':'шиллинг','TZS':'шиллинг','UGX':'шиллинг','SOS':'шиллинг',
 'ETB':'быр','ZAR':'рэнд','BWP':'пула','ZMW':'квача','MWK':'квача','AOA':'кванза','MZN':'метикал','MGA':'ариари',
 'XOF':'франк КФА','XAF':'франк КФА','RWF':'франк','BIF':'франк','CDF':'франк','GNF':'франк','DJF':'франк',
 'KMF':'франк','ERN':'накфа','GMD':'даласи','MRU':'угия','CVE':'эскудо','STN':'добра','SLL':'леоне','LRD':'доллар',
 'MUR':'рупия','SCR':'рупия','PEN':'соль','BOB':'боливиано','PYG':'гуарани','VES':'боливар','CRC':'колон',
 'NIO':'кордоба','HNL':'лемпира','GTQ':'кетсаль','HTG':'гурд','JMD':'доллар','TTD':'доллар','BSD':'доллар',
 'BBD':'доллар','BZD':'доллар','GYD':'доллар','SRD':'доллар','XCD':'доллар','FJD':'доллар','SBD':'доллар',
 'PGK':'кина','VUV':'вату','WST':'тала','TOP':'паанга','BND':'доллар','ILS':'шекель','NAD':'доллар',
}
SUB_RU = {
 'Australia and New Zealand':'Австралия и Новая Зеландия','Caribbean':'Карибы','Central America':'Центральная Америка',
 'Central Asia':'Центральная Азия','Central Europe':'Центральная Европа','Eastern Africa':'Восточная Африка',
 'Eastern Asia':'Восточная Азия','Eastern Europe':'Восточная Европа','Melanesia':'Меланезия','Micronesia':'Микронезия',
 'Middle Africa':'Центральная Африка','North America':'Северная Америка','Northern Africa':'Северная Африка',
 'Northern Europe':'Северная Европа','Polynesia':'Полинезия','South America':'Южная Америка',
 'South-Eastern Asia':'Юго-Восточная Азия','Southeast Europe':'Юго-Восточная Европа','Southern Africa':'Южная Африка',
 'Southern Asia':'Южная Азия','Southern Europe':'Южная Европа','Western Africa':'Западная Африка',
 'Western Asia':'Западная Азия','Western Europe':'Западная Европа',
}
# Continent (for 'Части света' questions); the Americas split by subregion.
def continent(c):
    if c['region'] == 'Americas':
        return 'Южная Америка' if c['subregion'] == 'South America' else 'Северная Америка'
    return {'Africa':'Африка','Asia':'Азия','Europe':'Европа','Oceania':'Океания'}[c['region']]

REGION_RU = {'Africa':'Африка','Asia':'Азия','Europe':'Европа','Americas':'Америка','Oceania':'Океания'}
REGION_EN = {'Africa':'Africa','Asia':'Asia','Europe':'Europe','Americas':'the Americas','Oceania':'Oceania'}

def tier(c):
    if c['cca2'] in TIER1: return 1
    if c['cca2'] in TIER2: return 2
    return 3

def cur(c):
    codes = list((c.get('currencies') or {}).keys())
    # countries with several legal tenders: take the first one we know a Russian word for
    for k in codes:
        if k in CUR_RU: return {'code': k, 'ru': CUR_RU[k]}
    return None

items = []
os.makedirs(os.path.join(out, 'flags'), exist_ok=True)
for c in countries:
    code = c['cca2'].lower()
    shutil.copy(os.path.join(flagdir, code + '.svg'), os.path.join(out, 'flags', code + '.svg'))
    items.append({
        'id': code,
        'tier': tier(c),
        'region': c['region'],
        'name': {'ru': c['translations']['rus']['common'], 'en': c['name']['common']},
        'capital': {'ru': CAP_RU.get(c['cca2']), 'en': (c.get('capital') or [None])[0]},
        'regionName': {'ru': REGION_RU[c['region']], 'en': REGION_EN[c['region']]},
        'continent': continent(c),
        'sub': SUB_RU[c['subregion']],
        'area': round(c['area']),
        'landlocked': c['landlocked'],
        'currency': cur(c),
        'borders': [],
        '_borders3': c.get('borders') or [],
        '_cca3': c['cca3'],
    })
    if c['cca2'] in NAME_FIX: items[-1]['name']['ru'] = NAME_FIX[c['cca2']]

by3 = {x['_cca3']: x['id'] for x in items}
for x in items:
    x['borders'] = [by3[b] for b in x.pop('_borders3') if b in by3]
for x in items: x.pop('_cca3')

order = {'Europe':0,'Americas':1,'Asia':2,'Africa':3,'Oceania':4}
items.sort(key=lambda x: (x['tier'], order[x['region']], x['name']['en']))

def chunk(lst, n):
    return [lst[i:i+n] for i in range(0, len(lst), n)]

# Flags island: lessons of 6 countries, tier by tier
flag_lessons = []
for t in (1, 2, 3):
    group = [x['id'] for x in items if x['tier'] == t]
    for ch in chunk(group, 6):
        if len(ch) < 4 and flag_lessons:  # merge tiny tail into previous lesson
            flag_lessons[-1]['countries'] += ch
            continue
        flag_lessons.append({'countries': ch, 'difficulty': t})

# Capitals island: only countries with a verified Russian capital name.
# Countries with disputed or multiple capitals (IL, BO, ZA) are left out on purpose.
cap = [x['id'] for x in items if x['capital']['ru']]
cap_lessons = [{'countries': ch, 'difficulty': (1 if i < 5 else 2)} for i, ch in enumerate(chunk(cap, 6))]

# Question levels (lv: flag/geo/area, clv: capital) are set by hand, see islands/LEVELS.md.
# Keep them when the file is rebuilt; a new country without a level fails check_levels.py.
try:
    old = {x['id']: x for x in json.load(open(os.path.join(out, 'data', 'countries.json')))['countries']}
except Exception:
    old = {}
for x in items:
    for k in ('lv', 'clv'):
        if k in old.get(x['id'], {}): x[k] = old[x['id']][k]
    # English currency names (the English set, data/en) are kept the same way
    oc = (old.get(x['id']) or {}).get('currency') or {}
    if x.get('currency') and oc.get('en') and oc.get('code') == x['currency']['code']: x['currency']['en'] = oc['en']
    # Spanish, Portuguese (Brazil), German, Japanese and Korean names, capitals and currencies were added by hand: keep them too
    for L in ('es', 'pt', 'de', 'ja', 'ko'):
        o = old.get(x['id']) or {}
        for f in ('name', 'capital', 'regionName'):
            if L in (o.get(f) or {}): x[f][L] = o[f][L]
        if x.get('currency') and L in oc and oc.get('code') == x['currency']['code']: x['currency'][L] = oc[L]
json.dump({'countries': items}, open(os.path.join(out, 'data', 'countries.json'), 'w'), ensure_ascii=False, indent=0)
# Geography island: continent, neighbours, access to the sea. Same order as flags.
import random
def reshuffled(seed):
    # same tiers as flags, different order inside each tier so islands don't all start with the same countries
    rnd = random.Random(seed); out = []
    for t in (1, 2, 3):
        group = [x['id'] for x in items if x['tier'] == t]
        rnd.shuffle(group)
        for ch in chunk(group, 6):
            if len(ch) < 4 and out: out[-1]['countries'] += ch; continue
            out.append({'countries': ch, 'difficulty': t})
    return out
geo_lessons = reshuffled(11)

# Currencies: skip most of the euro zone after the first few so 'евро' is not every other answer.
cur_ids, euro = [], 0
for x in items:
    if not x['currency']: continue
    if x['currency']['code'] == 'EUR':
        euro += 1
        if euro > 6: continue
    cur_ids.append(x['id'])
rnd = random.Random(37)
cur_ids = [i for t in (1, 2, 3) for i in rnd.sample([c for c in cur_ids if next(x for x in items if x['id'] == c)['tier'] == t], len([c for c in cur_ids if next(x for x in items if x['id'] == c)['tier'] == t]))]
cur_lessons = [{'countries': ch, 'difficulty': (1 if i < 4 else 2)} for i, ch in enumerate(chunk(cur_ids, 6)) if len(ch) >= 4]

# Bigger: compare areas; lessons of 6 countries, mixed tiers so pairs are not too close.
big_lessons = reshuffled(23)

json.dump({'islands': [
    {'id': 'flags', 'lessons': flag_lessons},
    {'id': 'capitals', 'lessons': cap_lessons},
    {'id': 'geo', 'lessons': geo_lessons},
    {'id': 'money', 'lessons': cur_lessons},
    {'id': 'bigger', 'lessons': big_lessons},
]}, open(os.path.join(out, 'data', 'islands.json'), 'w'), ensure_ascii=False, indent=1)
print('countries', len(items), 'flag', len(flag_lessons), 'cap', len(cap_lessons), 'geo', len(geo_lessons), 'money', len(cur_lessons), 'bigger', len(big_lessons))
