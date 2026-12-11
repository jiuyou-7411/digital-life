#!/usr/bin/env python3
"""从原始 db.sql.gz 恢复 channels / abilities 两张表"""
import gzip
import os
import subprocess
import sys

SRC = os.environ.get("DUMP_SRC", "/opt/digital-life/pkg/db.sql.gz")
OUT = "/tmp/restore-channels.sql"
DB = os.environ.get("DB_NAME", "new-api")
TABLES = ("channels", "abilities")


def extract(path, tables):
    out = {}
    cur = None
    buf = []
    with gzip.open(path, "rt", encoding="utf-8", errors="replace") as f:
        for line in f:
            if line.startswith("COPY public."):
                t = line.split()[1].replace("public.", "")
                if t in tables:
                    cur = t
                    buf = [line]
                else:
                    cur = None
                continue
            if cur is not None:
                buf.append(line)
                if line.rstrip("\n") == "\\.":
                    out[cur] = "".join(buf)
                    cur = None
    return out


def main():
    apply = "--apply" in sys.argv
    data = extract(SRC, TABLES)

    for t in TABLES:
        if t not in data:
            raise SystemExit(f"源文件里没有 {t} 的 COPY 段")

    sql = ["BEGIN;", "TRUNCATE public.abilities;", "TRUNCATE public.channels;"]
    sql.append(data["channels"])
    sql.append(data["abilities"])
    sql.append("SELECT setval('public.channels_id_seq', "
               "GREATEST(COALESCE((SELECT max(id) FROM public.channels), 1), 1));")
    sql.append("COMMIT;")
    text = "\n".join(sql)

    with open(OUT, "w", encoding="utf-8") as f:
        f.write(text)

    rows_ch = data["channels"].count("\n") - 2
    rows_ab = data["abilities"].count("\n") - 2
    print(f"生成 {OUT}  ({len(text)} 字节)")
    print(f"  channels  约 {rows_ch} 行")
    print(f"  abilities 约 {rows_ab} 行")

    if not apply:
        print("\ndry-run，未执行。加 --apply 写入数据库。")
        return

    r = subprocess.run(
        ["su", "-", "postgres", "-c", f"psql -d {DB} -v ON_ERROR_STOP=1 -f {OUT}"],
        capture_output=True, text=True)
    print(r.stdout[-2000:])
    if r.returncode != 0:
        print("STDERR:", r.stderr[-2000:])
        raise SystemExit(1)
    print("导入完成")


if __name__ == "__main__":
    main()
