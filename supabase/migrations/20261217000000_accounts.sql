-- Immersio: contas e progresso na nuvem.
-- Cada conta (auth.users) tem vários perfis de aluno; cada perfil guarda os mesmos blocos que o app
-- já guarda no aparelho (progress, history, settings, um de cada por idioma). O id do perfil é o do
-- aparelho (texto curto), por isso a chave inclui o dono.

create table public.profiles (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9]{1,20}$'),
  name text not null check (char_length(name) between 1 and 30),
  color text not null,
  lang text not null default 'it' check (lang in ('it', 'en', 'es', 'fr', 'de')),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.profile_data (
  user_id uuid not null,
  profile_id text not null,
  key text not null check (key ~ '^[a-z0-9.]+$'),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, profile_id, key),
  foreign key (user_id, profile_id) references public.profiles (user_id, id) on delete cascade
);

alter table public.profiles enable row level security;
alter table public.profile_data enable row level security;

create policy "own profiles" on public.profiles
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own profile data" on public.profile_data
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
