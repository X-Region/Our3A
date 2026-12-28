"""Run with Python 3.12. Optional argument: reference HTML path."""
import gzip
import json
import random
import statistics
import struct
import sys
from pathlib import Path


def measure(data):
    return len(data), len(gzip.compress(data, compresslevel=9, mtime=0))


def tile(seed):
    rng = random.Random(seed)
    buildings = []
    for i in range(16):
        buildings.append(dict(x=1600+3200*(i%4), z=1600+3200*(i//4),
                              w=rng.randrange(16, 25)*100, d=rng.randrange(15, 25)*100,
                              floors=rng.randint(4, 16), mat=rng.randrange(8)))
    recipe = json.dumps(dict(v=1, buildings=buildings), separators=(',', ':')).encode()
    records = bytearray()

    def box(x, y, z, w, h, d, mat):
        records.extend(struct.pack('<6HB', x, y, z, w, h, d, mat))

    for b in json.loads(recipe)['buildings']:
        x, z, w, d, floors, mat = (b[k] for k in ('x','z','w','d','floors','mat'))
        box(x, floors*160, z, w, floors*320, d, mat)
        for level in range(floors):
            for side in (-1, 1):
                for span, front in ((w, True), (d, False)):
                    for offset in range(150-span//2, span//2-149, 300):
                        y = level*320+170
                        if front:
                            box(x+offset, y, z+side*d//2, 150, 160, 10, 8)
                        else:
                            box(x+side*w//2, y, z+offset, 10, 160, 150, 8)
    return (len(records)//13, *measure(recipe), *measure(records))


if __name__ == '__main__':
    if len(sys.argv)>1:
        print('HTML raw/gzip', measure(Path(sys.argv[1]).read_bytes()))
    print('boxes, recipe raw/gzip, instance raw/gzip (bytes)')
    rows = [tile(i) for i in range(100)]
    for fn in (min, statistics.mean, max):
        print(fn.__name__, *(round(fn(col), 2) for col in zip(*rows)))
