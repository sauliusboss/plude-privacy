#!/usr/bin/env python3
"""Build src/lib/waters-lt.json from an OpenStreetMap extract of Lithuania (Geofabrik), see .github/workflows/waters-data.yml.

Usage: python3 scripts/build-waters.py <features.geojsonseq from "osmium export"> src/lib/waters-lt.json

Output (compact, ints to keep the app small):
  { "m": [municipality short names],
    "w": [[id, name, kind, lat*1e4, lng*1e4, munis, size, pts]] }
  kind: l lake, p pond, r reservoir ("marios"), g lagoon, R river, s stream, c canal
  munis: list of indexes into "m"; size: hectares (still water) or km (rivers)
  pts: flat [lat*1e4, lng*1e4, ...] along a river or a big lake's shore, for "nearest water"
Data © OpenStreetMap contributors, ODbL.
"""
import gzip, json, math, re, sys, unicodedata
from collections import defaultdict
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, shape
from shapely.ops import transform
from shapely.ops import unary_union, linemerge, polygonize
from shapely.strtree import STRtree

SRC, OUT = sys.argv[1], sys.argv[2]
LAT0 = 55.2
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110540  # metres per degree


FEATS = {'lakes': [], 'rivers': [], 'munis': []}


def proj(g):
    return transform(lambda x, y, z=None: (x * KX, y * KY), g)


with open(SRC, encoding='utf8') as f:
    for line in f:
        line = line.strip().lstrip('\x1e')
        if not line:
            continue
        ft = json.loads(line)
        t = ft.get('properties') or {}
        geo = ft.get('geometry')
        if not geo:
            continue
        gt = geo['type']
        if t.get('boundary') == 'administrative' and t.get('admin_level') == '5' and gt in ('Polygon', 'MultiPolygon'):
            FEATS['munis'].append((t, proj(shape(geo))))
        elif t.get('waterway') in ('river', 'stream', 'canal'):
            g = shape(geo)
            if gt in ('Polygon', 'MultiPolygon'):
                g = g.exterior if gt == 'Polygon' else None
            if g is not None and g.geom_type in ('LineString', 'LinearRing', 'MultiLineString'):
                FEATS['rivers'].append((t, proj(LineString(g.coords) if g.geom_type == 'LinearRing' else g)))
        elif (t.get('natural') == 'water' or t.get('landuse') == 'reservoir' or (t.get('natural') == 'bay' and 'marios' in t.get('name', ''))) and gt in ('Polygon', 'MultiPolygon'):
            FEATS['lakes'].append((t, proj(shape(geo)).buffer(0)))
print({k: len(v) for k, v in FEATS.items()}, file=sys.stderr)


def xy(lat, lon):
    return (lon * KX, lat * KY)


def ll(x, y):
    return (y / KY, x / KX)


