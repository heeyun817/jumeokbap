-- Products shown on the site, written daily by the crawler (packages/crawler).
-- Two columns are for hand corrections in the Supabase table editor and are never set by
-- the crawler: hidden (keep off the site) and locked (keep hand-edited values; the crawler
-- neither updates nor deletes a locked row).

create table if not exists public.products (
  id text primary key,
  -- The crawl job that owns the row: a brand id, or "convenience" for store goods.
  collector text not null,
  name text not null,
  variant text,
  category text not null check (category in ('식사', '간식', '음료')),
  stores text[] not null check (cardinality(stores) > 0),
  maker text,
  food_type text,
  serving_label text not null,
  serving_amount numeric check (serving_amount > 0),
  serving_unit text check (serving_unit in ('g', 'mL')),
  kcal numeric check (kcal >= 0),
  protein numeric check (protein >= 0),
  sugar numeric check (sugar >= 0),
  sodium numeric check (sodium >= 0),
  sat_fat numeric check (sat_fat >= 0),
  carbs numeric check (carbs >= 0),
  fat numeric check (fat >= 0),
  trans_fat numeric check (trans_fat >= 0),
  cholesterol numeric check (cholesterol >= 0),
  caffeine numeric check (caffeine >= 0),
  price integer check (price > 0),
  image text,
  source_type text not null,
  source_ref text not null,
  checked_at date not null,
  first_seen timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  hidden boolean not null default false,
  locked boolean not null default false,
  note text
);

create index if not exists products_collector_idx on public.products (collector);

alter table public.products enable row level security;

-- The site reads with the publishable key: visible products only, no writes.
drop policy if exists "Anyone can read visible products" on public.products;
create policy "Anyone can read visible products" on public.products
  for select to anon, authenticated
  using (not hidden);

-- One row per crawl: what changed, for review in the table editor (replaces the daily PR).
create table if not exists public.crawl_runs (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  report text,
  results jsonb
);

-- No policies: only the crawler (database connection) and the dashboard can read runs.
alter table public.crawl_runs enable row level security;
