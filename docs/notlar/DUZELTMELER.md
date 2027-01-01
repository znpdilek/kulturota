# Düzeltmeler — 10.06.2026

Yayın öncesi giderilen üç sorun ve kalan eksikler.

## 1. Beyaz ekran hatası

Kök nedenler ve yapılanlar:

- Uygulamada hiç **ErrorBoundary** yoktu; herhangi bir render hatası tüm sayfayı söküyordu (React'in "beyaz ekran" davranışı). `src/components/layout/ErrorBoundary.jsx` eklendi ve `App.jsx` içinde tüm rotaları sarıyor — artık hata olursa "Sayfayı Yenile / Ana Sayfa" ekranı çıkar.
- **Access token 15 dakikada doluyor** ama refresh token hiç saklanmıyor ve kullanılmıyordu. İlk 401'de kullanıcı sert şekilde login'e fırlatılıyordu. Artık `authStore` refresh token'ı da saklıyor; `api.js` 401 alınca önce `/auth/refresh` ile sessizce yeni token alıp isteği tekrarlıyor, ancak o da başarısız olursa çıkış yapıyor.
- Girişten sonra `/users/me` çekilerek Navbar'da gerçek kullanıcı adı gösteriliyor (önce hep "Gezgin" çıkıyordu, çünkü login yanıtında `user` alanı yok).
- `/mekanlar/:id` halka açık hale getirildi (görüntüleme için giriş şartı kaldırıldı; yorum/foto eklemek yine giriş ister).
- Eşleşmeyen URL'ler için `*` rotası eklendi; `MyRoutesPage`'deki yinelenen kod ve debug `console.log`'ları temizlendi.

## 2. İzmir dışındaki yerlerin görünmesi

`IZMIR_BOUNDARY_WKT` (app/core/config.py) elle çizilmiş kaba bir poligondu ve doğuda Manisa'nın (Sardes, Salihli, Turgutlu), güneyde Aydın'ın (Kuşadası, Magnesia, Nysa) bir kısmını kapsıyordu. Poligon, İzmir'in tüm ilçelerini içeride, komşu il yerleşimlerini dışarıda bırakacak şekilde yeniden çizildi. `tests/test_izmir_boundary.py` eklendi: 29 İzmir noktası içeride + 17 komşu il noktası dışarıda olduğu doğrulanıyor (3/3 test geçti). Frontend bbox'ı da yeni zarfa göre güncellendi. Filtre hem `GET /places` hem `GET /places/nearby` için geçerli; veri tabanındaki taşan kayıtlar artık yanıtlara girmez (silmek gerekmez).

Not: Poligon ~%95 hassas bir yaklaşıklıktır; il sınırına çok yakın yeni bir mekan yanlış tarafa düşerse `tests/test_izmir_boundary.py`'ye nokta ekleyip poligonu ayarlayabilirsin.

## 3. E-posta doğrulama

Sistem hiç e-posta göndermiyordu; link sadece ekranda "demo modu" olarak gösteriliyordu. Yapılanlar:

- `app/services/email_service.py`: SMTP üzerinden HTML doğrulama e-postası gönderir (arka planda, kayıt isteğini bekletmeden).
- `register` ve `resend-verification` uçları SMTP yapılandırılmışsa mail gönderir; üretimde (`DEBUG=false`) token API yanıtından gizlenir. SMTP yoksa eski demo modu aynen çalışır (lokalde hiçbir şey bozulmaz).
- Doğrulama linki artık `FRONTEND_BASE_URL` ayarından kurulur.
- Kayıt sonrası ekrana "Yeniden gönder" butonu eklendi.

**Aktif etmek için** (Render'da environment variables):

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seninadresin@gmail.com
SMTP_PASSWORD=<Google Uygulama Şifresi - 16 hane>
FRONTEND_BASE_URL=https://kulturota-brown.vercel.app
DEBUG=false
```

Gmail uygulama şifresi: Google hesabında 2 Adımlı Doğrulama açık olmalı → https://myaccount.google.com/apppasswords (normal Gmail şifresi ÇALIŞMAZ).

## Yayın (deploy) kontrol listesi

1. **Vercel:** `VITE_API_BASE_URL` environment variable'ı Render backend adresine ayarlanmalı (örn. `https://<servis>.onrender.com/api/v1`). Bu ayar yoksa canlı site localhost'a istek atar ve hiç veri gelmez — bkz. `kulturota-frontend/.env.example`.
2. **Render:** Yukarıdaki SMTP + `FRONTEND_BASE_URL` + `DEBUG=false` değişkenleri; ayrıca mevcut `POSTGRES_*` (Supabase), `REDIS_*`, `CORS_ORIGINS` değerleri.
3. **Fotoğraf yükleme:** `S3_ENDPOINT_URL` ve `S3_PUBLIC_BASE_URL` hâlâ `http://localhost:9000` (MinIO). Canlıda fotoğraf yükleme/gösterme bunlar gerçek bir S3 uyumlu servise (ör. Cloudflare R2 ücretsiz, Supabase Storage) yönlendirilmeden çalışmaz.

## Bilinen küçük eksikler (kritik değil)

- ESLint'te önceden kalan stil uyarıları: kullanılmayan `React` importları, `RouteDetailPage`/`MyRoutesPage`'de render içinde `Date.now()` fallback'i, `VerifyEmailPage`'de effect içinde senkron `setState`. Çalışmayı engellemiyor.
- `RouteBuilderPage` mekan araması bbox göndermiyor (backend İzmir filtresi yine de koruyor).
- Rota silme/düzenleme arayüzü yok; PRD'deki sosyal özelliklerin (takip, beğeni, rota yorumu) frontend karşılıkları henüz eksik.
