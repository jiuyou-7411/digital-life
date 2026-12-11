#!/usr/bin/env python3
"""逐个令牌验证 /v1/models 返回的模型"""
import json
import os
import subprocess

DB = os.environ.get("DB_NAME", "new-api")


def psql_file(sql, tag="q"):
    path = f"/tmp/_q_{tag}.sql"
    with open(path, "w", encoding="utf-8") as f:
        f.write(sql + "\n")
    subprocess.run(["chmod", "644", path], check=False)
    r = subprocess.run(
        ["su", "-", "postgres", "-c",
         f'psql -d {DB} -tA -F "|" -f {path}'],
        capture_output=True, text=True)
    return [x for x in r.stdout.splitlines() if x.strip()], r.stderr


def models_for(key):
    r = subprocess.run(
        ["curl", "-s", "-H", f"Authorization: Bearer {key}",
         "http://127.0.0.1:3002/v1/models"],
        capture_output=True, text=True)
    try:
        d = json.loads(r.stdout)
        return [x["id"] for x in d.get("data", [])]
    except Exception:
        return None


if __name__ == "__main__":
    rows, err = psql_file(
        'select id, name, "group", key from tokens order by id;', "tok")
    if not rows:
        print("查询无结果，stderr:", err[-300:])
    total = 0
    for line in rows:
        parts = line.split("|")
        if len(parts) < 4:
            continue
        tid, name, group, key = parts[0], parts[1], parts[2], parts[3]
        ms = models_for(key)
        if ms is None:
            print(f"token {tid} [{group}] name={name}: 请求失败")
            continue
        total += len(ms)
        print(f"token {tid} [{group}] name={name}: {len(ms)} 个模型")
        if ms:
            print(f"    {', '.join(ms)}")
    print(f"\n合计可见模型条目: {total}")
