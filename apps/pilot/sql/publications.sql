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

-- Version-specific dialogue; all submitted text is private until operator approval.
create table if not exists crux_dialogue (
 id text primary key,
 publication_id text not null,
 publication_version integer not null,
 target_fingerprint text not null,
 kind text not null check(kind in ('question','evidence_request','challenge')),
 contribution text not null check(char_length(contribution) between 10 and 4000),
 author_label text not null default '' check(char_length(author_label)<=200),
 moderation text not null default 'pending' check(moderation in ('pending','approved','rejected','hidden')),
 created_at timestamptz not null default now(),
 moderated_at timestamptz,
 foreign key(publication_id,publication_version) references crux_publication_versions(publication_id,version)
);
create index if not exists crux_dialogue_publication_idx on crux_dialogue(publication_id,moderation,created_at);
create table if not exists crux_dialogue_replies (
 id text primary key,
 dialogue_id text not null references crux_dialogue(id),
 response text not null check(char_length(response) between 10 and 4000),
 disposition text not null check(disposition in ('clarification','evidence','disagree','corrected','investigating')),
 revision integer,
 moderation text not null default 'pending' check(moderation in ('pending','approved','rejected','hidden')),
 created_at timestamptz not null default now(),
 moderated_at timestamptz
);
create index if not exists crux_dialogue_replies_idx on crux_dialogue_replies(dialogue_id,moderation,created_at);

-- One pending reply per thread, enforced across concurrent requests.
create unique index if not exists crux_dialogue_one_pending_reply on crux_dialogue_replies(dialogue_id) where moderation='pending';

-- Append-only evidence observations, pinned to the reviewed declaration snapshot.
create table if not exists crux_living_evidence (
 id text primary key,
 publication_id text not null,
 publication_version integer not null,
 target_fingerprint text not null check(target_fingerprint ~ '^[a-f0-9]{64}$'),
 claim_id text not null check(char_length(claim_id) between 1 and 80),
 kind text not null check(kind in ('document','repository','runtime','attestation','other')),
 finding text not null check(finding in ('supports','contradicts','inconclusive')),
 summary text not null check(char_length(summary) between 10 and 2000),
 source text not null check(char_length(source) between 1 and 1000),
 observed_at timestamptz not null,
 limitations text not null check(char_length(limitations)<=1500),
 created_at timestamptz not null default now(),
 foreign key(publication_id,publication_version) references crux_publication_versions(publication_id,version)
);
create index if not exists crux_living_evidence_target_idx on crux_living_evidence(publication_id,publication_version,created_at,id);

-- Explicitly public observable commitments and narrowly scoped producer tokens.
create table if not exists crux_commitments (
 id text primary key,
 publication_id text not null,
 publication_version integer not null,
 target_fingerprint text not null,
 claim_id text not null,
 type text not null check(type in ('human_approval','allowed_model','required_step')),
 label text not null check(char_length(label) between 1 and 200),
 interval_hours integer not null check(interval_hours between 1 and 8760),
 token_hash text not null unique,
 created_at timestamptz not null default now(),
 disabled_at timestamptz,
 foreign key(publication_id,publication_version) references crux_publication_versions(publication_id,version)
);
create index if not exists crux_commitments_target_idx on crux_commitments(publication_id,publication_version);
create table if not exists crux_commitment_reports (
 commitment_id text not null references crux_commitments(id),
 report_id text not null,
 window_start timestamptz not null,
 window_end timestamptz not null,
 total integer not null check(total between 0 and 100000000),
 matched integer not null check(matched >= 0),
 unknown integer not null check(unknown >= 0),
 received_at timestamptz not null default now(),
 primary key(commitment_id,report_id),
 check(matched+unknown<=total),
 check(window_start<window_end)
);
create index if not exists crux_commitment_reports_window_idx on crux_commitment_reports(commitment_id,window_end desc);

-- Application release connections (public, owner-authorised, append-only releases and reviews).
create table if not exists crux_release_connections (
 id text primary key,
 publication_id text not null references crux_publications(id),
 label text not null check(char_length(label) between 1 and 120),
 token_hash text not null unique,
 created_at timestamptz not null default now(),
 disabled_at timestamptz
);
create index if not exists crux_release_connections_publication_idx on crux_release_connections(publication_id);
create table if not exists crux_application_releases (
 id text primary key,
 connection_id text not null references crux_release_connections(id),
 release_ref text not null,
 commit_sha text not null check(commit_sha ~ '^[a-f0-9]{40}$'),
 deployed_at timestamptz not null,
 received_at timestamptz not null default now(),
 unique(connection_id,release_ref)
);
create index if not exists crux_application_releases_connection_idx on crux_application_releases(connection_id,deployed_at desc);
create table if not exists crux_release_reviews (
 release_id text not null references crux_application_releases(id),
 publication_id text not null,
 publication_version integer not null,
 target_fingerprint text not null,
 note text not null check(char_length(note) between 1 and 1500),
 reviewed_at timestamptz not null default now(),
 primary key(release_id,publication_version),
 foreign key(publication_id,publication_version) references crux_publication_versions(publication_id,version)
);
