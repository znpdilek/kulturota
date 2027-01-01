// Şehir kayıt defteri — Türkiye geneline genişleme altyapısı.
// Yeni bir il aktif etmek için:
//   1) Backend CITY_BOUNDARIES'e sınır WKT'sini ekle
//   2) ETL'i o ille çalıştır: python -m etl.pipelines.run_izmir_pilot --city <slug>
//   3) Buraya boundary (lat,lng) + center ekleyip active:true yap
// Sınır çizgisi Keşfet haritasında seçili şehir için otomatik çizilir.

export const CITIES = [
  {
    id: 'izmir',
    name: 'İzmir',
    active: true,
    center: [38.42, 27.14],
    zoom: 9,
    // Backend IZMIR_BOUNDARY_WKT ile aynı noktalar (lon/lat → lat/lng)
    boundary: [
      [39.10, 26.85], [39.32, 27.10], [39.22, 27.45], [38.95, 27.50],
      [38.75, 27.30], [38.52, 27.28], [38.47, 27.58], [38.35, 27.72],
      [38.40, 27.90], [38.38, 28.10], [38.30, 28.35], [38.18, 28.45],
      [38.00, 28.30], [37.98, 28.00], [37.98, 27.60], [37.87, 27.40],
      [37.92, 27.20], [38.12, 26.80], [38.18, 26.55], [38.25, 26.20],
      [38.45, 26.15], [38.55, 26.35], [38.75, 26.40], [38.95, 26.60],
      [39.05, 26.70],
    ],
  },
  { id: 'istanbul', name: 'İstanbul', active: false },
  { id: 'ankara', name: 'Ankara', active: false },
  { id: 'antalya', name: 'Antalya', active: false },
];

export const DEFAULT_CITY = 'izmir';

export const getCity = (id) => CITIES.find((c) => c.id === id) || CITIES[0];
