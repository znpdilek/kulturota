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
| `/mekanlar/:id` | Mekan detayı (giriş gerekir) |
| `/rota-olustur` | Rota oluşturma (giriş gerekir) |
| `/rotalarim`, `/rotalar/:id` | Rotalarım ve rota detayı (giriş gerekir) |
| `/giris`, `/kayit`, `/dogrula` | Giriş, kayıt, e-posta doğrulama |
