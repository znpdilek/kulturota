# SON DURUM — 11.06.2026 (yayın öncesi doğrulama tamamlandı)

## Son değişiklikler

- **Rota optimizasyonu kaldırıldı** (kullanıcı kararı): duraklar eklenme sırasıyla kaydedilir, haritada kesik çizgiyle bağlanır. Mesafe/süre/mod seçimi yok. Kod `routingService.js` içinde kapalı duruyor; istenirse geri açılır.
- **Fotoğraf galerisi kök nedeni bulundu ve düzeltildi:** `placeService.js` içinde `getPhotos` fonksiyonu en baştan beri eksikti — galeri bu yüzden hiç dolmuyordu. Eklendi; yüklenen fotoğraflar artık görünüyor.

## Doğrulama sonuçları (11.06.2026)

| Kontrol | Sonuç |
|---|---|
| Frontend ESLint | Kritik hata yok (18 eski stil notu: kullanılmayan import vb.) |
| Backend derleme (14 dosya) | Tamamı geçti |
| İzmir sınır testleri | 3/3 geçti |
| Ayarlar (şehir kaydı, e-posta bayrağı, Redis) | Doğru |

## Yayın öncesi son test listesi (uygulamada)

1. Keşfet: harita canlı tema, ince turkuaz il sınırı, kümeli işaretler, şehir seçici
2. Mekan detayı: fotoğraflar galeride görünüyor; yorum+foto birlikte gönderilebiliyor; Favorile + Rotaya Ekle çalışıyor
3. Rota oluştur: eklenme sırasıyla kayıt, kesik çizgi (mesafe/optimizasyon YOK)
4. Rotalar (keşif): herkese açık rotalar girişsiz görünüyor; beğeni çalışıyor
5. Rotalarım/Favorilerim: silme ve çıkarma butonları
6. Kayıt → e-posta doğrulama maili → giriş

Hepsi tamamsa: git commit + push → Render & Vercel kurulumu (aşağıdaki "Yayın kontrol listesi" DUZELTMELER.md'de).

---

# Yenilikler — 10.06.2026 (3. tur, geri bildirim sonrası)

## Geri bildirimlerine göre yapılanlar

1. **Sınır/rota karışıklığı çözüldü:** "Adadan dolandıran" çizgi rota değil, İzmir SINIR çizgisiydi (ikisi aynı renkti). Sınır çizgisi rota sayfalarından tamamen kaldırıldı; Keşfet'te ise ince, yarı saydam turkuaz düz çizgiye çevrildi — kalın kızıl-kahve rota çizgisiyle karışması imkansız. Rota optimizasyonu yerinde duruyor (doğru çalışıyordu).
2. **Harita eski canlı temaya (Voyager) döndü.**
3. **Sınır artık şehre bağlı:** her şehrin sınırı `cities.js` kaydından çizilir; yeni il eklenince sınırı otomatik gelir.
4. **Favorilerim sayfası:** Navbar'da "Favorilerim" (girişli kullanıcı); kalpten eklenen mekanlar kart olarak listelenir, üzerinden çıkarılabilir.
5. **Rota keşfi:** Navbar'da "Rotalar" — topluluğun herkese açık yaptığı rotalar GİRİŞSİZ gezilebilir (`GET /v1/routes/public`); rota detayı da artık halka açık rotalar için girişsiz açılır; girişli kullanıcılar beğenebilir (❤ + sayı). Sahip kontrolleri (sil/gizle/paylaş) sadece rota sahibine görünür.
6. **Şehir parametreli ETL:** `python -m etl.pipelines.run_izmir_pilot --city izmir` — yeni il için `etl/config.py` CITY_BBOXES'e bbox eklemek yeterli (bizizmir kaynağı otomatik olarak yalnız İzmir'de kullanılır).

**Test:** backend + frontend'i yeniden başlat (npm install GEREKMEZ, yeni paket yok). Yeni şeyler: Navbar'daki "Rotalar" ve "Favorilerim" linkleri; bir rotanı "Herkese Açık" yapıp gizli pencerede /rotalar adresinden girişsiz açmayı dene.

---

# Yenilikler — 10.06.2026 (2. tur)

## Yapılanlar

### 1. Akıllı rota oluşturma (en büyük yenilik)
Mekanları hangi sırayla eklersen ekle, uygulama **OSRM** (açık kaynak yol motoru, ücretsiz) üzerinden en kısa ziyaret sırasını hesaplar, haritada **gerçek yol güzergahını** çizer (kuş uçuşu kesik çizgi yok), duraklar arası **mesafe + süreyi** ve toplamı gösterir. **Yürüyüş / Araba** modu seçilebilir. Rota optimize edilmiş sırayla kaydedilir; kayıtlı rota detayında da aynı bilgiler görünür.

