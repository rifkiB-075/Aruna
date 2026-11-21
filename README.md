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
AI_MODEL=google/gemma-4-26b-a4b-it:free
OPENROUTER_API_KEY=sk-or-v1-...   # jangan commit
OPENROUTER_APP_NAME=Aruna
# Opsional: model gratis cadangan saat provider model utama penuh (429)
# OpenRouter menerima maksimal 3 model total (utama + cadangan)
OPENROUTER_FALLBACK_MODELS=nvidia/nemotron-3.5-lightning:free,inclusionai/ling-3.2-flash:free

# Embedding tetap memakai provider lain (contoh Gemini)
EMBEDDING_PROVIDER=gemini
EMBEDDING_MODEL=gemini-embedding-001
EMBEDDING_DIMENSIONS=768
```

`AI_API_KEY` dipakai untuk provider non-OpenRouter (mis. Gemini). Bila embedding memakai kunci
berbeda, isi `EMBEDDING_API_KEY`. Model gratis OpenRouter punya batas 20 permintaan/menit dan
50 permintaan/hari (naik ke 1.000/hari setelah membeli kredit $10). `OPENROUTER_FALLBACK_MODELS`
membantu saat provider model utama sedang penuh (429), tetapi tidak menambah kuota akun.

Cek sisa kuota harian:

```bash
curl -s https://openrouter.ai/api/v1/key -H "Authorization: Bearer $OPENROUTER_API_KEY"
```

Untuk produksi, pertimbangkan model berbayar dengan kebijakan retensi data yang sesuai.



