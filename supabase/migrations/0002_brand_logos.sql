-- Brand logos live in Supabase Storage instead of the repository.
-- A public bucket: anyone can read a file by its URL; only the secret key can upload.
-- The site serves them at /brands/<brand>.png (rewrite in apps/web/next.config.ts).

insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
values ('brands', 'brands', true, array['image/png', 'image/webp', 'image/svg+xml'], 1048576)
on conflict (id) do nothing;
