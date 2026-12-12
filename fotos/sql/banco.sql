-- Me Achei (PineWeb) – banco no Supabase
-- Rodar UMA vez em: Supabase > SQL Editor > New query > colar tudo > Run.
-- Pode rodar de novo sem estragar nada (é idempotente).

create extension if not exists vector with schema extensions;

-- ---------- Tabelas ----------
create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 2 and 120),
  data date,
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  drive_folder_id text not null check (drive_folder_id ~ '^[A-Za-z0-9_-]{10,100}$'),
  criado_por uuid not null default auth.uid() references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  -- LGPD: rostos são dado biométrico. Tudo do evento é apagado nesta data.
  apagar_em date not null default (current_date + 90),
  pronto boolean not null default false,
  total_fotos int not null default 0,
  capa_drive_file_id text check (capa_drive_file_id ~ '^[A-Za-z0-9_-]{10,100}$')
);
alter table public.eventos add column if not exists listado boolean not null default true;
alter table public.eventos add column if not exists capa_drive_file_id text
  check (capa_drive_file_id ~ '^[A-Za-z0-9_-]{10,100}$');

create table if not exists public.fotos (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos(id) on delete cascade,
  drive_file_id text not null check (drive_file_id ~ '^[A-Za-z0-9_-]{10,100}$'),
  nome_arquivo text,
  largura int,
  altura int,
  unique (evento_id, drive_file_id)
);

create table if not exists public.rostos (
  id bigserial primary key,
  foto_id uuid not null references public.fotos(id) on delete cascade,
  evento_id uuid not null references public.eventos(id) on delete cascade,
  embedding vector(1024) not null
);

create index if not exists rostos_evento_idx on public.rostos (evento_id);
create index if not exists fotos_evento_idx on public.fotos (evento_id);

-- ---------- Segurança (RLS) ----------
-- Visitante (anon) NÃO lê nenhuma tabela. Só usa as 2 funções públicas lá embaixo.
-- Fotógrafo logado só vê e mexe nos próprios eventos.
alter table public.eventos enable row level security;
alter table public.fotos   enable row level security;
alter table public.rostos  enable row level security;

revoke all on public.eventos, public.fotos, public.rostos from anon;
grant select, insert, update, delete on public.eventos, public.fotos, public.rostos to authenticated;
grant usage, select on sequence public.rostos_id_seq to authenticated;

drop policy if exists eventos_dono on public.eventos;
create policy eventos_dono on public.eventos for all to authenticated
  using (criado_por = auth.uid()) with check (criado_por = auth.uid());

drop policy if exists fotos_dono on public.fotos;
create policy fotos_dono on public.fotos for all to authenticated
  using (exists (select 1 from public.eventos e where e.id = evento_id and e.criado_por = auth.uid()))
  with check (exists (select 1 from public.eventos e where e.id = evento_id and e.criado_por = auth.uid()));

drop policy if exists rostos_dono on public.rostos;
create policy rostos_dono on public.rostos for all to authenticated
  using (exists (select 1 from public.eventos e where e.id = evento_id and e.criado_por = auth.uid()))
  with check (exists (select 1 from public.fotos f join public.eventos e on e.id = f.evento_id
                      where f.id = foto_id and f.evento_id = rostos.evento_id and e.criado_por = auth.uid()));

-- ---------- Funções públicas ----------
-- Dados da capa do evento (só o necessário, só eventos prontos e dentro do prazo).
-- (a foto de capa é escolhida pelo fotógrafo; se não escolher, usa a primeira da pasta)
drop function if exists public.evento_publico(text);
create or replace function public.evento_publico(p_slug text)
returns table (id uuid, nome text, data date, total_fotos int, apagar_em date, capa text)
language sql stable security definer set search_path = public, extensions as $$
  select e.id, e.nome, e.data, e.total_fotos, e.apagar_em,
    coalesce(e.capa_drive_file_id,
      (select f.drive_file_id from public.fotos f where f.evento_id = e.id order by f.nome_arquivo limit 1))
  from public.eventos e
  where e.slug = p_slug and e.pronto and e.apagar_em >= current_date
  limit 1;
