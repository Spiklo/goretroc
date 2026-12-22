-- Sécurité et performance sur toute la base partagée (GORETROC + Échangeo), appliqué le 22/12/2026

-- Sécurité : aucun droit TRUNCATE / TRIGGER / REFERENCES pour les visiteurs et membres, sur toutes les tables
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t);
  end loop;
end $$;
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;
-- fonction déclencheur d'Échangeo : ne doit pas être appelable depuis l'API
revoke execute on function public.protect_premium_fields() from public, anon, authenticated;

-- Performance : index sur les clés étrangères, auth.uid() évalué une seule fois, index en double retiré
-- (voir la migration appliquée « performance_index_et_politiques » pour le détail du script)
drop index if exists public.messages_conv_idx;
