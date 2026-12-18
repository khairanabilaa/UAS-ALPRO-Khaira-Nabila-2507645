-- 1. Tabel log keamanan (sesuai JSON yang dikirim ESP32)
create table if not exists public.log_keamanan (
  id                 bigint generated always as identity primary key,
  created_at         timestamptz not null default now(),
  device_id          text,
  nilai_pir          integer,
  amplitudo_suara    integer,
  gerakan_terdeteksi boolean,
  suara_terdeteksi   boolean,
  status             text,          -- AMAN / MENUNGGU / BAHAYA
  konfirmasi         boolean,
  alarm_aktif        boolean
);

-- 2. Aktifkan Row Level Security
alter table public.log_keamanan enable row level security;

-- 3. ESP32 boleh menambah data, website boleh membaca data
create policy "esp32 boleh insert" on public.log_keamanan
  for insert to anon with check (true);

create policy "website boleh select" on public.log_keamanan
  for select to anon using (true);

-- 4. (Opsional) Query untuk cek data
select * from public.log_keamanan order by created_at desc limit 20;
select status, count(*) from public.log_keamanan group by status;
