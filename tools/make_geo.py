# Builds the globe's extra shapes from Natural Earth (public domain). Run by hand when a list
# below changes (download the file from
# https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/<name>.geojson):
#   python3 tools/make_geo.py lakes  ne_50m_lakes.geojson                      → geo/lakes.json
#   python3 tools/make_geo.py states ne_50m_admin_1_states_provinces_lines.geojson \
#                                    ne_50m_admin_1_states_provinces.geojson       → geo/states.json
#
# lakes.json: [{"n": name, "p": [polygon, …]}], a polygon = [outline, island, …], a ring =
# [lng, lat, lng, lat, …] rounded to 0.01° (~1 km), first point not repeated at the end.
# Outlines are wound clockwise (lng = x, lat = y), islands anticlockwise: the same way round
# as the country shapes, which app.js's horizon clipping (landPaths) relies on.
#
# states.json: {"lines": {country: [line, …]}, "labels": {country: [[code, lng, lat, km²], …]}}.
# A line = [lng, lat, lng, lat, …]: the borders between states/provinces inside the big
# countries, simplified to ~3 km, rounded to 0.01°. Labels (US and India only): each state's
# two-letter code at Natural Earth's label point, with its area so small ones can wait.
import json, sys, pathlib, math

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

STATES = ['United States of America', 'India', 'Canada', 'Australia', 'Brazil', 'China', 'Russia']
LABELLED = ['United States of America', 'India']
# India's ISO codes changed in 2023 to match the familiar vehicle codes; Natural Earth has the old ones
NEW_CODES = {'IN-OR': 'OD', 'IN-CT': 'CG', 'IN-UT': 'UK', 'IN-TG': 'TS'}

def edge_km(lng, lat, rings):   # distance from a point to the nearest edge of the shape
    k, best = math.cos(math.radians(lat)), 1e9
    for r in rings:
        for i in range(len(r) - 1):
            ax, ay = (r[i][0] - lng) * k, r[i][1] - lat
            dx, dy = (r[i + 1][0] - r[i][0]) * k, r[i + 1][1] - r[i][1]
            t = max(0, min(1, -(ax * dx + ay * dy) / ((dx * dx + dy * dy) or 1e-12)))
            best = min(best, math.hypot(ax + t * dx, ay + t * dy))
    return best * 111.2

def inside(lng, lat, ring):
    c = False
    for i in range(len(ring) - 1):
        (x1, y1), (x2, y2) = ring[i], ring[i + 1]
        if (y1 > lat) != (y2 > lat) and lng < (x2 - x1) * (lat - y1) / (y2 - y1) + x1: c = not c
    return c

def middle(geom):   # the point of the biggest part that's furthest from its edges (a grid search, then finer)
    polys = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']
    poly = max(polys, key=lambda p: abs(area(p[0])))
    xs, ys = [p[0] for p in poly[0]], [p[1] for p in poly[0]]
    best, (x0, x1, y0, y1) = (0, None, None), (min(xs), max(xs), min(ys), max(ys))
    for _ in range(3):
        step = max(x1 - x0, y1 - y0) / 24
        for i in range(25):
            for j in range(25):
                x, y = x0 + i * step, y0 + j * step
                if inside(x, y, poly[0]) and not any(inside(x, y, h) for h in poly[1:]):
                    d = edge_km(x, y, poly)
                    if d > best[0]: best = (d, x, y)
        x0, x1, y0, y1 = best[1] - 2 * step, best[1] + 2 * step, best[2] - 2 * step, best[2] + 2 * step
    return best

