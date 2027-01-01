// Ortak harita sabitleri — tüm harita sayfaları buradan beslenir.
// CARTO Voyager artık API anahtarı istediği için standart OSM katmanı kullanılır.

export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// İl sınırı çizgisi görünümü — ROTA çizgisinden (kalın, kızıl-kahve, düz)
// bilerek çok farklı: ince, turkuaz, yarı saydam. Sadece Keşfet'te çizilir;
// rota sayfalarında karışıklık yaratmaması için hiç gösterilmez.
export const BOUNDARY_STYLE = {
  color: '#2A9D8F',
  weight: 1.5,
  opacity: 0.45,
  fill: false,
};

// Mekan objesinden [lat, lng] çıkarır; farklı API alan adlarına dayanıklıdır.
export const extractLatLng = (place) => {
  if (!place) return null;
  let lat;
  let lng;
  if (place.koordinat) {
    lat = place.koordinat.enlem ?? place.koordinat.lat ?? place.koordinat.latitude;
    lng = place.koordinat.boylam ?? place.koordinat.lng ?? place.koordinat.longitude;
  } else {
    lat = place.lat ?? place.latitude ?? place.enlem;
    lng = place.lng ?? place.longitude ?? place.boylam;
  }
  if (!lat || !lng) return null;
  return [Number(lat), Number(lng)];
};

export const resolvePlaceName = (place) => {
  if (!place) return 'İsimsiz Mekan';
  if (typeof place.isim === 'object') return place.isim?.tr || place.isim?.en || 'İsimsiz Mekan';
  return place.isim || place.name || 'İsimsiz Mekan';
};
