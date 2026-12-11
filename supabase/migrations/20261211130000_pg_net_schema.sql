-- pg_net în schema `extensions`, nu în `public` (avertisment Security Advisor după #103).
-- Extensia nu se poate muta cu ALTER EXTENSION … SET SCHEMA, așa că se recreează.
-- Funcțiile ei rămân în schema `net` (net.http_post), deci handle_new_session() nu se schimbă.
drop extension if exists pg_net;
create extension pg_net with schema extensions;