def area_km2(geom):   # outlines minus holes, on an equal-area-ish projection (fine for sizes)
    total = 0
    for poly in ([geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']):
        for i, r in enumerate(poly):
            k = math.cos(math.radians(sum(p[1] for p in r) / len(r)))
            a = abs(area([(x * k, y) for x, y in r])) * 111.2 ** 2
            total += -a if i else a
    return round(total)
SIMPLIFY = 0.03   # degrees (~3 km): points closer than this to the simplified line are dropped

def simplify(pts, tol):   # Douglas–Peucker, with longitude scaled by cos(latitude)
    if len(pts) < 3: return pts
    k = math.cos(math.radians(sum(p[1] for p in pts) / len(pts)))
    keep = [False] * len(pts); keep[0] = keep[-1] = True; stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        ax, ay, bx, by = pts[i][0] * k, pts[i][1], pts[j][0] * k, pts[j][1]
        dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy) or 1e-12
        far, fi = 0, -1
        for m in range(i + 1, j):
            d = abs((pts[m][0] * k - ax) * dy - (pts[m][1] - ay) * dx) / L
            if d > far: far, fi = d, m
        if far > tol: keep[fi] = True; stack += [(i, fi), (fi, j)]
    return [p for p, kp in zip(pts, keep) if kp]

def flat(pts):
    pts = [(round(x, 2), round(y, 2)) for x, y in pts]
    pts = [p for i, p in enumerate(pts) if i == 0 or p != pts[i - 1]]
    return [v for p in pts for v in p] if len(pts) > 1 else None

def write(name, data, count):
    dest = pathlib.Path(__file__).resolve().parent.parent / 'geo' / name
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(json.dumps(data, separators=(',', ':')))
    print(f'{dest}: {count} points, {dest.stat().st_size // 1024} KB')

kind, path = sys.argv[1], sys.argv[2]
src = json.load(open(path))
if kind == 'states':
    out = {}
    for f in src['features']:
        c, g = f['properties'].get('ADM0_NAME'), f['geometry']
        if c not in STATES or not g: continue
        for line in ([g['coordinates']] if g['type'] == 'LineString' else g['coordinates']):
            fl = flat(simplify(line, SIMPLIFY))
            if fl: out.setdefault(c.lower(), []).append(fl)
    missing = [c for c in STATES if c.lower() not in out]
    if missing: sys.exit(f'not in the file: {missing}')
    labels = {}
    for f in json.load(open(sys.argv[3]))['features']:
        p = f['properties']
        if p.get('admin') not in LABELLED: continue
        iso, g = p['iso_3166_2'], f['geometry']
        lng, lat = p['longitude'], p['latitude']
        # Natural Earth's label point, unless it's crowding an edge (andhra pradesh's sat on
        # the telangana border): then the state's most inside point
        polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
        here = max(edge_km(lng, lat, pl) for pl in polys if inside(lng, lat, pl[0])) if any(inside(lng, lat, pl[0]) for pl in polys) else 0
        far, mx, my = middle(g)
        if here < 0.5 * far:
            print(f'  {iso}: label moved inside ({here:.0f} km from an edge → {far:.0f} km)')
            lng, lat = mx, my
        labels.setdefault(p['admin'].lower(), []).append([NEW_CODES.get(iso, iso.split('-')[1]), round(lng, 2), round(lat, 2), area_km2(g)])
    if sorted(labels) != sorted(c.lower() for c in LABELLED): sys.exit(f'labels missing: {labels.keys()}')
    for ls in labels.values(): ls.sort(key=lambda l: -l[3])   # biggest first: they win when names would overlap
    write('states.json', {'lines': out, 'labels': labels}, sum(len(l) // 2 for ls in out.values() for l in ls))
    sys.exit()
if kind != 'lakes': sys.exit('first argument: lakes or states')
found = {f['properties']['name']: f['geometry'] for f in src['features'] if f['properties'].get('name') in LAKES}
missing = [n for n in LAKES if n not in found]
if missing: sys.exit(f'not in the file: {missing}')
out = []
for name in LAKES:
    g = found[name]
    polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
    out.append({'n': name.lower(), 'p': [[ring(p[0], True)] + [ring(h, False) for h in p[1:] if abs(area(h)) >= MIN_ISLAND] for p in polys]})
write('lakes.json', out, sum(len(r) // 2 for l in out for p in l['p'] for r in p))
