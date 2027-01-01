# KültürRota — Frontend

React 19 + Vite + Tailwind CSS arayüzü. Projenin tamamı için ana [`README.md`](../README.md) dosyasına bak.

```bash
npm install
cp .env.example .env    # VITE_API_BASE_URL: backend adresi
npm run dev             # http://localhost:5173
```

| Yol | Sayfa |
|---|---|
| `/` | Ana sayfa |
| `/kesfet` | Harita üzerinde mekan keşfi |
| `/mekanlar/:id` | Mekan detayı (yorum ve fotoğraf için giriş gerekir) |
| `/rota-olustur` | Rota oluşturma (giriş gerekir) |
| `/rotalar`, `/rotalar/:id` | Herkese açık rotalar ve rota detayı |
| `/rotalarim`, `/favorilerim` | Rotalarım ve favorilerim (giriş gerekir) |
| `/giris`, `/kayit`, `/dogrula` | Giriş, kayıt, e-posta doğrulama |
