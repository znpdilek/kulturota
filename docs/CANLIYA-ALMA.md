# Canlıya alma

Site üç parçadan oluşur: veritabanı (Supabase), backend (Render), frontend (Vercel).
Adımları bu sırayla yapın.

## 1. Veritabanı — Supabase

1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**. Güçlü bir veritabanı şifresi belirleyip saklayın.
2. Proje açılınca **Connect → Session pooler** bilgilerini açın (`Host` ve `User`).
3. Proje klasöründe çalıştırın; betik bilgileri sorar, tabloları kurar ve mekanları yükler:

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\canliya-al.ps1
   ```

4. Ek güvenlik: **Project Settings → Data API** bölümünden Data API'yi kapatın. Uygulama onu kullanmaz.

## 2. Backend — Render

Servisin **Environment** bölümünde:

| Değişken | Değer |
|---|---|
| `POSTGRES_HOST`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | 1. adımdaki bilgiler |
| `POSTGRES_PORT` / `POSTGRES_DB` | `5432` / `postgres` |
| `POSTGRES_POOL_SIZE` / `POSTGRES_MAX_OVERFLOW` | `5` / `5` |
| `JWT_PRIVATE_KEY` | Betiğin panoya kopyaladığı değer |
| `ENVIRONMENT` / `DEBUG` | `production` / `false` |
| `FRONTEND_BASE_URL` | `https://kulturota-brown.vercel.app` |

İsteğe bağlı:

- `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` (ör. Upstash): istek sınırı için. Yoksa site çalışır, sınır uygulanmaz.
- `SMTP_*`: gerçek doğrulama e-postası için (bkz. `.env.example`). Yoksa bağlantı kayıt ekranında gösterilir.
- `S3_*`: kullanıcı fotoğrafları için S3 uyumlu depolama. Yoksa fotoğraf yükleme çalışmaz, gerisi çalışır.

Başlatma komutu: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

## 3. Kodu yayımla

GitHub'da `yerel-gelistirmeler` dalını `main` ile birleştirin. Render ve Vercel `main` dalını
izliyorsa ikisi de kendiliğinden güncellenir; backend ve frontend birlikte yayımlanmalıdır.

Vercel'de `VITE_API_BASE_URL` = `https://kulturota.onrender.com/api/v1` olmalıdır.

## 4. Kontrol

- <https://kulturota.onrender.com/api/v1/places?limit=1> mekan döndürmeli (ücretsiz plan uykudaysa ilk istek bir dakikayı bulabilir).
- <https://kulturota-brown.vercel.app/kesfet> haritada mekanları göstermeli.
