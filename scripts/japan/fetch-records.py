"""A Japanese city's buildings from Japan's open 3D city records (Project PLATEAU, MLIT): where each is, its height, floors, use and
structure, for records.mjs. No shapes or pictures are kept, only the list beside each tile's models.

python3 fetch-records.py OUT CODE [ward code...]   -> OUT/<ward>.tsv, of the city whose code starts so (131 Tokyo's wards, 26100 Kyoto, 27100 Osaka): id, lon, lat, height (m), floors, use, structure, m2 of its roof, its box (m), the height of most of its roof (m)

Licence: Public Data License 1.0 / CC BY 4.0, any use with the source named and that it's been worked on
(https://www.mlit.go.jp/plateau/site-policy/). RECORDS_CREDIT in records.js names it."""
import concurrent.futures, json, math, os, struct, sys, urllib.request

LIST = 'https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets'


def get(url, part=None):
    for turn in range(4):
        try:
            ask = urllib.request.Request(url, headers={'Range': f'bytes={part[0]}-{part[1] - 1}'} if part else {})
            with urllib.request.urlopen(ask, timeout=90) as res:
                data = res.read()
                return data[part[0]:part[1]] if part and res.status == 200 else data
        except Exception as err:
            if turn == 3:
                raise RuntimeError(f'{url}: {err}')


def tiles(url):
    """Every model file of a tile set (a coarse one can hold a building its finer ones don't)."""
    base, out = url.rsplit('/', 1)[0], []

    def walk(node):
        at = (node.get('content') or {}).get('uri') or (node.get('content') or {}).get('url')
        if at and at.endswith('.json'):
            out.extend(tiles(f'{base}/{at}'))
        elif at:
            out.append(f'{base}/{at}')
        for kid in node.get('children', []):
            walk(kid)
    walk(json.loads(get(url))['root'])
    return out


KIND = {'DOUBLE': 'd', 'FLOAT': 'f', 'INT': 'i', 'UNSIGNED_INT': 'I', 'SHORT': 'h', 'UNSIGNED_SHORT': 'H', 'BYTE': 'b', 'UNSIGNED_BYTE': 'B'}


def tabled(url):
    """A model file's list, whichever way it's written: how many, and a way to ask for a column."""
    head = get(url, (0, 28))
    if head[:4] == b'b3dm':
        _, _, _, fj, fb, bj, bb = struct.unpack('<4sIIIIII', head)
        body = get(url, (28, 28 + fj + fb + bj + bb))
        n = json.loads(body[:fj])['BATCH_LENGTH']
        table, raw = json.loads(body[fj + fb:fj + fb + bj]), body[fj + fb + bj:]

        def column(name):
            v = table.get(name)
            if isinstance(v, dict):
                return struct.unpack_from(f'<{n}{KIND[v["componentType"]]}', raw, v['byteOffset'])
            return v or [None] * n
        return n, column
    # (Newer ones are glTF, with a table of properties.)
    body = get(url)
    long = struct.unpack_from('<I', body, 12)[0]
    model, raw = json.loads(body[20:20 + long]), body[28 + long:]
    kept = model.get('extensions', {}).get('EXT_structural_metadata')
    if not kept:
        return 0, lambda name: []
    table = kept['propertyTables'][0]
    n, kinds = table['count'], kept['schema']['classes'][table['class']]['properties']

    def view(i):
        v = model['bufferViews'][i]
        return raw[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]

    def column(name):
        v = table['properties'].get(name)
        if not v:
            return [None] * n
        kind, none = kinds[name], kinds[name].get('noData')
        if kind['type'] == 'STRING':
            wide = {'UINT8': 'B', 'UINT16': 'H', 'UINT64': 'Q'}.get(v.get('stringOffsetType'), 'I')
            at, text = struct.unpack_from(f'<{n + 1}{wide}', view(v['stringOffsets'])), view(v['values'])
            out = [text[at[i]:at[i + 1]].decode() for i in range(n)]
        else:
            out = struct.unpack_from(f"<{n}{ {'INT8': 'b', 'UINT8': 'B', 'INT16': 'h', 'UINT16': 'H', 'INT32': 'i', 'UINT32': 'I', 'FLOAT32': 'f', 'FLOAT64': 'd'}[kind['componentType']]}", view(v['values']))
        return [None if q == none else q for q in out]
    return n, column


NAMES = ['gml_id', '_x', '_y', 'bldg:measuredHeight', 'bldg:storeysAboveGround', 'bldg:usage', 'uro:BuildingDetailAttribute_uro:fireproofStructureType',
         'uro:BuildingDetailAttribute_uro:buildingRoofEdgeArea', '_xmin', '_xmax', '_ymin', '_ymax', '_zmin', '_zmax']


def rows(url):
    n, column = tabled(url)
    for id, x, y, high, floors, use, made, area, x0, x1, y0, y1, z0, z1 in zip(*map(column, NAMES)):
        wide, deep = (x1 - x0) * 111320 * math.cos(math.radians(y)), (y1 - y0) * 110950
        said = ['' if v is None or v in (-9999, 9999, '不明') else f'{v:g}' if isinstance(v, (int, float)) else v for v in (high, floors, use, made, area)]
        yield id, '\t'.join([id, f'{x:.7f}', f'{y:.7f}', *said, f'{wide:.0f}x{deep:.0f}', f'{z1 - z0:.1f}']) + '\n'


def ward(d, out):
    code = d['ward_code'] or d['city_code']
    file, had = os.path.join(out, f'{code}.tsv'), {}
    if not os.path.exists(file):
        with concurrent.futures.ThreadPoolExecutor(8) as pool:
            for got in pool.map(lambda url: list(rows(url)), tiles(d['url'])):
                had.update(got)
        with open(file + '.part', 'w') as f:
            f.writelines(had.values())
        os.replace(file + '.part', file)
    return code, len(had)


if __name__ == '__main__':
    out, city, wards = sys.argv[1], sys.argv[2], sys.argv[3:]
    os.makedirs(out, exist_ok=True)
    sets = [d for d in json.loads(get(LIST))['datasets'] if (d['city_code'] or '').startswith(city) and d['type_en'] == 'bldg' and d['lod'] == '1' and d['format'] == '3D Tiles']
    with concurrent.futures.ProcessPoolExecutor(4) as pool:
        for job in concurrent.futures.as_completed([pool.submit(ward, d, out) for d in sets if not wards or (d['ward_code'] or d['city_code']) in wards]):
            print(*job.result(), flush=True)
