-- Postgres. Les projets sont stockés en JSONB : la forme évolue vite en phase produit,
-- les colonnes indexées sont celles sur lesquelles on filtre réellement.
create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  email         text unique not null,
  password_hash text not null,
  name          text not null,
  prefs         jsonb not null default '{}',
  created_at    timestamptz not null default now()
);

create table if not exists projects (
  id         text primary key,
  user_id    uuid not null references users(id) on delete cascade,
  studio     text not null check (studio in ('event','brand','beauty')),
  title      text not null,
  link       text unique,
  data       jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_user_idx on projects (user_id, updated_at desc);
create index if not exists projects_link_idx on projects (link);

-- Journal des appels modèle : latence, jetons, coût. Sert au suivi et aux limites.
create table if not exists ai_calls (
  id            bigserial primary key,
  user_id       uuid references users(id) on delete set null,
  module        text not null,
  ms            integer not null,
  input_tokens  integer not null,
  output_tokens integer not null,
  cost_usd      numeric(10,6) not null,
  repaired      boolean not null default false,
  created_at    timestamptz not null default now()
);