def slug(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


GENERIC = {'tvenkinys', 'ezeras', 'ezerelis', 'kudra', 'karjeras', 'tvenkiniai', 'baseinas', 'pond', 'lake', 'kanalas', 'upelis', 'griovys', 'melioracijos griovys', 'upe'}
SKIP_WATER = {'river', 'canal', 'stream', 'ditch', 'drain', 'wastewater', 'riverbank', 'basin', 'stream_pool', 'fountain', 'reflecting_pool', 'swimming_pool', 'moat', 'lock'}


ABBR = [(r'\s+ež\.?$', ' ežeras'), (r'\s+tv\.?$', ' tvenkinys'), (r'\s+up\.?$', ' upė'), (r'\s+upel\.?$', ' upelis'),
        (r'\s+kan\.?$', ' kanalas'), (r'\s+mar\.?$', ' marios'), (r'\s+ežer\.?$', ' ežerėlis')]


def clean_name(n):
    """Lithuanian name only (drop ' / Немунас', ' - Вілія'), abbreviations written out ('Platelių ež.' -> 'Platelių ežeras')."""
    n = (n or '').strip()
    n = re.split(r'\s+[/\-–]\s+|\s*\(', n)[0].strip()
    n = re.sub(r'^(ež|ežer|tv|tvenk|up)\.\s*', '', n)  # 'ež. Sartai' -> 'Sartai'
    for a, b in ABBR:
        n = re.sub(a, b, n)
    return n


def names_of(t):
    """Main name plus other known names for search (alt_name, short_name, official_name)."""
    main = clean_name(t.get('name:lt') or t.get('name', ''))
    alts = []
    for k in ('alt_name', 'short_name', 'official_name', 'old_name', 'loc_name'):
        for v in (t.get(k) or '').split(';'):
            v = clean_name(v)
            if v and v != main and v not in alts:
                alts.append(v)
    return main, alts


def good_name(n):
    n = n.strip()
    return len(n) >= 2 and slug(n).replace('-', ' ') not in GENERIC and not re.fullmatch(r'[\d\s\-.]+', n)


# ---------- municipalities ----------
def muni_short(n):
    n = n.replace(' savivaldybė', '').strip()
    n = n.replace(' rajono', ' r.').replace(' miesto', ' m.')
    if not n.endswith(('r.', 'm.')):
        n += ' sav.'
    return n


def _unused_rel_polygon(el):
    lines = []
    for m in el.get('members', []):
        if m.get('type') == 'way' and m.get('geometry') and m.get('role', 'outer') in ('outer', ''):
            lines.append(LineString([xy(p['lat'], p['lon']) for p in m['geometry']]))
    if not lines:
        return None
    polys = list(polygonize(linemerge(lines)))
    if not polys:
        return None
    inners = []
    for m in el.get('members', []):
        if m.get('type') == 'way' and m.get('geometry') and m.get('role') == 'inner':
            inners.append(LineString([xy(p['lat'], p['lon']) for p in m['geometry']]))
    g = unary_union(polys)
    if inners:
        holes = list(polygonize(linemerge(inners)))
        if holes:
            g = g.difference(unary_union(holes))
    return g if not g.is_empty else None


munis, mpolys = [], []
for t, g in FEATS['munis']:
    n = t.get('name')
    if not n or g.is_empty:
        continue
    munis.append(muni_short(n))
    mpolys.append(g.buffer(0))
order = sorted(range(len(munis)), key=lambda i: munis[i])
munis = [munis[i] for i in order]
mpolys = [mpolys[i] for i in order]
mtree = STRtree(mpolys)
print('municipalities', len(munis), file=sys.stderr)


def muni_of(geom, many=False):
    idx = mtree.query(geom, predicate='intersects')
    if len(idx) == 0:
        return []
    if not many:
        c = geom.representative_point() if geom.geom_type != 'Point' else geom
        for i in idx:
            if mpolys[i].contains(c):
                return [int(i)]
        return [int(idx[0])]
    # rivers: municipalities in order of how much of the river lies in them (max 4)
    share = sorted(((mpolys[i].intersection(geom).length, int(i)) for i in idx), reverse=True)
    return [i for l, i in share if l > 0][:4]


# ---------- still water ----------
still = defaultdict(list)  # name -> [(geom, kind)]
ALTS = defaultdict(list)
for t, g in FEATS['lakes']:
    name, alts = names_of(t)
    for a in alts:
        if a not in ALTS[name]:
            ALTS[name].append(a)
    if not good_name(name) or t.get('water') in SKIP_WATER or t.get('natural') == 'wetland':
        continue
    if g is None or g.is_empty:
        continue
    w, lu, low = t.get('water', ''), t.get('landuse', ''), name.lower()
    if w == 'lagoon' or t.get('natural') == 'bay':
        k = 'g'
    elif 'marios' in low:
        k = 'r'
    elif w in ('pond',) or 'tvenkin' in low or 'kūdra' in low or w == 'reservoir' or lu == 'reservoir':
        k = 'p'
    else:
        k = 'l'
    still[name].append((g, k))

items = []  # dict(name, kind, geom, line?)
for name, parts in still.items():
    # merge parts of the same water body (touching or within 300 m)
    geoms = [g for g, _ in parts]
    kinds = [k for _, k in parts]
    used = [False] * len(geoms)
    for i in range(len(geoms)):
        if used[i]:
            continue
        group, stack = [i], [i]
        used[i] = True
        while stack:
            a = stack.pop()
            for j in range(len(geoms)):
                if not used[j] and geoms[a].distance(geoms[j]) < 300:
                    used[j] = True
                    group.append(j)
                    stack.append(j)
        g = unary_union([geoms[j] for j in group])
        area_ha = g.area / 10000
        if area_ha < 0.3:
            continue
        kk = max(set(kinds[j] for j in group), key=lambda k: sum(geoms[j].area for j in group if kinds[j] == k))
        items.append({'name': name, 'kind': kk, 'geom': g, 'size': area_ha})
print('still waters', len(items), file=sys.stderr)

# ---------- rivers ----------
segs = defaultdict(list)  # name -> [(LineString, kind)]
KIND = {'river': 'R', 'stream': 's', 'canal': 'c'}
for t, g in FEATS['rivers']:
    name, alts = names_of(t)
    for a in alts:
        if a not in ALTS[name]:
            ALTS[name].append(a)
    if not good_name(name):
        continue
    for part in ([g] if g.geom_type == 'LineString' else list(g.geoms)):
        if part.length > 0:
            segs[name].append((part, KIND.get(t.get('waterway'), 's')))

nriv = 0
for name, parts in segs.items():
    lines = [l for l, _ in parts]
    kinds = [k for _, k in parts]
    n = len(lines)
    parent = list(range(n))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    tree = STRtree(lines)
    for i, l in enumerate(lines):
        for j in tree.query(l.buffer(150)):
            j = int(j)
            if j != i and lines[i].distance(lines[j]) < 150:
                parent[find(i)] = find(j)
    groups = defaultdict(list)
    for i in range(n):
        groups[find(i)].append(i)
    for idx in groups.values():
        g = unary_union([lines[i] for i in idx])
        km = g.length / 1000
        if km < 0.5:
            continue
        kk = max(set(kinds[i] for i in idx), key=lambda k: sum(lines[i].length for i in idx if kinds[i] == k))
        merged = linemerge(g) if g.geom_type == 'MultiLineString' else g
        items.append({'name': name, 'kind': kk, 'geom': merged, 'size': km})
        nriv += 1
print('rivers/streams/canals', nriv, file=sys.stderr)


# ---------- points, centre ----------
def sample(geom, step):
    lines = []
    if geom.geom_type in ('Polygon', 'MultiPolygon'):
        polys = [geom] if geom.geom_type == 'Polygon' else list(geom.geoms)
        lines = [p.exterior for p in polys]
    else:
        lines = [geom] if geom.geom_type == 'LineString' else list(geom.geoms)
    out = []
    for l in lines:
        L = l.length
        k = max(1, int(L // step))
        for i in range(k + 1):
            p = l.interpolate(min(L, i * L / k))
            out.append(p.coords[0])
    return out


def center(it):
    g = it['geom']
    if it['kind'] in 'Rsc':
        lines = [g] if g.geom_type == 'LineString' else sorted(g.geoms, key=lambda x: -x.length)
        p = lines[0].interpolate(0.5, normalized=True)
        return p.coords[0]
    return g.representative_point().coords[0]


# ---------- ids ----------
LEGACY = {  # ids already used in the app (saved waters, reports on the server, rules) -> accepted OSM names
    'sartai': ['Sartai', 'Sartų ežeras'], 'dusia': ['Dusia', 'Dusios ežeras'], 'metelys': ['Metelys', 'Metelio ežeras', 'Metelių ežeras'],
    'asveja': ['Asveja', 'Asvejos ežeras'], 'kauno': ['Kauno marios'], 'kursiu': ['Kuršių marios'], 'neris': ['Neris'], 'nemunas': ['Nemunas'],
    'druksiai': ['Drūkšiai', 'Drūkšių ežeras'], 'plateliai': ['Plateliai', 'Platelių ežeras'], 'galve': ['Galvė', 'Galvės ežeras'],
    'elektrenu': ['Elektrėnų marios'], 'antalieptes': ['Antalieptės marios'], 'rekyva': ['Rėkyva', 'Rėkyvos ežeras'], 'vistytis': ['Vištytis', 'Vištyčio ežeras'],
}

# The Curonian Lagoon is drawn from the coastline in OSM and is not a closed area in the Lithuanian extract:
# add its Lithuanian part as a simple outline so it can be found and used for "nearest water".
if not any(it['name'] == 'Kuršių marios' for it in items):
    outline = [(55.70, 21.12), (55.62, 21.10), (55.50, 21.08), (55.38, 21.02), (55.28, 20.98), (55.27, 21.10), (55.30, 21.25),
               (55.35, 21.20), (55.45, 21.27), (55.55, 21.22), (55.65, 21.17), (55.70, 21.12)]
    g = Polygon([xy(a, b) for a, b in outline])
    items.append({'name': 'Kuršių marios', 'kind': 'g', 'geom': g, 'size': round(g.area / 10000)})

for it in items:
    it['munis'] = muni_of(it['geom'], many=it['kind'] in 'Rsc')
    it['c'] = center(it)
# Only water bodies in Lithuania (the extract has some across the border).
items = [it for it in items if it['munis'] and not re.search('[\u0400-\u04ff]', it['name'])]

# biggest first inside each name, so the famous one gets the plain id
items.sort(key=lambda it: (it['name'], -(it['size'] * (100 if it['kind'] in 'Rsc' else 1))))
taken = set()
legacy_left = dict(LEGACY)
for it in items:
    for lid, lnames in list(legacy_left.items()):
        if it['name'] in lnames:
            it['id'] = lid
            for a in lnames:  # 'Vištytis' finds 'Vištyčio ežeras'
                if a != it['name'] and a not in ALTS[it['name']]:
                    ALTS[it['name']].append(a)
            taken.add(lid)
            del legacy_left[lid]
            break
if legacy_left:
    print('WARNING legacy not found:', legacy_left, file=sys.stderr)
for it in items:
    if 'id' in it:
        continue
    base = slug(it['name'])[:28].strip('-')
    cand = base
    if cand in taken or cand in LEGACY:
        m = slug(munis[it['munis'][0]]).split('-')[0] if it['munis'] else 'x'
        cand = f'{base}-{m}'
        n = 2
        while cand in taken:
            cand = f'{base}-{m}-{n}'
            n += 1
    it['id'] = cand
    taken.add(cand)

# ---------- write ----------
rows = []
for it in sorted(items, key=lambda it: it['id']):
    lat, lng = ll(*it['c'])
    row = [it['id'], it['name'], it['kind'], round(lat * 1e4), round(lng * 1e4), it['munis'], round(it['size'], 1 if it['size'] < 10 else 0)]
    big = it['kind'] in 'Rsc' or it['size'] >= 30
    pts = []
    if big:
        step = 1500 if it['kind'] in 'Rsc' else 700
        for x, y in sample(it['geom'], step):
            a, b = ll(x, y)
            pts += [round(a * 1e4), round(b * 1e4)]
    alts = ALTS.get(it['name'], [])[:3]
    if pts or alts:
        row.append(pts)
    if alts:
        row.append(alts)
    rows.append(row)

json.dump({'m': munis, 'w': rows}, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
import os
print('waters', len(rows), 'bytes', os.path.getsize(OUT), file=sys.stderr)
for it in sorted([i for i in items if i['kind'] not in 'Rsc'], key=lambda i: -i['size'])[:40]:
    print('  lake', it['id'], it['name'], round(it['size']), file=sys.stderr)
for it in sorted([i for i in items if i['kind'] in 'Rsc'], key=lambda i: -i['size'])[:25]:
    print('  river', it['id'], it['name'], round(it['size']), file=sys.stderr)
