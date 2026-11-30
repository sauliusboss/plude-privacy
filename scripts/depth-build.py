#!/usr/bin/env python3
"""Builds the Plūdė+ lake depth layer from the geoportal.lt bathymetry service (SSVA permission given to the owner).

Output (in ./depth): index.json (one entry per lake: id, name, bbox, max depth) and one compact
GeoJSON per lake in depth/l/<id>.json with depth contours (kind "c") and depth zones (kind "z").
Run in CI; the sandbox cannot reach geoportal.lt.
"""
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
from collections import defaultdict

B = 'https://www.geoportal.lt/mapproxy/gisc_batimetrija/MapServer'
OFF = 0.00003  # simplification, degrees (~2–3 m)


def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'plude-depth-build'}), timeout=180) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:  # noqa
            print('retry', i, e, file=sys.stderr)
            time.sleep(3 + 5 * i)
    raise SystemExit('failed: ' + url[:200])


def query(layer, **p):
    p.setdefault('f', 'json')
    return get(f'{B}/{layer}/query?' + urllib.parse.urlencode(p))


def features(layer, fields):
    ids = sorted(query(layer, where='1=1', returnIdsOnly='true')['objectIds'] or [])
    out = []
    for i in range(0, len(ids), 300):
        chunk = ids[i:i + 300]
        d = query(layer, objectIds=','.join(map(str, chunk)), outFields=fields, returnGeometry='true', outSR=4326, maxAllowableOffset=OFF, geometryPrecision=6)
        out += d.get('features', [])
        print(f'layer {layer}: {len(out)}/{len(ids)}', file=sys.stderr)
    return out


def slug(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-') or 'x'


def bbox_of(coords_list):
    xs = [c[0] for cs in coords_list for c in cs]
    ys = [c[1] for cs in coords_list for c in cs]
    return [min(xs), min(ys), max(xs), max(ys)]


def inside(pt, ring):
    x, y = pt
    c = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-15) + xi:
            c = not c
        j = i
    return c


def num(v):
    try:
        return round(abs(float(str(v).replace(',', '.'))), 1)
    except Exception:  # noqa
        return None


def main():
    os.makedirs('depth/l', exist_ok=True)
    lakes = features(5, 'PAVADINIMAS')
    lines = features(3, 'PAVADINIMAS,GYLIS') + features(2, 'PAVADINIMAS,GYLIS')
    zones = features(4, 'GYLIS')

    # Lake polygons give names and extents; contours carry the lake name too.
    lake = {}
    for f in lakes:
        name = (f['attributes'].get('PAVADINIMAS') or '').strip()
        rings = f['geometry'].get('rings') or []
        if not name or not rings:
            continue
        k = slug(name)
        while k in lake and lake[k]['name'] != name:
            k += '-2'
        L = lake.setdefault(k, {'name': name, 'rings': [], 'feat': []})
        L['rings'] += rings
    by_name = defaultdict(list)
    for k, L in lake.items():
        by_name[L['name'].lower()].append(k)

    def which(pt, name=None):
        cand = by_name.get((name or '').strip().lower()) or lake.keys()
        for k in cand:
            for r in lake[k]['rings']:
                if inside(pt, r):
                    return k
        return (by_name.get((name or '').strip().lower()) or [None])[0]

    for f in lines:
        a = f['attributes']
        paths = f['geometry'].get('paths') or []
        d = num(a.get('GYLIS'))
        if not paths or d is None:
            continue
        k = which(paths[0][len(paths[0]) // 2], a.get('PAVADINIMAS'))
        if not k:
            continue
        lake[k]['feat'].append({'type': 'Feature', 'properties': {'k': 'c', 'd': d}, 'geometry': {'type': 'MultiLineString', 'coordinates': paths}})
    for f in zones:
        rings = f['geometry'].get('rings') or []
        d = num(f['attributes'].get('GYLIS'))
        if not rings or d is None:
            continue
        r0 = rings[0]
        pt = [sum(c[0] for c in r0) / len(r0), sum(c[1] for c in r0) / len(r0)]
        k = which(pt)
        if not k:
            continue
        lake[k]['feat'].append({'type': 'Feature', 'properties': {'k': 'z', 'd': d}, 'geometry': {'type': 'Polygon', 'coordinates': rings}})

    index = []
    total = 0
    for k, L in sorted(lake.items()):
        if not L['feat']:
            continue
        depths = [x['properties']['d'] for x in L['feat']]
        s = json.dumps({'type': 'FeatureCollection', 'features': L['feat']}, separators=(',', ':'))
        open(f'depth/l/{k}.json', 'w').write(s)
        total += len(s)
        b = bbox_of(L['rings'])
        index.append({'id': k, 'name': L['name'], 'bbox': [round(x, 5) for x in b], 'max': max(depths)})
    json.dump({'v': time.strftime('%Y-%m-%d'), 'lakes': index}, open('depth/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'lakes with depth: {len(index)} of {len(lake)}; total {total/1e6:.1f} MB', file=sys.stderr)


main()
