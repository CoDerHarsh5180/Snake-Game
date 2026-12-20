create table email_otps (
    id bigint generated always as identity primary key,
    user_id bigint not null references users(id) on delete cascade,
    purpose text not null check (purpose in ('verify_email', 'reset_password')),
    code_hash text not null,
    attempts int not null default 0,
    expires_at timestamptz not null,
    created_at timestamptz not null default now(),
    unique (user_id, purpose)
);
