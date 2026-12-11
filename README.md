# Aruna

> Tanya dulu, datang dengan berkas lengkap.

Portal Edukasi Layanan Disdukcapil Kota Semarang

Portal edukasi berbasis AI (RAG) untuk layanan administrasi kependudukan. Hanya sosialisasi dan edukasi,
bukan kanal pengajuan resmi.

## Mulai

```bash
pnpm install
cp .env.example .env.local   # isi nilai; jangan commit
pnpm dev
```

Perintah lain: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.
`pnpm eval:rag` sengaja gagal sampai runner evaluasi diimplementasikan.

### AI lewat OpenRouter

Fitur **Tanya Asisten** dapat memakai model gratis dari OpenRouter. Isi `.env.local`:

```bash
AI_PROVIDER=openrouter
AI_MODEL=nvidia/nemotron-3.5-lightning:free
OPENROUTER_API_KEY=sk-or-v1-...   # jangan commit
# Opsional: banyak API key sekaligus (pisah koma) untuk Tanya Asisten.
# Key dirotasi per permintaan; bila satu key kena 429/401/403, key berikutnya
# dicoba otomatis. Pakai hanya key milik sendiri/tim sesuai ketentuan OpenRouter.
OPENROUTER_API_KEYS=sk-or-v1-...,sk-or-v1-...
OPENROUTER_APP_NAME=Aruna
# Opsional: model gratis cadangan saat provider model utama penuh (429)
# OpenRouter menerima maksimal 3 model total (utama + cadangan)
OPENROUTER_FALLBACK_MODELS=dots-studio/dots-3-note-preview:free,google/gemma-4-26b-a4b-it:free
# Token reasoning ikut memakan max_tokens; matikan agar jawaban tidak kosong
AI_DISABLE_REASONING=true

# Embedding tetap memakai provider lain (contoh Gemini)
EMBEDDING_PROVIDER=gemini
EMBEDDING_MODEL=gemini-embedding-001
EMBEDDING_DIMENSIONS=768
```

`AI_API_KEY` dipakai untuk provider non-OpenRouter (mis. Gemini). Bila embedding memakai kunci
berbeda, isi `EMBEDDING_API_KEY`. Model gratis OpenRouter punya batas 20 permintaan/menit dan
50 permintaan/hari (naik ke 1.000/hari setelah membeli kredit $10). `OPENROUTER_FALLBACK_MODELS`
membantu saat provider model utama sedang penuh (429), tetapi tidak menambah kuota akun.
Dengan `OPENROUTER_API_KEYS`, kuota beberapa key milik sendiri digabung lewat rotasi otomatis
(round-robin, lalu lanjut ke key berikutnya bila kena 429/401/403); `OPENROUTER_API_KEY` tetap
didukung dan ditambahkan di akhir pool. Untuk produksi resmi, pertimbangkan satu akun berbayar
dengan batas yang jelas daripada banyak key gratis.

Hindari `AI_MODEL=openrouter/free`. Router itu memilih model gratis secara acak, termasuk model
reasoning yang token berpikirnya ikut memakan `max_tokens`; bila anggaran habis sebelum ada teks,
provider mengembalikan `finish_reason: "length"` dengan jawaban kosong. Pakai model eksplisit dan
set `AI_DISABLE_REASONING=true`. Jangan aktifkan flag itu bila ada model yang mewajibkan reasoning:
provider menolak permintaan dengan HTTP 400.

Cek sisa kuota harian:

```bash
curl -s https://openrouter.ai/api/v1/key -H "Authorization: Bearer $OPENROUTER_API_KEY"
```

Untuk produksi, pertimbangkan model berbayar dengan kebijakan retensi data yang sesuai.



