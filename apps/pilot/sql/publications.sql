create table if not exists crux_publications (
 id text primary key,
 management_hash text not null,
 created_at timestamptz not null default now(),
 withdrawn_at timestamptz
);
create table if not exists crux_publication_versions (
 publication_id text not null references crux_publications(id),
 version integer not null check(version > 0),
 payload text not null,
 full_html text not null,
 embed_html text not null,
 fingerprint text not null,
 created_at timestamptz not null default now(),
 primary key(publication_id,version)
);

-- Shared rate limits and single-use challenges for self-service publishing.
create table if not exists crux_publication_limits (
 bucket text primary key, attempts integer not null check(attempts > 0),
 created_at timestamptz not null default now()
);
create table if not exists crux_publication_challenges (
 digest text primary key, created_at timestamptz not null default now()
);
create table if not exists crux_publication_reports (
 id bigint generated always as identity primary key,
 publication_id text not null references crux_publications(id),
 reason text not null check(char_length(reason) between 10 and 1000),
 created_at timestamptz not null default now(), reviewed_at timestamptz
);
