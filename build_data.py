#!/usr/bin/env python3
"""Convert the fcitx Boshiamy table (code<space>char per line) into
a char -> [codes] JSON, sorted longest-first (full code before shorthand).

Usage:
    python3 build_data.py boshiamy.txt data.json
"""
import json
import sys

VALID = set("abcdefghijklmnopqrstuvwxyz,.'[]")


def build(src_path: str, out_path: str) -> None:
    table: dict[str, list[str]] = {}
    with open(src_path, encoding="utf-8") as f:
        for line in f:
            line = line.rstrip("\n")
            if not line or line[0] in "[" or line.startswith(("键码", "码长")):
                continue
            parts = line.split(" ", 1)
            if len(parts) != 2:
                continue
            code, ch = parts[0], parts[1].strip()
            if len(ch) != 1:              # keep single characters only
                continue
            if not code or any(c not in VALID for c in code):
                continue
            up = code.upper()
            bucket = table.setdefault(ch, [])
            if up not in bucket:
                bucket.append(up)

    for ch in table:
        table[ch].sort(key=lambda c: (-len(c), c))

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(table, f, ensure_ascii=False, separators=(",", ":"))

    print(f"wrote {len(table)} characters -> {out_path}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    build(sys.argv[1], sys.argv[2])
