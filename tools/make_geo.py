# Builds geo/lakes.json (the big lakes drawn on the globe) from Natural Earth (public domain).
# Run once, by hand, when the lake list changes:
#   curl -L -o /tmp/ne_50m_lakes.geojson \
#     https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_lakes.geojson
#   python3 tools/make_geo.py /tmp/ne_50m_lakes.geojson
# Output: [{"n": name, "p": [polygon, …]}], a polygon = [outline, island, …], a ring =
# [lng, lat, lng, lat, …] rounded to 0.01° (~1 km), first point not repeated at the end.
# Outlines are wound clockwise (lng = x, lat = y), islands anticlockwise: the same way round
# as the country shapes, which app.js's horizon clipping (landPaths) relies on.
import json, sys, pathlib

# Only the big, well-known lakes: small ones would just be clutter at globe scale.
LAKES = [
    'Lake Superior', 'Lake Michigan', 'Lake Huron', 'Lake Erie', 'Lake Ontario',
    'Lake Victoria', 'Lake Tanganyika', 'Lake Malawi', 'Lake Baikal',
    'Great Bear Lake', 'Great Slave Lake', 'Lake Winnipeg', 'Lake Ladoga', 'Lake Onega',
    'Lake Balkhash', 'Lago Titicaca',
]
MIN_ISLAND = 0.05   # square degrees: smaller islands inside a lake are dropped

def area(r):   # shoelace, in square degrees: > 0 = anticlockwise
    return sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r))) / 2

def ring(r, outline):
    r = [(round(x, 2), round(y, 2)) for x, y in r[:-1]]
    r = [p for i, p in enumerate(r) if p != r[i - 1]]          # drop repeats made by rounding
    if (area(r) > 0) == outline: r.reverse()                   # outline clockwise, island anticlockwise
    return [v for p in r for v in p]

src = json.load(open(sys.argv[1]))
found = {f['properties']['name']: f['geometry'] for f in src['features'] if f['properties'].get('name') in LAKES}
missing = [n for n in LAKES if n not in found]
if missing: sys.exit(f'not in the file: {missing}')
out = []
for name in LAKES:
    g = found[name]
    polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
    out.append({'n': name.lower(), 'p': [[ring(p[0], True)] + [ring(h, False) for h in p[1:] if abs(area(h)) >= MIN_ISLAND] for p in polys]})
dest = pathlib.Path(__file__).resolve().parent.parent / 'geo' / 'lakes.json'
dest.parent.mkdir(exist_ok=True)
dest.write_text(json.dumps(out, separators=(',', ':')))
print(f'{dest}: {len(out)} lakes, {sum(len(r) // 2 for l in out for p in l["p"] for r in p)} points, {dest.stat().st_size // 1024} KB')
