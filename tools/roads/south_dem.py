"""Sample the Masfjordnes road corridors from Kartverket's NHM DTM.

Run python3 south_dem.py WORKDIR, where WORKDIR/lines.json maps road IDs to
local [east, south] points in metres. GeoTIFFs are cached beside the input.
© Kartverket, Nasjonal høydemodell, CC BY 4.0.
"""
import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
import tifffile
from scipy.ndimage import map_coordinates

import height


WEST, NORTH, RESOLUTION = -28928, 6781696, 4
WIDTH, HEIGHT = 640, 960
OFFSETS = np.arange(-40, 41, 4)


def tile(folder, i, j):
    path = folder / f'dem-{i}-{j}.tif'
    west = WEST + RESOLUTION * WIDTH * i
    north = NORTH - RESOLUTION * HEIGHT * j
    spec = west, north, RESOLUTION, WIDTH, HEIGHT
    if not height.valid(path, spec):
        bbox = f'{west},{north-RESOLUTION*HEIGHT},{west+RESOLUTION*WIDTH},{north}'
        url = f'{height.WCS}&bbox={bbox}&width={WIDTH}&height={HEIGHT}&format=GeoTIFF'
        temp = path.with_suffix('.partial')
        subprocess.run(['curl', '--compressed', '--retry', '2', '--max-time', '240',
                        '-fsSL', '-A', 'HordalandRoadScene/1.0', url, '-o', str(temp)],
                       check=True)
        if not height.valid(temp, spec):
            raise ValueError(f'Invalid Kartverket response for {path.name}')
        temp.replace(path)
    return tifffile.imread(path)


def sections(coords, grid):
    points = np.asarray(coords, dtype=float)
    tangent = np.gradient(points, axis=0)
    normal = tangent[:, ::-1] * [1, -1]
    normal /= np.linalg.norm(normal, axis=1, keepdims=True)
    samples = points[:, None, :] + normal[:, None, :] * OFFSETS[None, :, None]
    x, z = samples.reshape(-1, 2).T
    easting, northing = height._utm.transform(5.302267+x/54440, 60.808954-z/111420)
    row = (NORTH - northing) / RESOLUTION - .5
    col = (easting - WEST) / RESOLUTION - .5
    if not ((row >= 0) & (row <= grid.shape[0]-1) &
            (col >= 0) & (col <= grid.shape[1]-1)).all():
        raise ValueError('Road or bank outside terrain grid')
    y = map_coordinates(grid, [row, col], order=1, prefilter=False, output=np.float64)
    y[~np.isfinite(y)] = 0
    return y.reshape(samples.shape[:2])


def main(folder):
    lines = json.loads((folder / 'lines.json').read_text())
    # Stitch before interpolating so samples spanning tile edges stay continuous.
    grid = np.block([[tile(folder, i, j) for i in range(2)] for j in range(2)])
    banks = {key: sections(coords, grid).tolist() for key, coords in lines.items()}
    middle = len(OFFSETS) // 2
    profile = {key: [row[middle] for row in rows] for key, rows in banks.items()}
    for name, data in [('sections', banks), ('profile', profile)]:
        path = folder / f'{name}.json'
        path.write_text(json.dumps(data, allow_nan=False, separators=(',', ':')))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('workdir', type=Path)
    main(parser.parse_args().workdir)
