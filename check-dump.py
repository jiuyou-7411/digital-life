#!/usr/bin/env python3
"""检查原始导出里的 channels / abilities 数据"""
import gzip
import os
import sys

SRC = os.environ.get("DUMP_SRC", "/opt/digital-life/pkg/db.sql.gz")


def scan(path):
    counts = {}
    samples = {}
    cur = None
    opener = gzip.open if path.endswith(".gz") else open
    with opener(path, "rt", encoding="utf-8", errors="replace") as f:
        for line in f:
            if line.startswith("COPY public."):
                parts = line.split()
                cur = parts[1].replace("public.", "")
                counts.setdefault(cur, 0)
                samples.setdefault(cur, [])
                continue
            if cur is None:
                continue
            if line.rstrip("\n") == "\\.":
                cur = None
                continue
            counts[cur] += 1
            if len(samples[cur]) < 2:
                samples[cur].append(line.rstrip("\n")[:300])
    return counts, samples


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else SRC
    counts, samples = scan(path)
    print(f"文件: {path}")
    print(f"表数量: {len(counts)}")
    print()
    for key in ("channels", "abilities", "models", "tokens", "users"):
        print(f"{key:<12} {counts.get(key, 0)} 行")
    print()
    print("=== channels 样例 ===")
    for s in samples.get("channels", []):
        print(" ", s)
    print()
    print("=== abilities 样例 ===")
    for s in samples.get("abilities", []):
        print(" ", s)
    print()
    print("=== 所有非空表 ===")
    for k, v in sorted(counts.items(), key=lambda x: -x[1]):
        if v:
            print(f"  {k:<32} {v}")
