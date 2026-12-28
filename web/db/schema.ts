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
  `
  -- Photos and 3D files customers send. A file belongs to nobody until an order takes it.
  create table mark.files (
    id uuid primary key default gen_random_uuid(),
    order_id uuid references mark.orders (id) on delete cascade,
    name text not null,
    type text not null check (type in ('jpg', 'png', 'webp', 'stl', 'obj')),
    size integer not null check (size > 0),
    data bytea not null,
    created_at timestamptz not null default now()
  );
  create index files_order on mark.files (order_id);
  create index files_loose on mark.files (created_at) where order_id is null;

  alter table mark.orders
    add column token uuid not null unique default gen_random_uuid(),
    add column pin text not null default '',
    add column delivery integer not null default 0 check (delivery >= 0),
    add column discount integer not null default 0 check (discount >= 0),
    add column coupon text not null default '',
    add column wrap integer not null default 0 check (wrap >= 0),
    add column gifted boolean not null default false,
    add column gift_note text not null default '',
    add column courier text not null default '',
    add column tracking text not null default '',
    add column tracking_url text not null default '',
    add column pay_id text not null default '',
    add column pay_url text not null default '',
    add column pay_tries integer not null default 0,
    add column pay_at timestamptz,
    add column finished_at timestamptz;
  alter table mark.orders drop constraint orders_status_check;
  alter table mark.orders add constraint orders_status_check check (status in ('new', 'doing', 'sent', 'done', 'cancelled'));
  alter table mark.orders drop constraint orders_payment_check;
  alter table mark.orders add constraint orders_payment_check check (payment in ('none', 'waiting', 'paid', 'test_waiting', 'test_paid', 'test_failed'));
  -- A pretend payment only on a test order, a real one never on a test order.
  alter table mark.orders drop constraint pretend_payments_are_tests;
  alter table mark.orders add constraint pretend_payments_are_tests check (payment = 'none' or test = (payment like 'test%'));
  create unique index orders_pay on mark.orders (pay_id) where pay_id <> '';
  update mark.orders set finished_at = updated_at where status in ('done', 'cancelled');

  -- Emails to customers: one of each kind per order.
  create table mark.mails (
    order_id uuid not null references mark.orders (id) on delete cascade,
    kind text not null check (kind in ('placed', 'paid', 'sent', 'cancelled')),
    state text not null default 'waiting' check (state in ('waiting', 'sent', 'test')),
    tries integer not null default 0,
    at timestamptz,
    created_at timestamptz not null default now(),
    primary key (order_id, kind)
  );
  create index mails_waiting on mark.mails (created_at) where state = 'waiting';

  create table mark.reviews (
    id uuid primary key default gen_random_uuid(),
    order_id uuid references mark.orders (id) on delete set null,
    product text not null,
    test boolean not null,
    stars integer not null check (stars between 1 and 5),
    name text not null,
    body text not null default '',
    state text not null default 'waiting' check (state in ('waiting', 'shown', 'hidden')),
    created_at timestamptz not null default now(),
    unique (order_id, product)
  );
  create index reviews_product on mark.reviews (product, created_at desc) where state = 'shown';

  -- Visitor numbers: a count per day and thing, and nothing about any one person.
  create table mark.visits (
    day date not null,
    kind text not null,
    name text not null,
    n integer not null,
    primary key (day, kind, name)
  );

  alter table mark.files enable row level security;
  alter table mark.mails enable row level security;
  alter table mark.reviews enable row level security;
  alter table mark.visits enable row level security;
  `,
];

export const START = `
  create schema if not exists mark;
  create table if not exists mark.steps (n integer primary key, at timestamptz not null default now());
  alter table mark.steps enable row level security;
`;
