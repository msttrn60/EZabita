GRANT INSERT ON public.users TO anon;
GRANT USAGE, SELECT ON SEQUENCE users_id_seq TO anon; -- Eğer id kolonu otomatik artan (serial) ise