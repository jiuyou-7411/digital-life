#!/bin/bash
set -e
# 用法：DB_NAME=new_api DB_USER=newapi PGPASSWORD=*** bash db-owner.sh
DB="${DB_NAME:-new_api}"
DB_USER="${DB_USER:-newapi}"

su - postgres -c "psql -q -d $DB" <<SQL
DO \$\$
DECLARE r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tableowner='postgres' LOOP
    EXECUTE format('ALTER TABLE public.%I OWNER TO $DB_USER', r.tablename);
  END LOOP;
  FOR r IN SELECT sequencename FROM pg_sequences WHERE schemaname='public' LOOP
    EXECUTE format('ALTER SEQUENCE public.%I OWNER TO $DB_USER', r.sequencename);
  END LOOP;
  FOR r IN SELECT viewname FROM pg_views WHERE schemaname='public' AND viewowner='postgres' LOOP
    EXECUTE format('ALTER VIEW public.%I OWNER TO $DB_USER', r.viewname);
  END LOOP;
END \$\$;
SQL

echo "--- users 属主:"
su - postgres -c "psql -tAc \"select tableowner from pg_tables where tablename='users' and schemaname='public'\" -d $DB"
echo "--- 剩余 postgres 属主表数:"
su - postgres -c "psql -tAc \"select count(*) from pg_tables where schemaname='public' and tableowner='postgres'\" -d $DB"
echo "--- newapi 读测试:"
PGPASSWORD="${PGPASSWORD:?set PGPASSWORD}" psql -h 127.0.0.1 -U "$DB_USER" -d "$DB" -tAc 'select count(*) from users;'
