"""Rebuild the Duesund visualisation from open Kartverket chart data.

Requires NumPy and SciPy. The default build uses the bundled source extract.
Pass --refresh to request a new extract and check the chart polygons again.
"""

import argparse
import json
from math import ceil, cos, pi, radians, sin, sqrt
from pathlib import Path
from urllib.request import urlopen
from xml.etree import ElementTree as ET

import numpy as np
from scipy.interpolate import LinearNDInterpolator, RegularGridInterpolator
from scipy.spatial import cKDTree

SITE = (60.808954, 5.302267)
PRODUCT = "https://data.norge.no/nb/datasets/48cc18ef-1317-3ddd-9ca4-a06d8ffa0196/sjokart-dybdedata"
SOURCE = "Kartverket · Sjøkart – Dybdedata"
EXTRACT = Path(__file__).with_name("duesund-source.json")
OUTPUT = EXTRACT.parent.parent / "public/data/duesund.json"
WFS = "https://wfs.geonorge.no/skwms1/wfs.dybdedata?service=WFS&version=2.0.0&request=GetFeature"
LOCAL_BOX = "60.800,5.291,60.822,5.330"
SITE_BOX = "60.80850,5.30134,60.80941,5.30319"
AXIS = np.arange(-50, 51, 2)
GRID = np.stack(np.meshgrid(AXIS, AXIS), axis=-1)


def local(coords):
    """ETRS89 lat/lon → east and south in metres on a local GRS80 plane."""
    lat = radians(SITE[0])
    e2 = 0.0066943800229
    d = 1 - e2 * sin(lat) ** 2
    scale = pi / 180 * 6378137
    east = scale * cos(lat) / sqrt(d)
    north = scale * (1 - e2) / d**1.5
    return (np.asarray(coords) - SITE)[:, ::-1] * [east, -north]


def get_layer(name, xml_dir):
    if xml_dir:
        return ET.parse(xml_dir / (name + ".xml")).getroot()
    bbox = SITE_BOX if name == "Dybdeareal" else LOCAL_BOX
    url = f"{WFS}&typenames=app:{name}&bbox={bbox},urn:ogc:def:crs:EPSG::4258"
    with urlopen(url, timeout=60) as response:
        root = ET.fromstring(response.read())
    if not root.tag.endswith("FeatureCollection") or "next" in root.attrib:
        raise ValueError(f"Incomplete WFS response for {name}")
    return root


def read_source(xml_dir):
    """Keep consecutive runs of published vertices within 140 m of the site."""
    segments = []
    for layer in ("Dybdekurve", "Dybdepunkt", "Grunne"):
        for member in get_layer(layer, xml_dir).findall("{*}member"):
            feature = member[0]
            tag = "posList" if layer == "Dybdekurve" else "pos"
            pos = feature.find(".//{*}" + tag)
            coords = np.fromstring(pos.text, sep=" ").reshape(-1, 2)
            indices = np.flatnonzero(np.linalg.norm(local(coords), axis=1) <= 140)
            for run in np.split(indices, np.flatnonzero(np.diff(indices) > 1) + 1):
                if run.size:
                    segments.append(dict(
                        layer=layer, id=feature.findtext(".//{*}lokalId"),
                        updated=feature.findtext("{*}oppdateringsdato")[:10],
                        depth=float(feature.findtext("{*}dybde")), latlon=coords[run].tolist()
                    ))
    return dict(source=SOURCE, url=PRODUCT, license="https://creativecommons.org/licenses/by/4.0/",
                crs="EPSG:4258", segments=segments)


def interpolate(source):
    points = []
    chart_vertices = []
    spot_depths = []
    for segment in source["segments"]:
        vertices = local(segment["latlon"])
        depth = segment["depth"]
        chart_vertices.extend(vertices)
        if segment["layer"] != "Dybdekurve" and np.abs(vertices[0]).max() <= 50:
            spot_depths.append((*vertices[0], depth))
        points.append((*vertices[0], depth))
        for a, b in zip(vertices, vertices[1:]):
            # Keep the triangulation close to bent contours. Extra positions
            # on the original straight line carry its same published depth.
            steps = max(1, ceil(np.linalg.norm(b - a) / 5))
            for p in np.linspace(a, b, steps + 1)[1:]:
                points.append((*p, depth))
    unique = np.unique(points, axis=0)
    interp = LinearNDInterpolator(unique[:, :2], unique[:, 2])
    depths = interp(GRID)
    if not np.all(np.isfinite(depths) & (depths > 0)):
        raise ValueError("Grid contains above-water or unsupported samples")
    rounded = np.round(depths, 1)
    sampling = RegularGridInterpolator((AXIS, AXIS), rounded)
    distances = cKDTree(chart_vertices).query(GRID)[0]
    print(f"Nearest chart vertex: median {np.median(distances):.2f} m, maximum {distances.max():.2f} m.")
    for x, y, z in spot_depths:
        value = sampling([[y, x]])[0]
        print(f"Chart point {z} m, bilinear mesh depth {value:.3f} m.")
    return rounded


def polygon_mask(feature):
    """Ray-crossing test over GML exterior and interior rings."""
    x, y = GRID[..., 0], GRID[..., 1]
    inside = np.zeros(x.shape, dtype=bool)
    for ring in feature.iterfind(".//{*}posList"):
        p = local(np.fromstring(ring.text, sep=" ").reshape(-1, 2))
        for (x0, y0), (x1, y1) in zip(p, p[1:]):
            if y0 == y1 or min(y0, y1) > 50 or max(y0, y1) < -50 or max(x0, x1) < -50:
                continue
            inside ^= ((y0 > y) != (y1 > y)) & (x0 + (x1-x0) * (y-y0) / (y1-y0) > x)
    return inside


def verify(depths, xml_dir):
    matches = np.zeros(depths.shape, dtype=bool)
    for member in get_layer("Dybdeareal", xml_dir).findall("{*}member"):
        lo = float(member[0].findtext("{*}minimumsdybde"))
        hi = float(member[0].findtext("{*}maksimumsdybde"))
        matches |= polygon_mask(member[0]) & (lo <= depths) & (depths <= hi)
    if not matches.all():
        raise ValueError(f"{(~matches).sum()} nodes outside mapped water or charted depth bands")
    for member in get_layer("Datakvalitet", xml_dir).findall("{*}member"):
        count = polygon_mask(member[0]).sum()
        if count:
            print("Grid nodes in CATZOC", member[0].findtext("{*}catzoc"), int(count))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="Download new WFS layers")
    parser.add_argument("--xml-dir", type=Path, help="Refresh from a local folder of WFS XML files")
    args = parser.parse_args()
    refresh = args.refresh or args.xml_dir
    source = read_source(args.xml_dir) if refresh else json.loads(EXTRACT.read_text(encoding="utf-8"))
    depths = interpolate(source)
    if refresh:
        verify(depths, args.xml_dir)
        EXTRACT.write_text(json.dumps(source, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    result = dict(lat=SITE[0], lon=SITE[1], width=100, height=100, cols=len(AXIS), rows=len(AXIS),
                  resolution=2, source=SOURCE, url=PRODUCT, license=source["license"],
                  datum="Chart datum (EPSG:9672)", crs=source["crs"],
                  interpolation="Linear Delaunay interpolation of chart contours, spot depths and shoals",
                  depths=depths.ravel().tolist())
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{depths.size} nodes, {depths.min()}–{depths.max()} m. Centre {depths[25, 25]} m.")


if __name__ == "__main__":
    main()