### 2. Yorum + fotoğraf düzeltmesi
Kök neden: fotoğraf yüklemesi hata verirse yorum gönderimi hiç denenmiyordu. Artık ikisi bağımsız gönderilir; biri başarısız olsa diğeri kaydedilir ve her birinin hatası ayrı gösterilir.

### 3. Mekan görselleri
`scripts/backfill_wikidata_images.py` — görseli olmayan mekanlar için Wikidata'daki fotoğrafları (Wikimedia Commons, özgür lisanslı) çekip kapak görseli yapar. **Çalıştır:** `python -m scripts.backfill_wikidata_images` (önce `--dry-run` ile kaç mekan etkileneceğini görebilirsin).

### 4. Harita yenilendi
Sade açık tema (CARTO Positron) — renkli işaretler öne çıkıyor. **İzmir il sınırı** haritada kesikli çizgiyle görünüyor. Keşfet'te **işaret kümeleme** (clustering): yakınlaştıkça açılan sayılı yuvarlaklar — Türkiye ölçeğinde on binlerce mekan için şart.

### 5. Türkiye'ye genişleme altyapısı
Backend'de şehirler artık `CITY_BOUNDARIES` sözlüğünde; API `?city=` parametresi alıyor. Keşfet'te şehir seçici var (İzmir aktif; İstanbul/Ankara/Antalya "yakında"). **Yeni il eklemek:** sınır poligonunu config'e ekle → ETL'i o ilin bbox'ıyla çalıştır → `cities.js`'te aktif yap.

### 6. Sosyal özellikler
Mekan detayında **Favorile** (yeni `/v1/favorites` API'si) ve **Rotaya Ekle** butonları. Rotalarım'da ve rota detayında **rota silme**. Rota detayında **Herkese Açık/Gizli** anahtarı + herkese açıkken **bağlantı kopyalama**.

### 7. Teknik düzeltmeler
Redis artık lokalde TLS denemiyor (her istekteki 5 sn'lik bekleme kalktı). `vercel.json` eklendi (canlıda /kesfet gibi adreslere doğrudan girilince 404 olmaması için).

## Test etmeden önce: TEK KURULUM ADIMI

```powershell
cd kulturota-frontend
npm install        # yeni paket: leaflet.markercluster
npm run dev
```

Backend'i de yeniden başlat (yeni favorites API'si için): uvicorn terminalinde Ctrl+C → `uvicorn app.main:app --reload --port 8000`

## Test listesi

1. **Keşfet:** sade harita + İzmir sınır çizgisi + sayılı kümeler; kümeye tıkla → açılır; işaret → popup → "Detayları gör".
2. **Şehir seçici:** Keşfet'in solunda; İzmir seçili, diğerleri gri "yakında".
3. **Rota oluştur:** 4-5 mekan ekle (uzak ilçelerden seç, örn. Çeşme + Bergama + Selçuk) → "En kısa rota hesaplanıyor..." → sıralama otomatik değişir, yol çizgisi gerçek yollardan gider, durak aralarında mesafe/süre yazar. Yürüyüş/Araba değiştir → değerler değişir. Kaydet → Rotalarım → detayında aynı görünüm.
4. **Mekan detayı:** Favorile (kalp dolar), Rotaya Ekle → Rota Oluştur sayfasında hazır gelir.
5. **Yorum+foto birlikte:** ikisini doldur, gönder → ikisi de görünmeli. (Foto hata verirse artık yorum yine kaydedilir ve net hata mesajı görürsün.)
6. **Rota sil:** Rotalarım'da kartın sol üstündeki çöp kutusu.
7. **Görseller:** `python -m scripts.backfill_wikidata_images` çalıştır → Keşfet'i yenile → kartların çoğunda fotoğraf görünmeli.

## Gelecek için önerilerim (bu turda yapılmadı)

- **Toplu taşıma modu:** OSRM toplu taşıma desteklemiyor; ileride OpenTripPlanner veya Google Directions API (ücretli) gerekir.
- **Favorilerim sayfası:** API hazır (`GET /v1/favorites`); arayüzde ayrı sayfa eklenebilir.
- **Halka açık rota keşfi:** "Popüler rotalar" akışı — beğeni (route_likes) API'si zaten var.
- **Paylaşılan rotayı girişsiz görüntüleme:** şu an bağlantıyı açan kişinin giriş yapması gerekiyor.
- **Overpass kaynağı 406 veriyor:** ETL'deki Overpass isteğine düzgün User-Agent eklenince OSM verisi de akacak (mekan sayısı artar).
- **Canlıda fotoğraf depolama:** S3 ayarları hâlâ lokal MinIO'yu gösteriyor; yayında Cloudflare R2 (ücretsiz) önerilir.
- **Şehir bazlı ETL otomasyonu:** iller çoğaldıkça ETL'i zamanlanmış göreve (cron) bağlamak.
