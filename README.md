# KültürRota

[![Testler](https://github.com/znpdilek/kulturota/actions/workflows/ci.yml/badge.svg)](https://github.com/znpdilek/kulturota/actions/workflows/ci.yml)

Türkiye'nin kültürel mirasını harita üzerinde keşfetmek, gezi rotaları oluşturmak ve paylaşmak için web platformu. Pilot bölge: İzmir.

![KültürRota ana sayfa](docs/ekran.png)

## Özellikler

- **Harita ile keşif:** mekan listesi, kategori ve UNESCO filtresi, PostGIS ile yakındaki mekanlar
- **Rotalar:** duraklı gezi rotası oluşturma, düzenleme ve beğenme
- **Sosyal:** mekan yorumları ve fotoğraf yükleme (EXIF konum verisi temizlenir)
- **Hesap:** JWT (RS256), yenilenen refresh token, e-posta doğrulama, KVKK için veri indirme ve hesap silme
- **Veri hattı:** OpenStreetMap, Wikidata ve Bizizmir Açık Veri'den toplama, normalleştirme ve tekrar ayıklama
- **AI karar katmanı:** kararsız kalınan mekan eşleşmelerini Gemini ile değerlendirme

## Teknolojiler

| Katman | Teknoloji |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy, Alembic |
| Veri | PostgreSQL 16 + PostGIS, Redis 7, MinIO (S3 uyumlu) |
| Frontend | React 19, Vite, Tailwind CSS 4, React-Leaflet, TanStack Query, Zustand |
| AI | Google Gemini API |
| Altyapı | Docker Compose |

## Proje yapısı

```
kulturota/
├── app/                  # FastAPI uygulaması (api, models, schemas, services)
├── etl/                  # Veri toplama, normalleştirme, tekrar ayıklama, AI kararları
├── alembic/              # Veritabanı migration'ları
├── data/                 # Hazır İzmir mekan verisi
├── tests/                # Otomatik testler
├── scripts/              # Smoke testler ve yardımcı betikler
├── kulturota-frontend/   # React arayüzü
├── docs/                 # PRD'ler ve backend notları
└── docker-compose.yml    # PostgreSQL, Redis, MinIO
```

## Kurulum

### Backend

```bash
cp .env.example .env
docker compose up -d

python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt

alembic upgrade head
python -m scripts.seed_places load   # 1.225 İzmir mekanı
uvicorn app.main:app --reload    # http://localhost:8000/docs
```

### Frontend

```bash
cd kulturota-frontend
npm install
cp .env.example .env
npm run dev                      # http://localhost:5173
```

### Testler

API testleri ayrı bir veritabanında çalışır; `TEST_POSTGRES_DB` verilmezse atlanır.

```bash
docker exec kulturrota-postgres createdb -U kulturrota -T kulturrota kulturrota_test
TEST_POSTGRES_DB=kulturrota_test python -m pytest
# PowerShell: $env:TEST_POSTGRES_DB = "kulturrota_test"; python -m pytest
```

## Belgeler

- [Backend notları](docs/BACKEND.md)
- [Canlıya alma](docs/CANLIYA-ALMA.md)
- [Veri hattı (ETL)](etl/README.md)
- [Ürün gereksinimleri](docs/PRD-KulturRota.md) ve [frontend gereksinimleri](docs/PRD-Frontend.md)

## Veri kaynakları

Mekan verisi © OpenStreetMap katkıcıları ([ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)) ve Wikidata (CC0) kaynaklıdır. `data/` altındaki veri ODbL ile paylaşılır.
