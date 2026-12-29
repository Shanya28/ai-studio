-- Postgres. Les projets sont stockés en JSONB : la forme évolue vite en phase produit,
-- les colonnes indexées sont celles sur lesquelles on filtre réellement.
create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  email         text unique not null,
  password_hash text not null,
  name          text not null,
  prefs         jsonb not null default '{}',
  email_verified boolean not null default false,
  created_at    timestamptz not null default now()
);
alter table users add column if not exists email_verified boolean not null default false;
-- Toute session ouverte avant cette date est refusée (voir auth(), http/middleware.ts).
alter table users add column if not exists password_changed_at timestamptz;
-- Historique : le premier projet Événement offert, du temps des cinq studios. Plus lu.
alter table users add column if not exists free_event_project_id text;
-- Parrainage (billing/referral.ts) : code unique à partager, marraine (le compte reste si elle
-- supprime le sien), mois offert accordé une seule fois.
alter table users add column if not exists referral_code text unique;
alter table users add column if not exists referred_by uuid references users(id) on delete set null;
alter table users add column if not exists referral_reward_at timestamptz;

create table if not exists email_verifications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references users(id) on delete cascade,
  email         text not null,
  code          text not null,
  token_hash    text not null,
  expires_at    timestamptz not null,
  created_at    timestamptz not null default now()
);
-- Codes faux saisis : au-delà du maximum le code est détruit (voir store/index.ts).
alter table email_verifications add column if not exists attempts integer not null default 0;
create index if not exists email_verifications_email_idx on email_verifications (email);
create index if not exists email_verifications_token_idx on email_verifications (token_hash);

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

-- Facturation (phase 1 : fondations, fournisseur sandbox tant qu'aucun prestataire réel
-- n'est branché, voir backend/src/billing/). Contrairement à ai_calls, ces tables sont
-- la source de vérité de l'accès aux fonctionnalités payantes : jamais d'écriture best-effort.
create table if not exists subscriptions (
  user_id         uuid primary key references users(id) on delete cascade,
  plan_code       text not null default 'free' check (plan_code in ('free','creator')),
  status          text not null default 'active' check (status in ('active','expired','cancelled')),
  started_at      timestamptz,
  expires_at      timestamptz,
  period          text check (period in ('monthly','yearly')),
  last_payment_id text
);

create table if not exists payments (
  id            text primary key,
  user_id       uuid not null references users(id) on delete cascade,
  kind          text not null check (kind in ('subscription','project','credit_pack')), -- credit_pack : historique seulement
  plan_code     text check (plan_code in ('free','creator')),
  period        text check (period in ('monthly','yearly')),
  project_id    text references projects(id) on delete set null,
  amount_fcfa   integer not null,
  provider      text not null,
  provider_ref  text,
  status        text not null default 'pending'
                 check (status in ('pending','processing','successful','failed','cancelled','refunded')),
  method        text check (method in ('mtn_momo','moov_money','card')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists payments_user_idx on payments (user_id, created_at desc);
create unique index if not exists payments_provider_ref_idx on payments (provider, provider_ref) where provider_ref is not null;

-- Idempotence des webhooks : une même livraison rejouée ne doit jamais doubler un octroi.
create table if not exists webhook_events (
  provider     text not null,
  event_id     text not null,
  payment_id   text references payments(id) on delete set null,
  processed_at timestamptz not null default now(),
  primary key (provider, event_id)
);

-- Jetons de réinitialisation de mot de passe : jamais le jeton en clair (voir
-- domain/passwordReset.ts), à usage unique, courte durée de vie.
create table if not exists password_resets (
  token_hash text primary key,
  user_id    uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Migration vers le paiement par projet (septembre 2026) : une base créée avec l'ancien schéma
-- porte encore pack_id, la contrainte de kind « credit_pack » et le grand livre de crédits.
-- Idempotent, comme le reste du fichier : rejouable sans risque.
alter table payments add column if not exists project_id text references projects(id) on delete set null;
alter table payments drop constraint if exists payments_kind_check;
alter table payments add constraint payments_kind_check check (kind in ('subscription','project','credit_pack'));
alter table payments drop column if exists pack_id;
drop table if exists credit_ledger;

-- Wura ne crée plus que des marques (store/live.ts), mais la base peut encore contenir des projets
-- des anciens studios : ne pas resserrer cette contrainte avant scripts/purge-old-studios.ts, le
-- serveur ne démarrerait plus.
alter table projects drop constraint if exists projects_studio_check;
alter table projects add constraint projects_studio_check check (studio in ('event','brand','beauty','tech','money'));

-- Retours de la période de test (formulaire « Mon avis », http/feedback.routes.ts), lus par
-- l'admin. Supprimés avec le compte, comme le reste de ce qui lui appartient.
create table if not exists feedback (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  kind        text not null check (kind in ('bloque','bizarre','idee','aime')),
  message     text not null,
  step        int,
  view        text not null,
  project_id  text,
  studio      text,
  device      text not null default '',
  screenshot  text,
  status      text not null default 'nouveau' check (status in ('nouveau','traite')),
  created_at  timestamptz not null default now()
);
create index if not exists feedback_created_idx on feedback (created_at desc);
-- Code de mission de test (frontend/src/lib/missions.ts), ajouté après la création de la table.
alter table feedback add column if not exists mission text;

-- Coût réel par projet et par studio, et santé du service (espace de gestion). Les appels
-- d'avant cet ajout restent sans projet.
alter table ai_calls add column if not exists project_id text;
alter table ai_calls add column if not exists studio text;
alter table ai_calls add column if not exists failed boolean not null default false;
create index if not exists ai_calls_created_idx on ai_calls (created_at);

-- Réglages changés depuis l'espace de gestion (backend/src/settings.ts) : priment sur Render.
create table if not exists settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
