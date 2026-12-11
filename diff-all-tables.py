#!/usr/bin/env python3
"""对比原始 dump 与当前库所有表的行数，找遗漏"""
import gzip
import os
import subprocess

SRC = os.environ.get("DUMP_SRC", "/opt/digital-life/pkg/db.sql.gz")
DB = os.environ.get("DB_NAME", "new-api")


def src_counts(path):
    counts = {}
    cur = None
    with gzip.open(path, "rt", encoding="utf-8", errors="replace") as f:
        for line in f:
            if line.startswith("COPY public."):
                t = line.split()[1].replace("public.", "")
                cur = t
                counts.setdefault(t, 0)
                continue
            if cur is None:
                continue
            if line.rstrip("\n") == "\\.":
                cur = None
                continue
            counts[cur] += 1
    return counts


def cur_counts():
    sql = ("select relname, n_live_tup from pg_stat_user_tables "
           "order by relname;")
    path = "/tmp/_q_counts.sql"
    with open(path, "w") as f:
        f.write(sql + "\n")
    subprocess.run(["chmod", "644", path], check=False)
    r = subprocess.run(
        ["su", "-", "postgres", "-c",
         f'psql -d {DB} -tA -F "|" -f {path}'],
        capture_output=True, text=True)
    out = {}
    for line in r.stdout.splitlines():
        if "|" in line:
            k, v = line.split("|", 1)
            try:
                out[k] = int(v)
            except ValueError:
                out[k] = -1
    return out


if __name__ == "__main__":
    s = src_counts(SRC)
    c = cur_counts()
    print(f"{'表名':<34}{'原始':>8}{'当前':>8}   状态")
    print("-" * 64)
    problems = []
    for t in sorted(set(s) | set(c)):
        a = s.get(t, 0)
        b = c.get(t, 0)
        if a != b:
            flag = "★ 不一致"
            problems.append((t, a, b))
        else:
            flag = "ok"
        if a or b:
            print(f"{t:<34}{a:>8}{b:>8}   {flag}")
    print()
    if problems:
        print("=== 需要关注 ===")
        for t, a, b in problems:
            print(f"  {t}: 原始 {a} → 当前 {b}")
    else:
        print("全部一致")
