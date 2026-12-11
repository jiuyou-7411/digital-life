#!/usr/bin/env python3
"""补齐丢失的模型价格配置（ModelRatio / CompletionRatio）"""
import gzip
import os
import json
import subprocess
import sys

SRC = os.environ.get("DUMP_SRC", "/opt/digital-life/pkg/db.sql.gz")
DB = os.environ.get("DB_NAME", "new-api")
SQL_OUT = "/tmp/fix-model-price.sql"

MISSING = ("gpt-5.5", "gpt-5.6-sol", "gpt-5.6-terra")


def src_options():
    cur = None
    rows = {}
    with gzip.open(SRC, "rt", encoding="utf-8", errors="replace") as f:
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


def cur_option(key):
    r = subprocess.run(
        ["su", "-", "postgres", "-c",
         f"psql -d {DB} -tAc \"select value from options where key='{key}'\""],
        capture_output=True, text=True)
    return r.stdout.strip()


def main():
    apply = "--apply" in sys.argv
    src = src_options()

    sql = ["BEGIN;"]
    for key in ("ModelRatio", "CompletionRatio"):
        s = json.loads(src[key])
        c = json.loads(cur_option(key) or "{}")
        added = {}
        for m in MISSING:
            if m in s and m not in c:
                c[m] = s[m]
                added[m] = s[m]
        if not added:
            print(f"{key}: 无需修改")
            continue
        payload = json.dumps(c, ensure_ascii=False, separators=(",", ":"))
        print(f"{key}: 补 {len(added)} 项 {added}")
        sql.append(f"UPDATE options SET value = $json${payload}$json$ WHERE key = '{key}';")
    sql.append("COMMIT;")

    if len(sql) <= 2:
        print("没有需要补的配置")
        return

    with open(SQL_OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(sql))

    if not apply:
        print(f"\ndry-run，已生成 {SQL_OUT}，加 --apply 执行")
        return

    r = subprocess.run(
        ["su", "-", "postgres", "-c", f"psql -d {DB} -v ON_ERROR_STOP=1 -f {SQL_OUT}"],
        capture_output=True, text=True)
    print(r.stdout[-1500:])
    if r.returncode != 0:
        print("STDERR:", r.stderr[-1500:])
        raise SystemExit(1)
    print("已写入")


if __name__ == "__main__":
    main()
