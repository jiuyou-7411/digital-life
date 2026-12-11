#!/usr/bin/env python3
"""对比原始 dump 与当前库的 options 差异"""
import gzip
import os
import subprocess

SRC = os.environ.get("DUMP_SRC", "/opt/digital-life/pkg/db.sql.gz")
DB = os.environ.get("DB_NAME", "new-api")


def dump_options(path):
    cur = None
    rows = []
    with gzip.open(path, "rt", encoding="utf-8", errors="replace") as f:
        for line in f:
            if line.startswith("COPY public.options "):
                cur = True
                continue
            if cur:
                if line.rstrip("\n") == "\\.":
                    break
                rows.append(line.rstrip("\n"))
    return rows


def current_options():
    r = subprocess.run(
        ["su", "-", "postgres", "-c",
         f"psql -d {DB} -tAc \"select key from options order by key\""],
        capture_output=True, text=True)
    return [x for x in r.stdout.splitlines() if x.strip()]


def key_of(row):
    # COPY 行是 tab 分隔，第一列是 key
    return row.split("\t")[0]


if __name__ == "__main__":
    src_rows = dump_options(SRC)
    src_keys = {key_of(r) for r in src_rows}
    cur_keys = set(current_options())

    print(f"原始 options: {len(src_rows)} 行 / {len(src_keys)} 个 key")
    print(f"当前 options: {len(cur_keys)} 个 key")
    print()
    missing = sorted(src_keys - cur_keys)
    print(f"=== 缺失的 key（{len(missing)}）===")
    for k in missing:
        print("  -", k)
    extra = sorted(cur_keys - src_keys)
    print()
    print(f"=== 当前多出来的 key（{len(extra)}）===")
    for k in extra:
        print("  +", k)
    print()
    print("=== 关键价格配置是否存在 ===")
    for k in ("ModelRatio", "ModelPrice", "CompletionRatio", "GroupRatio", "UserUsableGroups"):
        in_src = "有" if k in src_keys else "无"
        in_cur = "有" if k in cur_keys else "无"
        print(f"  {k:<20} 原始:{in_src}  当前:{in_cur}")
