"""Interpolate the Nordnes dive mesh from public Kartverket soundings and contours."""

import argparse
import json
from pathlib import Path
from urllib.request import urlopen
import xml.etree.ElementTree as ET

import numpy as np
from pyproj import Transformer
from scipy.interpolate import CloughTocher2DInterpolator, RegularGridInterpolator
from scipy.spatial import cKDTree


ROOT = Path(__file__).resolve().parents[1]
CHART = ROOT / 'tools/bergen-chart.json'
MESH = ROOT / 'public/data/bergen-dive.json'
CENTRE = np.array([-32805, 6735440])  # East, north in EPSG:25833
HALF, BUFFER = 50, 20
LICENCE = 'https://creativecommons.org/licenses/by/4.0/'
CATALOGUE = 'https://kartkatalog.geonorge.no/no/metadata/2751aacf-5472-4850-a208-3532a51c529a'
QUERY = ('https://wfs.geonorge.no/skwms1/wfs.dybdedata?service=WFS&version=2.0.0'
         '&request=GetFeature&typeNames=app:{}&srsName=urn:ogc:def:crs:EPSG::25833'
         '&bbox=60.394,5.284,60.413,5.331,urn:ogc:def:crs:EPSG::4258')


def get_chart():
    """Clip vertices to the buffered site. Keep coordinates in original UTM metres."""
    source = {
        'attribution': '© Kartverket, Sjøkart – Dybdedata. Clipped chart vertices.',
        'url': CATALOGUE, 'license': LICENCE, 'crs': 'EPSG:25833',
        'datum': 'EPSG:9672', 'query': QUERY, 'features': []
    }
    for layer, tag in [('Dybdepunkt', 'pos'), ('Dybdekurve', 'posList')]:
        with urlopen(QUERY.format(layer), timeout=90) as response:
            root = ET.parse(response)
        for feature in root.findall('.//{*}' + layer):
            geometry = feature.find('.//{*}' + tag)
            if geometry is None:
                raise ValueError(f'Cannot read geometry of {layer}')
            xy = np.fromstring(geometry.text, sep=' ').reshape(-1, 2)
            keep = np.max(np.abs(xy - CENTRE), axis=1) <= HALF + BUFFER
            if not keep.any():
                continue
            source['features'].append({
                'layer': layer, 'id': feature.findtext('.//{*}lokalId'),
                'updated': feature.findtext('.//{*}oppdateringsdato'),
                'extract': feature.findtext('.//{*}datauttaksdato'),
                'depth': float(feature.findtext('.//{*}dybde')),
                'xy': xy[keep].tolist(),
            })
    return source


def grid(source):
    rows, soundings, contours = [], [], []
    for feature in source['features']:
        xy = np.array(feature['xy']) - CENTRE
        z = feature['depth']
        within = np.max(np.abs(xy), axis=1) <= HALF
        if feature['layer'] == 'Dybdepunkt':
            soundings.extend([x, y, z] for x, y in xy[within])
        elif within.any():
            contours.append(z)
        rows.extend([x, y, z] for x, y in xy)
    if not soundings or not contours:
        raise ValueError('Expected both public chart layers within the site')
    vertices = np.unique(rows, axis=0)
    xy, depths = vertices[:, :2], vertices[:, 2]
    if len(np.unique(xy, axis=0)) != len(vertices):
        raise ValueError('Different depths at a single vertex')
    # The first row runs west to east along the northern edge.
    scale = np.arange(-HALF, HALF + 1)
    x, y = np.meshgrid(scale, scale[::-1])
    interpolator = CloughTocher2DInterpolator(xy, depths)
    z = interpolator(x, y).round(2)
    if not np.isfinite(z).all() or z.min() <= 0:
        raise ValueError('Grid must be wholly submerged and inside the data hull')
    distances = cKDTree(xy).query(np.stack([x, y], axis=-1))[0]
    # Check the rounded raster at each original sounding, including off-grid ones.
    represented = RegularGridInterpolator((scale[::-1], scale), z)
    points = np.array(soundings)
    error = np.abs(represented(points[:, 1::-1]) - points[:, 2])
    print(f'{len(vertices)} buffered vertices, {len(points)} in-square soundings, '
          f'{len(contours)} in-square contours at {min(contours)}–{max(contours)} m')
    print(f'Farthest mesh node from a chart vertex {distances.max():.2f} m, '
          f'maximum resampling error at soundings {error.max():.3f} m')
    print(f'Depth range {z.min()}–{z.max()} m, centre {z[HALF, HALF]} m')
    if distances.max() > BUFFER or error.max() > 0.2:
        raise ValueError('Review data coverage and interpolation before publishing')
    lon, lat = Transformer.from_crs(25833, 4258, always_xy=True).transform(*CENTRE)
    return {
        'lat': round(lat, 8), 'lon': round(lon, 8),
        'east': int(CENTRE[0]), 'north': int(CENTRE[1]),
        'width': 2 * HALF, 'height': 2 * HALF,
        'cols': z.shape[1], 'rows': z.shape[0], 'resolution': 1,
        'source': 'Kartverket · Sjøkart – Dybdedata',
        'url': CATALOGUE, 'license': LICENCE,
        'datum': 'Chart datum (EPSG:9672)', 'crs': 'EPSG:25833',
        'interpolation': 'Clough–Tocher from chart contours and soundings',
        'depths': z.ravel().tolist(),
    }


def save(path, obj):
    path.write_text(json.dumps(obj, separators=(',', ':'), ensure_ascii=False,
                               allow_nan=False) + '\n', encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true',
                        help='Fetch and replace the bundled Kartverket chart extract')
    args = parser.parse_args()
    chart = get_chart() if args.refresh else json.loads(CHART.read_text(encoding='utf-8'))
    mesh = grid(chart)
    if args.refresh:
        save(CHART, chart)
    save(MESH, mesh)
