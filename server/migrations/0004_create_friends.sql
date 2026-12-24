create table friendships (
    id bigint generated always as identity primary key,
    requester_id bigint not null references users(id) on delete cascade,
    addressee_id bigint not null references users(id) on delete cascade,
    status text not null default 'pending' check (status in ('pending', 'accepted')),
    created_at timestamptz not null default now(),
    accepted_at timestamptz,
    check (requester_id <> addressee_id)
);

-- One row per pair of users, whichever of them sent the request.
create unique index friendships_pair_unique
    on friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_id on friendships (addressee_id);
