-- Angewendet am 27.11.2026 auf Projekt „Schulwegplan“ (qlvxmqdnuybueupdbzcy)
-- Felder für die Website schulwegplan.de (Phase 3 Relaunch)
create or replace function public.slugify_de(t text) returns text
language sql immutable set search_path = '' as $$
  select trim(both '-' from regexp_replace(
    replace(replace(replace(replace(replace(replace(lower(t), chr(173), ''),
      'ä','ae'),'ö','oe'),'ü','ue'),'ß','ss'),'&',' und '),
    '[^a-z0-9]+','-','g'))
$$;

alter table public.unterricht_aktionen
  add column if not exists zugang text not null default 'offen'
    check (zugang in ('offen','basic','pro')),
  add column if not exists veroeffentlicht boolean not null default true,
  add column if not exists slug text;

update public.unterricht_aktionen set slug = public.slugify_de(name) where slug is null;

alter table public.unterricht_aktionen
  alter column slug set not null,
  add constraint unterricht_aktionen_slug_key unique (slug);

create or replace function public.unterricht_aktionen_slug_setzen() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.slug is null or new.slug = '' then
    new.slug := public.slugify_de(new.name);
  end if;
  return new;
end $$;

drop trigger if exists unterricht_aktionen_slug on public.unterricht_aktionen;
create trigger unterricht_aktionen_slug before insert or update of name, slug
  on public.unterricht_aktionen for each row execute function public.unterricht_aktionen_slug_setzen();
