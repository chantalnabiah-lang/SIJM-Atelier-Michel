select
 (select count(*) from pg_tables where schemaname='ateliers_michel') as tables_michel,
 (select count(*) from pg_tables where schemaname='ateliers_michel' and rowsecurity) as tables_rls,
 (select count(*) from ateliers_michel.parametres) as parametres,
 (select count(*) from ateliers_michel.produits) as produits,
 (select count(*) from ateliers_michel.fournisseurs) as fournisseurs,
 exists(select from storage.buckets where id='ateliers-michel-releves' and public=false) as stockage_prive;
