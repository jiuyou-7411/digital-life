#!/usr/bin/env python3
"""对比 options 具体值：自用模式、模型价格"""
import gzip
import os
import json
import subprocess

SRC = os.environ.get("DUMP_SRC", "/opt/digital-life/pkg/db.sql.gz")
DB = os.environ.get("DB_NAME", "new-api")
KEYS = ("SelfUseModeEnabled", "ModelRatio", "ModelPrice", "CompletionRatio")


def dump_rows(path):
    cur = None
    rows = {}
    with gzip.open(path, "rt", encoding="utf-8", errors="replace") as f:
        for line in f:
            if line.startswith("COPY public.options "):
                cur = True
                continue
            if cur:
                if line.rstrip("\n") == "\\.":
                    break
                parts = line.rstrip("\n").split("\t")
                if len(parts) >= 2:
                    rows[parts[0]] = parts[1]
    return rows


def current():
    r = subprocess.run(
        ["su", "-", "postgres", "-c",
         f"psql -d {DB} -tA -F '|' -c \"select key, value from options\""],
        capture_output=True, text=True)
    out = {}
    for line in r.stdout.splitlines():
        if "|" in line:
            k, v = line.split("|", 1)
            out[k] = v
    return out


if __name__ == "__main__":
    src = dump_rows(SRC)
    cur = current()

    print("=== SelfUseModeEnabled ===")
    print("  原始:", src.get("SelfUseModeEnabled", "(缺失)"))
    print("  当前:", cur.get("SelfUseModeEnabled", "(缺失)"))
    print()

    for key in ("ModelRatio", "ModelPrice", "CompletionRatio"):
        s = src.get(key, "{}")
        c = cur.get(key, "{}")
        try:
            sj = json.loads(s)
        except Exception:
            sj = {}
        try:
            cj = json.loads(c)
        except Exception:
            cj = {}
        print(f"=== {key} === 原始 {len(sj)} 项 / 当前 {len(cj)} 项")
        only_src = sorted(set(sj) - set(cj))
        only_cur = sorted(set(cj) - set(sj))
        diff_val = [k for k in set(sj) & set(cj) if sj[k] != cj[k]]
        if only_src:
            print("  原始独有:", only_src[:20])
        if only_cur:
            print("  当前独有:", only_cur[:20])
        if diff_val:
            print("  值不同:", diff_val[:20])
        for m in ("gpt-5.5", "gpt-5.6-sol", "gpt-5.6-terra"):
            print(f"    {m:<14} 原始={sj.get(m, '无')}  当前={cj.get(m, '无')}")
        print()
