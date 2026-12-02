create table if not exists public.bookings (
  id text primary key,
  client_name text not null,
  client_email text not null default '',
  phone text not null default '',
  project_type text not null,
  event_date text not null default '',
  location text not null default '',
  package_type text not null default '',
  quoted_fee numeric(12, 2) not null default 0 check (quoted_fee >= 0),
  status text not null check (status in (
    'New Inquiry',
    'In Discussion',
    'Confirmed',
    'For Rescheduling',
    'On-Going',
    'Success',
    'Completed',
    'Archived'
  )),
  source text not null default '',
  message text not null default '',
  notes text not null default '',
  confirmation_email_status text not null default 'not_sent'
    check (confirmation_email_status in ('not_sent', 'sent', 'failed')),
  confirmation_email_error text not null default '',
  confirmation_email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_updated_at_idx on public.bookings (updated_at desc);
alter table public.bookings enable row level security;
grant select, insert, update, delete on table public.bookings to service_role;

create table if not exists public.portfolio_media (
  id text primary key,
  title text not null,
  description text not null default '',
  section text not null check (section in ('work', 'destination', 'archive')),
  kind text not null check (kind in ('photo', 'video')),
  category text not null default '',
  image_url text not null,
  video_url text,
  alt_text text not null default '',
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists portfolio_media_published_section_idx
  on public.portfolio_media (published, section, created_at desc);
alter table public.portfolio_media enable row level security;
grant select, insert, update, delete on table public.portfolio_media to service_role;

insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can read published portfolio media" on storage.objects;
create policy "Public can read published portfolio media"
  on storage.objects for select
  using (bucket_id = 'portfolio-media');
