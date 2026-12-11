#!/bin/bash
set -e
# 用法：DB_NAME=new_api DB_USER=newapi PGPASSWORD=*** bash db-grant.sh
DB="${DB_NAME:-new_api}"
DB_USER="${DB_USER:-newapi}"

echo "--- 当前 users 表属主:"
su - postgres -c "psql -tAc \"select tableowner from pg_tables where tablename='users' and schemaname='public'\" -d $DB"

echo "--- 尝试 REASSIGN:"
su - postgres -c "psql -d $DB -c 'REASSIGN OWNED BY postgres TO $DB_USER'" || true

echo "--- 兜底 GRANT:"
su - postgres -c "psql -q -d $DB -c 'GRANT ALL ON ALL TABLES IN SCHEMA public TO $DB_USER'" || true
su - postgres -c "psql -q -d $DB -c 'GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO $DB_USER'" || true
su - postgres -c "psql -q -d $DB -c 'GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO $DB_USER'" || true
su - postgres -c "psql -q -d $DB -c 'GRANT ALL ON SCHEMA public TO $DB_USER'" || true
su - postgres -c "psql -q -d $DB -c 'ALTER SCHEMA public OWNER TO $DB_USER'" || true

echo "--- 结果:"
su - postgres -c "psql -tAc \"select tableowner from pg_tables where tablename='users' and schemaname='public'\" -d $DB"
PGPASSWORD="${PGPASSWORD:?set PGPASSWORD}" psql -h 127.0.0.1 -U "$DB_USER" -d "$DB" -tAc 'select count(*) from users;'
PGPASSWORD="${PGPASSWORD:?set PGPASSWORD}" psql -h 127.0.0.1 -U "$DB_USER" -d "$DB" -tAc "select id||' '||username||' '||role from users order by id;"
