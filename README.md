# Ultimate Bot — Baileys Edition

WhatsApp bot berbasis **Baileys** dengan AI assistant, SQLite, katalog command, dan dashboard admin responsif.

## Arsitektur
- Tidak memakai WhatsApp Cloud API, webhook Meta, access token, atau Phone Number ID.
- Koneksi WhatsApp dilakukan dengan QR code melalui dashboard.
- Sesi tersimpan lokal di `data/baileys_auth`.
- Dashboard: overview, QR connection, contacts, messages, settings, dan system logs.
- Katalog command referensi serta command lama dipertahankan.

## Catatan penting
Baileys adalah library tidak resmi yang terhubung melalui protokol WhatsApp Web, bukan API resmi WhatsApp/Meta. Perubahan protokol dapat membuat bot berhenti bekerja. Otomatisasi yang melanggar ketentuan atau mengirim pesan massal berisiko membuat akun dibatasi. Gunakan akun khusus bot, minta persetujuan penerima, dan hindari spam.

**Jangan bagikan QR, folder `data/baileys_auth`, atau file `.env`.** Folder sesi setara dengan akses ke akun WhatsApp tertaut.

## Kebutuhan dan instalasi VPS
- Node.js 20 atau lebih baru
- VPS Linux
- Akun WhatsApp untuk menautkan perangkat
- API key AI opsional

```bash
unzip wa-ultimate-baileys-dashboard.zip
cd wa-ultimate-baileys
npm install
cp .env.example .env
nano .env
npm start
```

Isi `.env`: `DASHBOARD_USER`, `DASHBOARD_PASSWORD` (unik dan panjang), `JWT_SECRET` (acak minimal 32 karakter), `OWNER_NUMBERS` (format internasional, contoh `62812...`), dan `OPENAI_API_KEY` bila memakai AI.

Buka `http://IP-VPS:3000`, login, masuk ke **WhatsApp connection**, lalu scan QR dari WhatsApp → Perangkat tertaut → Tautkan perangkat.

Untuk server publik, gunakan reverse proxy HTTPS dan firewall. Jangan buka dashboard ke publik tanpa HTTPS dan kredensial kuat.

## PM2
```bash
npm install -g pm2
pm2 start src/server.js --name ultimate-bot
pm2 save
pm2 startup
```

## Commands
Prefix default `!`. Gunakan `!menu` dan `!commands`. Command dasar yang memiliki handler: `menu`, `help`, `ping`, `info`, `owner`, `time`, `date`, `calc`, `ask`, `ai`, `translate`, `summarize`, `privacy`, `profile`, `language`, `feedback`, `report`, `admin`, `stats`, `users`, `block`, `unblock`, `maintenance`, `setwelcome`, `setaway`, `setprefix`, `setai`, `logs`, dan `broadcast`.

Katalog referensi tambahan tetap tercantum. Command yang belum memiliki handler akan diberi keterangan bahwa fitur belum diimplementasikan. Katalog bukan bukti fitur sudah aktif. Moderasi grup (kick/promote/demote, antitoxic, antilink, dan lainnya) perlu handler grup khusus serta pemeriksaan izin admin sebelum digunakan.

## Data dan backup
- Database: `data/bot.db`
- Sesi WhatsApp: `data/baileys_auth/`
- Backup keduanya dengan aman dan jangan unggah ke repositori publik.

Project ini masih fondasi awal. Uji di akun khusus sebelum pemakaian jangka panjang; siapkan backup terenkripsi, HTTPS, monitoring, audit akses dashboard, dan kebijakan retensi/penghapusan data.

## Dashboard Control Center

Dashboard menggunakan desain **Ultimate Bot · Control Center** dari `dashboard/index.html` dan terhubung ke API backend:
- Login/logout memakai cookie sesi JWT HTTP-only.
- QR yang ditampilkan dibuat dari event QR Baileys; bukan gambar simulasi.
- Status koneksi diperbarui berkala dari backend.
- Statistik, kontak, riwayat pesan, log, dan pengaturan dibaca dari SQLite/runtime.
- Pengaturan prefix, jeda kirim, balasan AI otomatis, mode grup, dan anti-spam disimpan ke database.

Dashboard hanya menampilkan data yang benar-benar tercatat. Grafik tren dihitung dari riwayat pesan yang tersimpan; tidak ada data contoh bawaan.
