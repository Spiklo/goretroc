-- Contrôles en lecture seule : ils lisent la structure, jamais les données des membres.

-- 1. Tables sans RLS (résultat attendu : aucune ligne)
select relname as table_sans_rls
from pg_class
where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity;

-- 2. Règles d'accès de chaque table. Une condition « true » ouvre toutes les lignes.
select tablename, policyname, cmd, roles::text as pour_qui, qual as lignes_visibles, with_check as ecriture_permise
from pg_policies
where schemaname = 'public'
order by tablename, cmd;

-- 3. Colonnes au nom sensible lisibles ou modifiables par les membres
select c.relname as nom_table, a.attname as colonne,
       has_column_privilege('anon', c.oid, a.attnum, 'select') as lisible_sans_compte,
       has_column_privilege('authenticated', c.oid, a.attnum, 'select') as lisible_par_membre,
       has_column_privilege('authenticated', c.oid, a.attnum, 'update') as modifiable_par_membre
from pg_class c
join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
  and a.attname ~* '(email|phone|tel|full_name|address|lat$|lng$|stripe|premium|subscription|token|admin|role|status|ip$)'
order by 1, 2;

-- 4. Fonctions SECURITY DEFINER que les membres peuvent appeler : lire leur code une par une
select p.proname as fonction,
       has_function_privilege('anon', p.oid, 'execute') as sans_compte,
       p.prosrc ~ 'auth\.uid\(\)|is_admin' as semble_verifier_l_appelant
from pg_proc p
where p.pronamespace = 'public'::regnamespace and p.prosecdef
  and has_function_privilege('authenticated', p.oid, 'execute')
order by 1;
