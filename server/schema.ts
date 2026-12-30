export const SCHEMA = /* sql */ `
-- Tindi: people, what they post, and the history their food passport is worked out from. Safe to run again on every deploy.

create table if not exists people (
  id text primary key, name text not null default '', taste text not null default '', areas text[] not null default '{}', look jsonb, eats jsonb, level int not null default 1 check (level between 1 and 5), skips int[] not null default '{0,0,0}', created_at timestamptz not null default now()
);
-- Email addresses live apart from profiles, so nothing that reads a profile can leak one.
create table if not exists accounts (person text primary key references people on delete cascade, email text not null unique check (email = lower(email)));
create table if not exists sign_in_links (
  token_sha256 text primary key, email text not null, profile jsonb, from_sha256 text, created_at timestamptz not null default now(), expires_at timestamptz not null, used_at timestamptz
);
create index if not exists sign_in_links_email on sign_in_links (email, created_at);
create table if not exists sessions (token_sha256 text primary key, person text not null references people on delete cascade, created_at timestamptz not null default now(), expires_at timestamptz not null);
create table if not exists taps (person text not null references people on delete cascade, minute timestamptz not null, n int not null, primary key (person, minute));

create table if not exists places (
  id text primary key, name text not null check (length(trim(name)) between 2 and 60), area text not null, cats text[] not null default '{}', added_by text references people on delete set null, at timestamptz not null default now()
);
-- The only thing of Google's we may keep is which of their places is which. The other table is the brake on the bill.
create table if not exists google_ids (place text primary key references places on delete cascade, google text not null, at timestamptz not null default now());
create table if not exists google_use (month text primary key, n int not null);
create table if not exists photos (id uuid primary key, author text not null references people on delete cascade, sha256 text not null, bytes bytea not null check (length(bytes) <= 600000), at timestamptz not null default now());
create index if not exists photos_sha on photos (sha256);
create table if not exists asks (
  id uuid primary key, author text not null references people on delete cascade, title text not null check (length(trim(title)) between 8 and 140), body text not null default '' check (length(body) <= 400), area text, cat text, budget text,
  photo uuid references photos on delete set null, at timestamptz not null default now(), removed_at timestamptz
);
create table if not exists recs (
  id uuid primary key, author text not null references people on delete cascade, place text not null references places, been boolean not null, body text not null check (length(trim(body)) between 6 and 400), tags text[] not null default '{}',
  link text check (link ~ '^https?://'), ask uuid references asks on delete set null, photo uuid references photos on delete set null, at timestamptz not null default now(), removed_at timestamptz
);
create index if not exists recs_place on recs (place) where removed_at is null;
create table if not exists lists (
  id uuid primary key, author text not null references people on delete cascade, title text not null check (length(trim(title)) between 1 and 60), body text not null default '' check (length(body) <= 180), items jsonb not null,
  photo uuid references photos on delete set null, at timestamptz not null default now(), removed_at timestamptz
);
create table if not exists visits (
  id uuid primary key, author text not null references people on delete cascade, place text not null references places, verdict text not null check (verdict in ('loved', 'fine', 'no')), body text not null default '' check (length(body) <= 400),
  photo uuid references photos on delete set null, tip uuid references recs on delete set null, at timestamptz not null default now(), removed_at timestamptz
);
comment on table visits is 'What people tell us. Nothing here proves that someone was there.';
create table if not exists saves (person text references people on delete cascade, kind text not null check (kind in ('place', 'list', 'ask')), ref text not null, via text, at timestamptz not null default now(), primary key (person, kind, ref));
create table if not exists follows (person text references people on delete cascade, who text references people on delete cascade, at timestamptz not null default now(), primary key (person, who), check (person <> who));
create table if not exists comments (
  id uuid primary key, author text not null references people on delete cascade, about uuid not null, parent uuid references comments on delete cascade, body text not null check (length(trim(body)) between 1 and 400), at timestamptz not null default now(), removed_at timestamptz
);
create index if not exists comments_about on comments (about);

-- Three different people reporting something hides it until an admin looks.
create table if not exists reports (reporter text references people on delete cascade, kind text not null check (kind in ('asks', 'recs', 'lists', 'visits', 'comments')), ref uuid not null, reason text not null, at timestamptz not null default now(), closed_at timestamptz, primary key (reporter, ref));
create or replace view hidden as select ref from reports where closed_at is null group by ref having count(*) >= 3;

-- One "helpful" per person per tip or comment, and never on your own.
create table if not exists endorsements (rec uuid references recs on delete cascade, person text references people on delete cascade, at timestamptz not null default now(), primary key (rec, person));
create or replace function no_self_endorsement() returns trigger language plpgsql as $$
begin
  if exists (select 1 from recs where id = new.rec and author = new.person) then raise exception 'own_tip' using errcode = 'check_violation'; end if;
  return new;
end $$;
drop trigger if exists endorsements_not_own on endorsements;
create trigger endorsements_not_own before insert on endorsements for each row execute function no_self_endorsement();

create table if not exists comment_thanks (comment uuid references comments on delete cascade, person text references people on delete cascade, at timestamptz not null default now(), primary key (comment, person));
create or replace function no_self_thanks() returns trigger language plpgsql as $$
begin
  if exists (select 1 from comments where id = new.comment and author = new.person) then raise exception 'own_comment' using errcode = 'check_violation'; end if;
  return new;
end $$;
drop trigger if exists comment_thanks_not_own on comment_thanks;
create trigger comment_thanks_not_own before insert on comment_thanks for each row execute function no_self_thanks();

-- The history. Lines are added in order and never changed; totals are always worked out from here.
create table if not exists xp_events (
  person text not null references people on delete cascade, n int not null check (n >= 0), at timestamptz not null,
  kind text not null check (kind in ('rec', 'answer', 'list', 'visit', 'save', 'comment', 'endorsed', 'thanked', 'followed', 'trail', 'stamp', 'challenge', 'off', 'on')),
  ref text not null, key text not null, xp int not null check (xp between -35 and 35), counts boolean not null, reverses int, detail jsonb not null default '{}',
  primary key (person, n), check ((kind in ('off', 'on')) = (reverses is not null)), foreign key (person, reverses) references xp_events (person, n) on delete cascade
);
create or replace function history_is_final() returns trigger language plpgsql as $$ begin raise exception 'xp_events only grows'; end $$;
drop trigger if exists xp_events_final on xp_events;
create trigger xp_events_final before update on xp_events for each row execute function history_is_final();

-- One standing reward per key. A second attempt fails here even if everything above it went wrong.
create table if not exists xp_claims (person text not null, key text not null, n int not null, primary key (person, key), foreign key (person, n) references xp_events (person, n) on delete cascade);

create or replace view xp_totals as select person, sum(xp)::int as xp from xp_events group by person;
create or replace view stamp_awards as select e.person, e.ref as stamp, e.at from xp_events e join xp_claims c on c.person = e.person and c.n = e.n where e.kind = 'stamp';
`
