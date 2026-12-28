"""Validate the pilot tile using only the Python standard library."""
import gzip
import json
from pathlib import Path
import re
import sys

WORLD = Path(__file__).resolve().parents[1] / "world"
RANGES = dict(x=(0, 12800), z=(0, 12800), width=(600, 2800),
              depth=(600, 2800), turn=(0, 3), floors=(1, 16),
              bays=(1, 8), seed=(0, 2147483647))
CHOICES = dict(type=("qilou", "house", "shop"), wall=("cream", "gray", "brick"),
               awning=("green", "red", "none"))


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("duplicate key")
    return result


def check(name, data):
    if not re.fullmatch(r"p(0[1-9]|1[0-6])", name):
        raise ValueError("expected p01 through p16")
    if type(data) is not dict or set(data) != set(RANGES) | set(CHOICES) | {"id"}:
        raise ValueError("unexpected or missing fields")
    if data["id"] != name:
        raise ValueError("id must match filename")
    for key, (low, high) in RANGES.items():
        if type(data[key]) is not int or not low <= data[key] <= high:
            raise ValueError(f"{key} must be an integer in [{low}, {high}]")
    for key, allowed in CHOICES.items():
        if data[key] not in allowed:
            raise ValueError(f"{key} must be one of {allowed}")
    row, col = divmod(int(name[1:]) - 1, 4)
    w, d = data["width"], data["depth"]
    if data["turn"] % 2:
        w, d = d, w
    for axis, index, span in (("x", col, w), ("z", row, d)):
        if 2 * abs(data[axis] - (index * 3200 + 1600)) + span > 2800:
            raise ValueError(f"rotated footprint exceeds plot along {axis}")


def main():
    directory = WORLD / "12_8"
    if WORLD.is_symlink() or directory.is_symlink() or list(WORLD.iterdir()) != [directory]:
        raise ValueError("pilot accepts only world/12_8")
    items = []
    for path in sorted(directory.iterdir()):
        try:
            if (path.is_symlink() or not path.is_file() or path.suffix != ".json"
                    or path.stat().st_size > 4096):
                raise ValueError("expected regular .json file up to 4096 bytes")
            data = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique)
            check(path.stem, data)
            items.append(data)
        except (ValueError, RecursionError) as error:
            raise ValueError(f"{path.name}: {error}") from error
    if not items:
        raise ValueError("empty tile")
    tile = dict(tile=[12, 8], kit="gz-1", items=items)
    payload = json.dumps(tile, sort_keys=True, separators=(",", ":")).encode()
    print(f"12_8: {len(items)} plots, buildings only: {len(gzip.compress(payload, mtime=0))} gzip bytes")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError) as exc:
        sys.exit(str(exc))
