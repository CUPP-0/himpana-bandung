# HIMPANA Bandung
Sistem administrasi internal HIMPANA Cabang Bandung. Next.js untuk frontend dan API backend, Supabase PostgreSQL untuk database, satu role Admin.

## Modul
- Dashboard statistik anggota, KTA, data ulang dan pemasukan.
- Member: tambah manual, import/export Excel, pencarian dan filter.
- Iuran: pencatatan transfer/tunai per anggota per bulan/tahun, OCR bukti transfer berbantuan AI.
- Data ulang: filter dan ubah status YO, YWS, YWAC, YVKTR, YVPOS, YDPV, BWDU, BLMDU.
- WhatsApp: ucapan pembayaran ke grup dan notifikasi pribadi ketika status berubah menjadi YO.

## Instalasi
1. Buat project di [Supabase](https://supabase.com/).
2. Buka **SQL Editor** pada dashboard Supabase, lalu jalankan seluruh isi `database/schema.sql`.
3. Salin `.env.example` menjadi `.env.local`. Isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` dari **Project Settings > API** di dashboard Supabase. Kunci service role hanya boleh disimpan di server, jangan gunakan awalan `NEXT_PUBLIC_` atau mengirimkannya ke browser.
4. Buat hash admin: `node -e "console.log(require('bcryptjs').hashSync('PASSWORD_ANDA',12))"`, lalu jalankan INSERT admin yang ada di komentar akhir `database/schema.sql` melalui SQL Editor dengan hash tersebut.
5. Jalankan `npm install`, lalu `npm run dev` dan buka http://localhost:3000/login.

Jika sudah memiliki data di MySQL/phpMyAdmin, ekspor data tabel sebagai CSV lalu impor ke tabel yang sesuai di Supabase sebelum aplikasi dialihkan. Pastikan relasi ID anggota dan pembayaran tetap sama. Untuk produksi, gunakan HTTPS, `JWT_SECRET` acak yang kuat, backup database, dan jangan pernah mengekspos kunci service role.

Setelah impor CSV, perbarui sequence kolom ID agar data baru tidak memakai ID yang sudah ada. Jalankan di SQL Editor:

```sql
SELECT setval(pg_get_serial_sequence('admins', 'id'), COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM admins;
SELECT setval(pg_get_serial_sequence('members', 'id'), COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM members;
SELECT setval(pg_get_serial_sequence('payments', 'id'), COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM payments;
SELECT setval(pg_get_serial_sequence('data_ulang_history', 'id'), COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM data_ulang_history;
SELECT setval(pg_get_serial_sequence('whatsapp_logs', 'id'), COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM whatsapp_logs;
SELECT setval(pg_get_serial_sequence('member_deaths', 'id'), COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM member_deaths;
```

Atur `GEMINI_API_KEY` untuk OCR Gemini dan `WHATSAPP_GROUP_ID` untuk grup WhatsApp. WhatsApp berjalan melalui whatsapp-web.js dan memerlukan server Node.js persisten serta pairing QR. Hasil OCR harus diperiksa Admin sebelum disimpan.
