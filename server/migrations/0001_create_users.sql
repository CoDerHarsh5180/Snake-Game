create table users (
    id bigint generated always as identity primary key,
    username text not null
        check (char_length(username) between 3 and 20 and username not like '%@%'),
    email text not null
        check (char_length(email) <= 254),
    password_hash text,
    email_verified boolean not null default false,
    created_at timestamptz not null default now()
);

create unique index users_username_unique on users (lower(username));
create unique index users_email_unique on users (lower(email));
