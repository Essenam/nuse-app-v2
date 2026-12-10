CREATE OR REPLACE FUNCTION public.transaction_overview(_user_id uuid DEFAULT NULL)
RETURNS TABLE(id uuid,user_id uuid,type text,amount numeric,description text,category text,date date,created_at timestamptz,entry_count bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT (array_agg(t.id ORDER BY t.created_at DESC,t.id DESC))[1], t.user_id,t.type,sum(t.amount),''::text,t.category,t.date,max(t.created_at),count(*)
 FROM public.transactions t
 WHERE (_user_id IS NULL OR t.user_id=_user_id) AND COALESCE(t.description,'') !~ '^\[.+?\]'
 GROUP BY t.user_id,t.type,t.category,t.date
 UNION ALL
 SELECT t.id,t.user_id,t.type,t.amount,t.description,t.category,t.date,t.created_at,1::bigint FROM public.transactions t
 WHERE (_user_id IS NULL OR t.user_id=_user_id) AND COALESCE(t.description,'') ~ '^\[.+?\]'
 ORDER BY 7 DESC,8 DESC;
$$;
REVOKE EXECUTE ON FUNCTION public.transaction_overview(uuid) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.transaction_overview(uuid) TO authenticated,service_role;
CREATE INDEX IF NOT EXISTS transactions_user_date_created_id_idx ON public.transactions(user_id,date DESC,created_at DESC,id DESC);