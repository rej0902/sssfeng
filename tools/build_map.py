"""납품 지도(#refsMap) SVG를 만든다.

사용법
  1. 시·도 경계 데이터(Natural Earth 1:10m admin-1, 퍼블릭 도메인)를 받는다.
     https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson
  2. 아래 PLACES에 납품 위치를 고친다. (id, 시·도, 표시 이름, 경도, 위도, 그 위치의 납품처 수)
     id는 index.html 목록의 li.client data-place 값과 같아야 한다.
  3. python3 tools/build_map.py ne_10m_admin_1_states_provinces.geojson map.svg
  4. map.svg 내용으로 index.html의 <svg class="map-svg"> … </svg>를 바꾼다.
     화면에 찍힌 검증 결과(BAD: 0)와 라벨 위치(%)도 확인한다.
"""
import json, math, sys

SRC, OUT = sys.argv[1], sys.argv[2]

SHORT = {
    '강원도': '강원', '경기도': '경기', '충청남도': '충남', '인천광역시': '인천', '전라북도': '전북',
    '전라남도': '전남', '경상남도': '경남', '부산광역시': '부산', '울산광역시': '울산', '경상북도': '경북',
    '제주특별자치도': '제주', '서울특별시': '서울', '대전광역시': '대전', '세종특별자치시': '세종',
    '충청북도': '충북', '광주광역시': '광주', '대구광역시': '대구',
}

# projection: equirectangular, scaled at 36°N
LON0, LON1, LAT0, LAT1 = 124.45, 132.15, 33.00, 38.70
KX = math.cos(math.radians(36))
W = 600.0
S = W / ((LON1 - LON0) * KX)
H = round((LAT1 - LAT0) * S, 1)

def proj(lon, lat):
    return ((lon - LON0) * KX * S, (LAT1 - lat) * S)

def dp(points, tol):
    """Douglas-Peucker on an open polyline."""
    if len(points) < 3:
        return points
    (x1, y1), (x2, y2) = points[0], points[-1]
    dx, dy = x2 - x1, y2 - y1
    norm = math.hypot(dx, dy) or 1e-9
    best, idx = -1, 0
    for i in range(1, len(points) - 1):
        px, py = points[i]
        d = abs(dy * px - dx * py + x2 * y1 - y2 * x1) / norm
        if d > best:
            best, idx = d, i
    if best > tol:
        return dp(points[: idx + 1], tol)[:-1] + dp(points[idx:], tol)
    return [points[0], points[-1]]

def simplify_ring(ring, tol):
    pts = [proj(*c[:2]) for c in ring]
    if pts[0] == pts[-1]:
        pts = pts[:-1]
    if len(pts) < 4:
        return pts
    # split the closed ring at the farthest point from the start so DP keeps its shape
    far = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
    a = dp(pts[: far + 1], tol)
    b = dp(pts[far:] + [pts[0]], tol)
    return a[:-1] + b[:-1]

def area(pts):
    return 0.5 * sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))

def path_d(rings):
    out = []
    for pts in rings:
        px, py = round(pts[0][0], 1), round(pts[0][1], 1)
        seg = [f"M{px:g} {py:g}"]
        rel = []
        for x, y in pts[1:]:
            x, y = round(x, 1), round(y, 1)
            dx, dy = round(x - px, 1), round(y - py, 1)
            if dx == 0 and dy == 0:
                continue
            rel.append(f"{dx:g} {dy:g}".replace(' -', '-'))
            px, py = x, y
        seg.append('l' + ' '.join(rel) + 'z')
        out.append(''.join(seg))
    return ''.join(out)

def pip(lon, lat, polys):
    inside = False
    for poly in polys:
        for ring in poly:
            n = len(ring)
            for i in range(n):
                x1, y1 = ring[i][:2]
                x2, y2 = ring[(i + 1) % n][:2]
                if (y1 > lat) != (y2 > lat):
                    xin = x1 + (lat - y1) * (x2 - x1) / (y2 - y1)
                    if lon < xin:
                        inside = not inside
    return inside

