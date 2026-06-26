# Chatbot WhatsApp Sekolah (Baileys + AI)

Project WhatsApp Chatbot resmi sekolah menggunakan Node.js (ES Module) dengan library `@whiskeysockets/baileys` dan API AI yang kompatibel dengan OpenAI Chat Completions.

## Struktur Project

```
/
├── src/
│   ├── index.js        # Entry point aplikasi
│   ├── whatsapp.js     # Logika koneksi & handler pesan WhatsApp
│   ├── ai.js           # Logika interaksi dengan API AI (OpenAI compatible)
│   ├── pdf.js          # Pembacaan dan penyimpanan isi PDF ke memori
│   ├── guard.js        # Proteksi terhadap prompt injection & jailbreak
│   ├── config.js       # Manajemen konfigurasi environment (.env)
│   ├── logger.js       # Utilitas logging aplikasi & Baileys
│   └── utils.js        # Helper functions (retry, timeout, parser)
├── auth/               # Folder penyimpanan session WhatsApp (Multi File State)
├── data/               # Folder meletakkan file PDF data sekolah
│   └── sekolah.pdf
├── package.json
├── .env.example
└── README.md
```

## Fitur Utama

1. **Auto Memory PDF**: Membaca file `data/sekolah.pdf` menggunakan `pdf-parse` pada saat startup dan menyimpannya di memori agar performa respons sangat cepat.
2. **Auto Reconnect**: Mencoba menghubungkan kembali secara otomatis jika koneksi internet terputus atau bermasalah.
3. **Terminal QR Code**: Memunculkan QR Code langsung di terminal menggunakan `qrcode-terminal` untuk autentikasi pertama kali.
4. **Guardrails**: Melindungi bot dari percobaan prompt injection / jailbreak (seperti instruksi untuk melupakan aturan, jailbreak, dll) dengan membalas pesan standar.
5. **OpenAI Compatible Client**: Menggunakan API generik yang kompatibel dengan OpenAI Chat Completions (menggunakan `fetch` bawaan Node.js tanpa dependensi SDK external).
6. **Robust Error Handling**: Dilengkapi dengan mekanisme retry otomatis sebanyak maksimal 3 kali jika API mengalami kegagalan, serta timeout request selama 30 detik.
7. **Clean Logging**: Mencatat informasi pengirim pesan, isi pesan, lama waktu respons AI (latency), error API, dan error WhatsApp.

## Prasyarat

- Node.js versi 18 atau lebih baru.
- Akun WhatsApp aktif untuk memindai QR Code.
- API Key OpenAI atau API Key AI lain yang kompatibel dengan format Chat Completions.

## Cara Instalasi dan Penggunaan

1. **Salin Konfigurasi Environment**
   Buat file `.env` baru dari template `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Buka file `.env` tersebut dan isi variabel konfigurasi yang diperlukan:
   - `AI_API_KEY`: Masukkan API Key AI Anda.
   - `AI_BASE_URL`: Masukkan URL endpoint API AI (Default: `https://api.openai.com/v1`).
   - `AI_MODEL`: Tentukan model AI yang ingin digunakan (misal: `gpt-4o-mini`).
   - `ALLOW_GROUP`: Setel `true` jika ingin bot merespons di dalam grup WhatsApp, atau `false` (default) untuk mengabaikan pesan grup.
   - `PREFIX`: Setel awalan/prefix command jika diperlukan (misalnya `!tanya `). Kosongkan jika ingin bot menjawab semua pesan langsung.
   - `MAX_MESSAGE_LENGTH`: Batas panjang karakter pesan dari user yang akan diproses (default `1000`).

2. **Siapkan Dokumen Sekolah**
   Letakkan file PDF dokumen sekolah Anda di dalam folder `data/` dengan nama **`sekolah.pdf`**.

3. **Instal Dependensi**
   Jalankan perintah berikut untuk menginstal dependensi:
   ```bash
   npm install
   ```

4. **Jalankan Aplikasi**
   Jalankan perintah berikut untuk memulai chatbot:
   ```bash
   npm start
   ```
   Pindai QR Code yang muncul di terminal menggunakan fitur **Perangkat Tertaut (Linked Devices)** di aplikasi WhatsApp Anda.

## Catatan
- Folder `auth/` akan menyimpan session WhatsApp Anda agar tidak perlu melakukan scan QR Code setiap kali aplikasi dijalankan ulang. Jika Anda ingin mengganti akun WhatsApp, hapus semua isi folder `auth/` dan jalankan ulang perintah `npm start`.
