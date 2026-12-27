// The database, as a list of steps. scripts/db-setup.mjs (and the test database)
// runs the ones that have not run yet, in order. Never edit a step that has been
// used on a live database: add a new one.
//
// Everything is in its own schema, with row level security on and no policies, so
// hosts that publish tables over a web API (Supabase) show none of it.
export const STEPS: readonly string[] = [
  `
  create table mark.catalog (
    id integer generated always as identity primary key,
    data jsonb not null,
    created_at timestamptz not null default now()
  );

  create table mark.media (
    name text primary key check (name ~ '^[0-9a-f]{32}\\.(webp|jpg|png|json)$'),
    data bytea not null,
    created_at timestamptz not null default now()
  );

  create table mark.orders (
    id uuid primary key default gen_random_uuid(),
    ref text not null unique,
    attempt uuid not null unique,
    kind text not null check (kind in ('order', 'enquiry')),
    test boolean not null,
    status text not null default 'new' check (status in ('new', 'doing', 'done', 'cancelled')),
    payment text not null default 'none' check (payment in ('none', 'test_waiting', 'test_paid', 'test_failed')),
    name text not null,
    email text not null default '',
    phone text not null default '',
    address text not null default '',
    service text not null default '',
    timeline text not null default '',
    message text not null default '',
    lines jsonb not null default '[]',
    total integer not null default 0 check (total >= 0),
    note text not null default '',
    alert text not null default 'waiting' check (alert in ('waiting', 'sent', 'test')),
    alert_tries integer not null default 0,
    alert_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint pretend_payments_are_tests check (test or payment = 'none')
  );
  create index orders_newest on mark.orders (created_at desc, id);
  create index orders_status on mark.orders (status, created_at desc);
  create index orders_alerts on mark.orders (created_at) where alert = 'waiting';

  create table mark.limits (
    key text primary key,
    n integer not null,
    until timestamptz not null
  );
  create index limits_until on mark.limits (until);

  alter table mark.catalog enable row level security;
  alter table mark.media enable row level security;
  alter table mark.orders enable row level security;
  alter table mark.limits enable row level security;
  `,
];

export const START = `
  create schema if not exists mark;
  create table if not exists mark.steps (n integer primary key, at timestamptz not null default now());
  alter table mark.steps enable row level security;
`;
