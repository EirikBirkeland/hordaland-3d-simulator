"""Rebuild public/data/hola.* from Fallati et al. (2025), https://doi.org/10.18710/2WSUQD.

Use Python 3.11+ with numpy, Pillow and rasterio. Pass a cache folder for downloads.
The mesh samples the published depth grid directly. Only the RGBA layer is resampled.
"""
import argparse
import hashlib
import json
from pathlib import Path
from shutil import copyfileobj
from urllib.request import urlopen
from zipfile import ZipFile

import numpy as np
from PIL import Image
from rasterio import Env
from rasterio.enums import Resampling
from rasterio.io import MemoryFile
from rasterio.warp import transform
from rasterio.windows import Window

OUT = Path(__file__).resolve().parents[1] / "public" / "data"
URL = "https://dataverse.no/api/access/datafile/"
SIZE = 4096
CHECKSUM = {
    255034: "e9c6eab85b3235405577eefeaec35233",
    255037: "3b99494302133c8afa2a5af28393f23f",
    255041: "e6425363497ae041726f86576d20cfd8",
}


def source(directory, file_id):
    path = directory / f"{file_id}.full"
    if not path.exists():
        print("Downloading", URL + str(file_id))
        temporary = path.with_suffix(".tmp")
        with urlopen(URL + str(file_id), timeout=180) as response, temporary.open("wb") as fp:
            copyfileobj(response, fp)
        temporary.replace(path)
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "md5").hexdigest() != CHECKSUM[file_id]:
            raise ValueError(f"Checksum differs from the archive record for {path}")
    return path


def terrain(path):
    with path.open() as fp:
        header = dict(next(fp).split() for _ in range(6))
        z = np.loadtxt(fp)
    spacing = float(header["cellsize"])
    rows, cols = int(header["nrows"]), int(header["ncols"])
    assert z.shape == (rows, cols) and spacing == 0.5
    # This complete 100 m window contains both surveyed patches.
    row, col = 350, 465
    w = float(header["xllcenter"]) + col * spacing
    n = float(header["yllcenter"]) + (rows - 1 - row) * spacing
    block = z[row:row + 201, col:col + 201]
    assert block.shape == (201, 201) and np.all(block != float(header["nodata_value"]))
    assert np.all((-230 < block) & (block < -200))
    lon, lat = transform("EPSG:32633", "EPSG:4326", [w + 50], [n - 50])
    return dict(lat=round(lat[0], 8), lon=round(lon[0], 8), width=100, height=100,
                cols=201, rows=201, resolution=spacing, source="EMAN7 · Node 7 · Fallati et al. (2025)",
                url="https://doi.org/10.18710/2WSUQD", license="CC0-1.0", survey="CAGE22-3 · June 2022",
                crs="EPSG:32633", west=w, north=n, depths=(-block).flatten().tolist())


def add_survey(canvas, terrain, path, area):
    name = f"EMAN7_NODE7_Area_{area}"
    with ZipFile(path) as archive:
        sx, r1, r2, sy, x, y = map(float, archive.read(name + ".tfw").split())
        assert r1 == r2 == 0 and sx == -sy
        with MemoryFile(archive.read(name + ".tif")) as mem, mem.open() as im:
            assert im.count == 4 and im.crs.to_epsg() == 32633
            # The world file stores the first pixel centre, GeoTIFF stores the corner.
            assert np.allclose(im.xy(0, 0), [x, y], rtol=0, atol=0.00001)
            assert np.allclose(im.res, [sx, sx])
            scale = SIZE / terrain["width"]
            dx = round((im.bounds.left - terrain["west"]) * scale)
            dy = round((terrain["north"] - im.bounds.top) * scale)
            dw = round((im.bounds.right - terrain["west"]) * scale) - dx
            dh = round((terrain["north"] - im.bounds.bottom) * scale) - dy
            # Count visible source pixels in strips. Area 3 has over a billion pixels.
            count = 0
            for start in range(0, im.height, 512):
                window = Window(0, start, im.width, min(512, im.height - start))
                count += np.count_nonzero(im.read(4, window=window) > 127)
            footprint = round(float(count * sx**2), 2)
            data = im.read(out_shape=(4, dh, dw), resampling=Resampling.average)
            data[:, data[3] < 8] = 0
            raster = Image.fromarray(data.transpose(1, 2, 0))
        assert 0 <= dx < dx + dw <= SIZE and 0 <= dy < dy + dh <= SIZE
        canvas.alpha_composite(raster, (dx, dy))
        return dict(area=area, file=URL + path.stem, sourceResolution=sx,
                    observedSquareMetres=footprint, pixels=[dx, dy, dw, dh])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    args = parser.parse_args()
    args.cache.mkdir(exist_ok=True, parents=True)
    OUT.mkdir(exist_ok=True, parents=True)
    mesh = terrain(source(args.cache, 255034))
    image = Image.new("RGBA", (SIZE, SIZE))
    with Env(GDAL_CACHEMAX=128 * 1024**2):
        areas = [add_survey(image, mesh, source(args.cache, key), index)
                 for key, index in [(255037, 2), (255041, 3)]]
    mesh["photo"] = dict(path="data/hola.png", size=SIZE, northUp=True, areas=areas)
    image.save(OUT / "hola.png")
    (OUT / "hola.json").write_text(json.dumps(mesh, separators=(",", ":")) + "\n")
    print("Measured depths", min(mesh["depths"]), max(mesh["depths"]), "m")
    print(mesh["photo"])


if __name__ == "__main__":
    main()
