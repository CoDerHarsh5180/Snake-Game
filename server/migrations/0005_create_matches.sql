-- One row per finished online match. rules = what the host picked, for showing it later.
create table matches (
    id bigint generated always as identity primary key,
    rules jsonb not null,
    duration_ms integer not null,
    ended_at timestamptz not null default now()
);

-- Who played, and how it ended for them. place 1 = winner; equal results share a place.
create table match_players (
    match_id bigint not null references matches(id) on delete cascade,
    user_id bigint not null references users(id) on delete cascade,
    place smallint not null,
    score integer not null,
    length integer not null,
    primary key (match_id, user_id)
);

-- "My matches, newest first"
create index match_players_user on match_players (user_id, match_id desc);
