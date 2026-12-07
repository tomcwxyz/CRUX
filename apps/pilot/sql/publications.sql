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