with open(SRC, encoding='utf-8') as f:
    gj = json.load(f)
feats = [ft for ft in gj['features'] if ft['properties'].get('adm0_a3') == 'KOR']

provinces = {}
for ft in feats:
    key = SHORT[ft['properties']['name_ko']]
    g = ft['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    provinces[key] = polys

TOL, MIN_AREA = 0.32, 0.7
land_paths = []
total_pts = 0
for key, polys in provinces.items():
    rings = []
    biggest = max(polys, key=lambda p: abs(area([proj(*c[:2]) for c in p[0]])))
    for poly in polys:
        outer = simplify_ring(poly[0], TOL)
        if len(outer) < 3:
            continue
        if abs(area(outer)) < MIN_AREA and poly is not biggest:
            continue
        rings.append(outer)
        for hole in poly[1:]:
            h = simplify_ring(hole, TOL)
            if len(h) >= 3 and abs(area(h)) >= MIN_AREA:
                rings.append(h)
    total_pts += sum(len(r) for r in rings)
    land_paths.append((key, path_d(rings)))

FACTORY = (128.300, 35.915)  # 성주군 (marker sits west of the 칠곡 pin)
PLACES = [
    # id, 시·도, 표시 이름, 경도, 위도, 납품처 수
    ('p01', '강원', '강원 사천', 128.862, 37.832, 1),
    ('p02', '강원', '강원 춘천', 127.730, 37.881, 1),
    ('p03', '경기', '경기 평택', 127.113, 36.992, 1),
    ('p04', '경기', '경기 포천', 127.200, 37.895, 1),
    ('p05', '경기', '경기 화성', 126.831, 37.200, 1),
    ('p06', '인천', '인천', 126.680, 37.460, 1),
    ('p07', '충북', '충북 증평', 127.581, 36.785, 1),
    ('p08', '충북', '충북 괴산', 127.787, 36.815, 3),
    ('p09', '충북', '충북 옥천', 127.571, 36.306, 1),
    ('p10', '세종', '세종', 127.289, 36.480, 1),
    ('p11', '경북', '경북 대창', 128.885, 35.885, 1),
    ('p12', '경북', '경북 영양', 129.112, 36.666, 2),
    ('p13', '경북', '경북 청송', 129.057, 36.436, 1),
    ('p14', '경북', '경북 칠곡', 128.401, 35.996, 2),
    ('p15', '경북', '경북 포항', 129.343, 36.019, 1),
    ('p16', '경북', '경북 안동', 128.700, 36.620, 1),
    ('p17', '대구', '대구 동명', 128.575, 35.930, 1),
    ('p18', '대구', '대구 매천동', 128.536, 35.904, 2),
    ('p19', '울산', '울산', 129.311, 35.539, 1),
    ('p20', '경남', '경남 창원', 128.681, 35.228, 1),
    ('p21', '제주', '제주 서귀포', 126.560, 33.254, 1),
    ('p22', '제주', '제주', 126.531, 33.500, 1),
]
ABROAD = [
    ('cn', '중국', 124.47, 36.95, 2),   # exits the map toward China
    ('jp', '일본', 131.35, 33.55, 1),       # toward Japan
]

report = []
fx, fy = proj(*FACTORY)
report.append(f"factory in 경북: {pip(*FACTORY, provinces['경북'])}  at ({fx:.1f},{fy:.1f})")
bad = 0
for pid, region, label, lon, lat, n in PLACES:
    ok = pip(lon, lat, provinces[region])
    hit = [k for k, p in provinces.items() if pip(lon, lat, p)]
    if not ok:
        bad += 1
    report.append(f"{pid} {label:8} -> in {region}: {ok}  (hits {hit})")
report.append(f"BAD: {bad}")

def quad(p0, p2, bend):
    (x0, y0), (x2, y2) = p0, p2
    mx, my = (x0 + x2) / 2, (y0 + y2) / 2
    dx, dy = x2 - x0, y2 - y0
    dist = math.hypot(dx, dy) or 1e-9
    nx, ny = -dy / dist, dx / dist
    if ny > 0:  # bulge northwards (up)
        nx, ny = -nx, -ny
    k = dist * bend
    cx, cy = mx + nx * k, my + ny * k
    # length by sampling
    L, px, py = 0.0, x0, y0
    for i in range(1, 41):
        t = i / 40
        x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x2
        y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y2
        L += math.hypot(x - px, y - py)
        px, py = x, y
    return f"M{x0:.1f} {y0:.1f}Q{cx:.1f} {cy:.1f} {x2:.1f} {y2:.1f}", L, dist

routes, pins = [], []
for pid, region, label, lon, lat, n in PLACES:
    x, y = proj(lon, lat)
    d, L, dist = quad((fx, fy), (x, y), 0.2)
    routes.append(f'<path class="route" data-place="{pid}" d="{d}" style="--len:{L:.1f}"/>')
    r = 3.4 + 1.1 * (n - 1)
    pins.append(
        f'<g class="pin" data-place="{pid}" data-region="{region}" data-label="{label}" data-dist="{dist:.1f}" '
        f'transform="translate({x:.1f} {y:.1f})">'
        f'<circle class="pin-ring" r="{r + 5:.1f}"/><circle class="pin-dot" r="{r:.1f}"/></g>'
    )
abroad_routes, abroad_ends = [], []
for aid, region, lon, lat, n in ABROAD:
    x, y = proj(lon, lat)
    d, L, dist = quad((fx, fy), (x, y), 0.16)
    abroad_routes.append(
        f'<path class="route is-abroad" data-place="{aid}" data-region="{region}" data-dist="{dist:.1f}" '
        f'd="{d}" style="--len:{L:.1f}"/>'
    )
    abroad_ends.append((aid, region, x, y))

dx_, dy_ = proj(131.866, 37.241)  # 독도

svg = []
svg.append(f'<svg class="map-svg" viewBox="0 0 {W:g} {H:g}" aria-hidden="true" focusable="false">')
svg.append('<g class="map-land">')
for key, d in land_paths:
    svg.append(f'<path class="prov" data-region="{key}" d="{d}"/>')
svg.append(f'<circle class="islet" cx="{dx_:.1f}" cy="{dy_:.1f}" r="1.6"/>')
svg.append('</g>')
svg.append('<g class="map-routes">' + ''.join(routes) + ''.join(abroad_routes) + '</g>')
svg.append('<g class="map-pins">' + ''.join(pins) + '</g>')
svg.append(f'<g class="factory" transform="translate({fx:.1f} {fy:.1f})"><circle class="factory-ring" r="11"/>'
           f'<rect class="factory-mark" x="-5.5" y="-5.5" width="11" height="11" rx="2"/><circle class="factory-core" r="2.2"/></g>')
svg.append('</svg>')

with open(OUT, 'w', encoding='utf-8') as f:
    f.write('\n'.join(svg))

pct = lambda x, y: (100 * x / W, 100 * y / H)
print('\n'.join(report))
print(f"viewBox 0 0 {W:g} {H:g}; S={S:.2f}; points={total_pts}; bytes={len(chr(10).join(svg))}")
print("factory pct: left %.2f%% top %.2f%%" % pct(fx, fy))
for aid, region, x, y in abroad_ends:
    print(f"{aid} end pct: left {100*x/W:.2f}% top {100*y/H:.2f}%")
print("dokdo pct: left %.2f%% top %.2f%%" % pct(dx_, dy_))
print("ulleung pct: left %.2f%% top %.2f%%" % pct(*proj(130.86, 37.50)))
