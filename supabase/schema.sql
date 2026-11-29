-- SubRadar multi-tenant schema. Every tenant row carries org_id; RLS limits access to members of that org.
create type member_role as enum ('Admin', 'Department Owner', 'Viewer');
create type sub_status as enum ('Active', 'Review Needed', 'Cancel Pending', 'Cancelled');
create type billing_cycle as enum ('Monthly', 'Annual');
create type plan_tier as enum ('free', 'starter', 'growth');

create table orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  headcount int check (headcount between 1 and 10000),
  plan plan_tier not null default 'free',
  trial_ends_at date,
  stripe_customer_id text unique,
  stripe_subscription_id text,
  alert_email text,
  slack_webhook text,
  data_access jsonb not null default '{}'::jsonb, -- Growth playbook: which usage sources were granted
  usage jsonb,                                    -- last usage-export summary incl. shadow-IT apps
  inbound_token text not null unique default replace(gen_random_uuid()::text, '-', ''), -- receipts+<token>@ forwarding address
  created_at timestamptz not null default now()
);

create table memberships (
  org_id uuid not null references orgs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role member_role not null default 'Viewer',
  department text,
  primary key (org_id, user_id)
);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  vendor text not null,
  category text not null,
  domain text,
  owner_name text,
  owner_email text,
  department text not null default 'Unassigned',
  cycle billing_cycle not null,
  monthly_cost numeric(12,2) not null check (monthly_cost >= 0),
  seats_paid int not null default 0 check (seats_paid >= 0),
  seats_active int not null default 0 check (seats_active >= 0),
  next_renewal date not null,
  trial_ends_at date,
  status sub_status not null default 'Active',
  members text[] not null default '{}',
  inactive_members jsonb not null default '[]'::jsonb,
  checkin jsonb,
  created_at timestamptz not null default now()
);
create index on subscriptions (org_id, next_renewal);
create index on subscriptions using gin (members);

create table checkins (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  subscription_id uuid not null references subscriptions(id) on delete cascade,
  token_hash text not null unique, -- store a hash, never the raw magic-link token
  owner_email text not null,
  expires_at timestamptz not null,
  decision text check (decision in ('keep', 'cut')),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table savings_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  subscription_id uuid references subscriptions(id) on delete set null,
  vendor text not null,
  annual numeric(12,2) not null,
  kind text not null check (kind in ('cancelled', 'downgraded', 'seats-reclaimed')),
  created_at timestamptz not null default now()
);

create table alert_log (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  subscription_id uuid not null references subscriptions(id) on delete cascade,
  kind text not null check (kind in ('renewal', 'trial')),
  checkpoint int not null check (checkpoint in (60, 30, 7, 3)),
  channel text not null check (channel in ('email', 'slack')),
  sent_at timestamptz not null default now(),
  unique (subscription_id, kind, checkpoint, channel) -- one send per checkpoint, makes the cron idempotent
);

-- Helpers used by policies (security definer so they can read memberships under RLS).
create function is_member(o uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from memberships where org_id = o and user_id = auth.uid()) $$;
create function has_role(o uuid, roles member_role[]) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from memberships where org_id = o and user_id = auth.uid() and role = any(roles)) $$;
create function my_department(o uuid) returns text language sql stable security definer set search_path = public as
$$ select department from memberships where org_id = o and user_id = auth.uid() $$;

-- Signup path: creates the org and makes the caller its Admin in one step (orgs has no direct insert policy).
create function create_org(p_name text, p_headcount int) returns uuid language plpgsql security definer set search_path = public as $$
declare o uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into orgs (name, headcount) values (p_name, p_headcount) returning id into o;
  insert into memberships (org_id, user_id, role) values (o, auth.uid(), 'Admin');
  return o;
end $$;

alter table orgs enable row level security;
alter table memberships enable row level security;
alter table subscriptions enable row level security;
alter table checkins enable row level security;
alter table savings_events enable row level security;
alter table alert_log enable row level security;

create policy org_read on orgs for select using (is_member(id));
create policy org_admin on orgs for update using (has_role(id, array['Admin']::member_role[]));

create policy members_read on memberships for select using (is_member(org_id));
create policy members_admin on memberships for all using (has_role(org_id, array['Admin']::member_role[]));

create policy subs_read on subscriptions for select using (is_member(org_id));
create policy subs_admin on subscriptions for all using (has_role(org_id, array['Admin']::member_role[]));
-- Department owners may edit only their department's tools.
create policy subs_owner on subscriptions for update
  using (has_role(org_id, array['Department Owner']::member_role[]) and department = my_department(org_id))
  with check (department = my_department(org_id));

create policy checkins_read on checkins for select using (is_member(org_id));
create policy checkins_admin on checkins for all using (has_role(org_id, array['Admin']::member_role[]));
create policy savings_read on savings_events for select using (is_member(org_id));
create policy savings_write on savings_events for insert with check (has_role(org_id, array['Admin', 'Department Owner']::member_role[]));
create policy alerts_read on alert_log for select using (is_member(org_id));
-- alert_log inserts and magic-link check-in answers run server-side with the service role (bypasses RLS).
