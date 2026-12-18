-- Boussole · à exécuter une fois dans Supabase > SQL Editor
create extension if not exists pgcrypto;

create type role_t as enum ('coach', 'responsable');
create type dossier_status as enum ('a_orienter','visio_planifiee','visio_faite','actif','en_pause','termine','non_poursuivi');
create type parcours_t as enum ('employabilite', 'entrepreneuriat', 'mixte');
create type rdv_status as enum ('planifie', 'effectue', 'reporte', 'absent', 'annule');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role role_t not null default 'coach',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table dossiers (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  first_name text not null,
  last_name text not null,
  phone text not null,
  email text not null,
  situation text,
  project_text text,
  orientation_pressentie text,
  availability text,
  consent_at timestamptz,
  status dossier_status not null default 'a_orienter',
  parcours parcours_t,
  coach_id uuid references profiles(id),
  duration_months int,
  sessions_planned int,
  cost_estimate text,
  objective text,
  start_date date,
  closed_reason text,
  last_session_at timestamptz,
  stale_notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on dossiers (coach_id);
create index on dossiers (status);

create table dossier_assignments (
  id bigint generated always as identity primary key,
  dossier_id uuid not null references dossiers(id) on delete cascade,
  coach_id uuid references profiles(id),
  assigned_by text,
  at timestamptz not null default now()
);

create table templates (kind text primary key, name text not null, active boolean not null default true);
create table template_versions (
  id uuid primary key default gen_random_uuid(),
  kind text not null references templates(kind),
  version int not null,
  definition jsonb not null,
  published_by text,
  published_at timestamptz not null default now(),
  unique (kind, version)
);

create table seances (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers(id) on delete cascade,
  coach_id uuid references profiles(id),
  kind text not null,
  template_version_id uuid references template_versions(id),
  held_at timestamptz not null default now(),
  answers jsonb not null default '[]',
  key_points text,
  actions jsonb not null default '[]',
  appointment_id uuid,
  created_at timestamptz not null default now()
);
create index on seances (dossier_id, held_at desc);

create table dossier_docs (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers(id) on delete cascade,
  kind text not null check (kind in ('note','lien','fichier')),
  title text not null,
  body text,
  storage_path text,
  added_by text,
  created_at timestamptz not null default now()
);

create table coach_notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  title text not null default 'Sans titre',
  body text not null default '',
  updated_at timestamptz not null default now()
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  dossier_id uuid references dossiers(id) on delete cascade,
  coach_id uuid not null references profiles(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  link text,
  status rdv_status not null default 'planifie',
  note text,
  google_event_id text,
  reminded_at timestamptz,
  created_by text,
  created_at timestamptz not null default now()
);
create index on appointments (coach_id, starts_at);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (user_id, created_at desc);

create table feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  user_name text,
  kind text,
  message text not null,
  page text,
  user_agent text,
  status text not null default 'nouveau',
  created_at timestamptz not null default now()
);

create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor text not null,
  action text not null,
  target text,
  detail jsonb
);

create table settings (key text primary key, value text not null);

create table google_connection (
  id int primary key default 1 check (id = 1),
  refresh_token text not null,
  account_email text,
  calendar_id text not null default 'primary',
  last_sync_at timestamptz,
  last_error text,
  connected_at timestamptz not null default now()
);

-- Qui est connecté, et avec quel rôle
create or replace function is_active_user() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and active)
$$;
create or replace function is_responsable() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and active and role = 'responsable')
$$;

-- Prospects non attribués : vue limitée (pas de coordonnées) visible de tous les coachs
create view pool as
  select id, ref, first_name, situation, orientation_pressentie, created_at
  from dossiers where coach_id is null and status = 'a_orienter' and is_active_user();

-- Règles d'accès : un coach ne lit que ses dossiers ; le responsable lit tout
alter table profiles enable row level security;
alter table dossiers enable row level security;
alter table dossier_assignments enable row level security;
alter table templates enable row level security;
alter table template_versions enable row level security;
alter table seances enable row level security;
alter table dossier_docs enable row level security;
alter table coach_notes enable row level security;
alter table appointments enable row level security;
alter table notifications enable row level security;
alter table feedback enable row level security;
alter table audit_log enable row level security;
alter table settings enable row level security;
alter table google_connection enable row level security;

create policy r_profiles on profiles for select to authenticated using (is_active_user());
create policy r_dossiers on dossiers for select to authenticated using (is_responsable() or coach_id = auth.uid());
create policy r_assign on dossier_assignments for select to authenticated using (exists (select 1 from dossiers d where d.id = dossier_id));
create policy r_templates on templates for select to authenticated using (is_active_user());
create policy r_tversions on template_versions for select to authenticated using (is_active_user());
create policy r_seances on seances for select to authenticated using (exists (select 1 from dossiers d where d.id = dossier_id));
create policy r_docs on dossier_docs for select to authenticated using (exists (select 1 from dossiers d where d.id = dossier_id));
create policy r_notes on coach_notes for select to authenticated using (owner_id = auth.uid());
create policy r_rdv on appointments for select to authenticated using (is_responsable() or coach_id = auth.uid());
create policy r_notifs on notifications for select to authenticated using (user_id = auth.uid());
create policy r_feedback on feedback for select to authenticated using (is_responsable());
create policy r_audit on audit_log for select to authenticated using (is_responsable());
create policy r_settings on settings for select to authenticated using (is_active_user());

-- Droits : lecture pour les utilisateurs connectés, tout pour le serveur (clé service_role)
grant usage on schema public to authenticated, service_role;
grant select on profiles, dossiers, dossier_assignments, templates, template_versions, seances, dossier_docs,
  coach_notes, appointments, notifications, feedback, audit_log, settings, pool to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to authenticated, service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- Notifications en temps réel
do $$ begin
  alter publication supabase_realtime add table notifications;
exception when others then null;
end $$;

-- Espace de stockage privé des documents de dossiers
insert into storage.buckets (id, name, public) values ('dossiers', 'dossiers', false) on conflict do nothing;
