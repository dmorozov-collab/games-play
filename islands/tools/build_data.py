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
REGION_RU = {'Africa':'Африка','Asia':'Азия','Europe':'Европа','Americas':'Америка','Oceania':'Океания'}
REGION_EN = {'Africa':'Africa','Asia':'Asia','Europe':'Europe','Americas':'the Americas','Oceania':'Oceania'}

def tier(c):
    if c['cca2'] in TIER1: return 1
    if c['cca2'] in TIER2: return 2
    return 3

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
    })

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

json.dump({'countries': items}, open(os.path.join(out, 'data', 'countries.json'), 'w'), ensure_ascii=False, indent=0)
json.dump({'islands': [
    {'id': 'flags', 'lessons': flag_lessons},
    {'id': 'capitals', 'lessons': cap_lessons},
]}, open(os.path.join(out, 'data', 'islands.json'), 'w'), ensure_ascii=False, indent=1)
print('countries', len(items), 'flag lessons', len(flag_lessons), 'capital lessons', len(cap_lessons))
