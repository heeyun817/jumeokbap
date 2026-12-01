-- Weekly backups of the products table (npm run db:backup, .github/workflows/backup.yml).
-- A private bucket: no policies, so only the secret key can read or write it.

insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
values ('backups', 'backups', false, array['application/gzip'], 52428800)
on conflict (id) do nothing;