$$;

-- Lista de eventos da página inicial (busca pelo nome). Só eventos prontos, listados e no prazo.
create or replace function public.eventos_publicos(p_busca text default '')
returns table (slug text, nome text, data date, total_fotos int, capa text)
language sql stable security definer set search_path = public, extensions as $$
  select e.slug, e.nome, e.data, e.total_fotos,
    coalesce(e.capa_drive_file_id,
      (select f.drive_file_id from public.fotos f where f.evento_id = e.id order by f.nome_arquivo limit 1))
  from public.eventos e
  where e.pronto and e.listado and e.apagar_em >= current_date
    and (coalesce(p_busca, '') = '' or e.nome ilike '%' || left(p_busca, 60) || '%')
  order by e.data desc nulls last, e.criado_em desc
  limit 24;
$$;

-- Busca por selfie. O vetor da selfie só é usado nesta consulta; nada é gravado.
-- Limiar e limite têm teto no servidor para ninguém "listar" o evento inteiro.
create or replace function public.buscar_rostos(selfie vector(1024), ev uuid,
  limiar float default 0.45, limite int default 60)
returns table (foto_id uuid, drive_file_id text, largura int, altura int, distancia float)
language sql stable security definer set search_path = public, extensions as $$
  select f.id, f.drive_file_id, f.largura, f.altura, min(r.embedding <=> selfie)::float as distancia
  from public.rostos r
  join public.fotos f on f.id = r.foto_id
  join public.eventos e on e.id = r.evento_id
  where r.evento_id = ev and e.pronto and e.apagar_em >= current_date
    and (r.embedding <=> selfie) < least(greatest(limiar, 0.2), 0.52)
  group by f.id, f.drive_file_id, f.largura, f.altura
  order by distancia
  limit least(greatest(limite, 1), 120);
$$;

-- Só para o fotógrafo logado (respeita o RLS): acha os rostos de uma pessoa que
-- pediu remoção, para o painel apagar. Não é liberada para o público.
create or replace function public.rostos_parecidos(selfie vector(1024), ev uuid, limiar float default 0.45)
returns table (rosto_id bigint, foto_id uuid, drive_file_id text, distancia float)
language sql stable security invoker set search_path = public, extensions as $$
  select r.id, f.id, f.drive_file_id, (r.embedding <=> selfie)::float
  from public.rostos r join public.fotos f on f.id = r.foto_id
  where r.evento_id = ev and (r.embedding <=> selfie) < least(limiar, 0.6)
  order by 4 limit 500;
$$;

revoke execute on function public.rostos_parecidos(vector, uuid, float) from public;
grant execute on function public.rostos_parecidos(vector, uuid, float) to authenticated;
revoke execute on function public.evento_publico(text) from public;
revoke execute on function public.eventos_publicos(text) from public;
grant execute on function public.eventos_publicos(text) to anon, authenticated;
revoke execute on function public.buscar_rostos(vector, uuid, float, int) from public;
grant execute on function public.evento_publico(text) to anon, authenticated;
grant execute on function public.buscar_rostos(vector, uuid, float, int) to anon, authenticated;

-- ---------- Prazo de 90 dias (LGPD) ----------
-- Apaga sozinho, todo dia às 3h (horário de Brasília = 6h UTC), os eventos vencidos
-- (fotos e rostos vão junto). As fotos no Google Drive NÃO são tocadas.
create extension if not exists pg_cron with schema pg_catalog;
-- (agendar de novo com o mesmo nome só atualiza a tarefa)
select cron.schedule('meachei-apagar-vencidos', '0 6 * * *',
  $$delete from public.eventos where apagar_em < current_date$$);
