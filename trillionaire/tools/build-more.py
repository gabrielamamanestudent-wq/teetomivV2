"""Builds more.js: extra accepted answers taken from public lists.
Run:  python3 tools/build-more.py [folder to cache downloads]
Sources: name-suggestion-index (BSD 3-Clause), datasets/s-and-p-500-companies,
komed3/rtb-api (MIT), spothq/cryptocurrency-icons (CC0)."""
import csv, json, os, re, sys, unicodedata, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '.cache')
RAW = 'https://raw.githubusercontent.com/'
NSI = RAW + 'osmlab/name-suggestion-index/main/'

def fetch(url, name):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, name)
    if not os.path.exists(path): urllib.request.urlretrieve(url, path)
    return open(path, encoding='utf-8').read()

def norm(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower().replace('ø', 'o').replace('ł', 'l').replace('ß', 'ss').replace('&', ' and ')
    return re.sub(r'^the (?=.)', '', re.sub(r'[^a-z0-9]+', ' ', re.sub(r"['’`.]", '', s)).strip())

def latin(s): return not any(ord(c) > 0x24F and c.isalpha() for c in s)
out = {}
def put(prompt, names):
    keep, seen = [], set()
    for n in names:
        n = re.sub(r'\s+', ' ', (n or '').replace(';', ' ').replace('=', ' ')).strip()
        k = norm(n)
        if len(k) < 2 or k in seen or not latin(n): continue
        seen.add(k); keep.append(n)
    if keep: out.setdefault(prompt, []).append(keep)

def nsi(prompt, kinds, only=None):
    for kind in kinds:
        data = json.loads(fetch(NSI + 'data/brands/' + kind + '.json', 'nsi_' + kind.replace('/', '_') + '.json'))
        for i in data['items']:
            where = [str(x).lower() for x in i['locationSet'].get('include', [])]
            if only and not any(w == only or w.startswith(only + '-') or w == '001' for w in where): continue
            t = i['tags']
            put(prompt, [i['displayName']] + [t.get(k) for k in ('brand', 'name', 'brand:en', 'name:en', 'short_name', 'official_name')] + (t.get('alt_name') or '').split(';') + i.get('matchNames', []))

nsi('fastfood', ['amenity/fast_food', 'amenity/cafe', 'amenity/ice_cream'])
nsi('restaurant', ['amenity/restaurant'])
nsi('cafe', ['amenity/cafe', 'shop/coffee', 'shop/bakery', 'shop/pastry', 'shop/tea'])
nsi('icecream', ['amenity/ice_cream'])
nsi('candy', ['shop/chocolate', 'shop/confectionery'])
nsi('grocery', ['shop/supermarket', 'shop/convenience', 'shop/wholesale', 'shop/variety_store'])
nsi('clothes', ['shop/clothes', 'shop/department_store', 'shop/sports'])
nsi('sneaker', ['shop/shoes'])
nsi('makeup', ['shop/cosmetics', 'shop/perfumery', 'shop/beauty'])
nsi('jewel', ['shop/jewelry', 'shop/watches'])
nsi('furniture', ['shop/furniture'])
nsi('gym', ['leisure/fitness_centre'])
nsi('hotel', ['tourism/hotel', 'tourism/motel'])
nsi('insurer', ['office/insurance'])
nsi('oil', ['amenity/fuel'])
nsi('usbank', ['amenity/bank'], 'us')
nsi('canbank', ['amenity/bank'], 'ca')

cos = list(csv.DictReader(fetch(RAW + 'datasets/s-and-p-500-companies/main/data/constituents.csv', 'sp500.csv').splitlines()))
def names(c):
    full = re.sub(r'\s*\((Class|The).*?\)', '', c['Security'])
    short = re.sub(r',?\s+(Inc|Corp|Corporation|Company|Co|Ltd|Limited|plc|N\.V|Holdings?|Technologies|Group|Incorporated|International|Enterprises|Financial|Pharmaceuticals|Brands)\.?$', '', full, flags=re.I)
    return [full, short]
for c in cos:
    sub = c['GICS Sub-Industry']
    put('sp500', names(c) + [c['Symbol']])
    if c['GICS Sector'] == 'Information Technology' or 'Interactive' in sub: put('techco', names(c))
    if 'Semiconductor' in sub: put('chip', names(c))
    if c['GICS Sector'] == 'Energy': put('oil', names(c))
    if 'Insurance' in sub: put('insurer', names(c))
    if 'Banks' in sub: put('usbank', names(c))
    if 'Asset Management' in sub: put('fund', names(c))

for p in json.loads(fetch(RAW + 'komed3/rtb-api/main/api/list/rtb/latest', 'rtb.json'))['list']:
    n = re.sub(r'\s*&\s*family$', '', p['name'], flags=re.I)
    if (p.get('networth') or 0) >= 1000: put('billionaire', [n])
for c in json.loads(fetch(RAW + 'spothq/cryptocurrency-icons/master/manifest.json', 'cryptoicons.json')):
    if c['name'].lower() not in ('generic', 'euro', 'us dollar', 'pound', 'yen') and c['symbol'] not in ('EUR', 'USD', 'GBP', 'JPY', '$PAC', 'CHF', 'RUB'): put('crypto', [c['name'], c['symbol']])

lines = [f'  {json.dumps(k)}: {json.dumps(";".join("=".join(a) for a in v), ensure_ascii=False)},' for k, v in out.items()]
open(os.path.join(HERE, '..', 'more.js'), 'w', encoding='utf-8').write(
"""/* Built by tools/build-more.py from public lists. Don't edit by hand.
   Every answer here pays like "deep value". prompts.js wins when both list the same answer.
   Brand names come from name-suggestion-index, copyright its contributors, BSD 3-Clause.
   See tools/LICENSES.txt for the full notices. */
(function (root) {
  const M = {
""" + '\n'.join(lines) + """
  };
  if (typeof module !== 'undefined') module.exports = M; else root.TR_MORE = M;
})(this);
""")
print({k: len(v) for k, v in out.items()}, sum(map(len, out.values())))
