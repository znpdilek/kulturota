import React, { useState } from 'react';
import { MapContainer, TileLayer, Polygon } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Search, ChevronLeft, ChevronRight, List, Loader2, Map as MapIcon } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { placeService } from '../../services/placeService';
import PlaceCard from '../../components/place/PlaceCard';
import ClusteredPlaceMarkers from '../../components/map/ClusteredPlaceMarkers';
import { CITIES, DEFAULT_CITY, getCity } from '../../constants/cities';
import { TILE_URL, TILE_ATTRIBUTION, BOUNDARY_STYLE } from '../../constants/map';

// PRD §2 D1 — pilot şehir İzmir. Harita merkezi + bbox; asıl il sınırı
// filtresi backend'de (IZMIR_BOUNDARY_WKT + ST_Within) uygulanır.
const IZMIR_CENTER = [38.42, 27.14];
const IZMIR_BOUNDS = L.latLngBounds(L.latLng(37.80, 26.10), L.latLng(39.40, 28.50));
const IZMIR_BBOX_PARAM = '26.10,37.80,28.50,39.40';

const CATEGORIES = [
  { id: 'all', label: 'Tümü' },
  { id: 'museum', label: 'Müze' },
  { id: 'archaeological_site', label: 'Arkeolojik Alan' },
  { id: 'ancient_city', label: 'Antik Kent' },
  { id: 'mosque', label: 'Cami' },
  { id: 'church', label: 'Kilise' },
  { id: 'synagogue', label: 'Sinagog' },
  { id: 'palace', label: 'Saray' },
  { id: 'castle', label: 'Kale' },
  { id: 'tower', label: 'Kule' },
  { id: 'monument', label: 'Anıt' },
  { id: 'fountain', label: 'Çeşme' },
  { id: 'aqueduct', label: 'Su Kemeri' },
  { id: 'bath', label: 'Hamam' },
  { id: 'caravanserai', label: 'Kervansaray' },
  { id: 'theatre', label: 'Tiyatro' },
  { id: 'agora', label: 'Agora' },
  { id: 'library', label: 'Kütüphane' },
  { id: 'ruins', label: 'Ören Yeri' },
  { id: 'historic_site', label: 'Tarihi Alan' },
];

// Listede bir seferde gösterilen kart sayısı (haritada hepsi görünür)
const LIST_STEP = 50;
const NO_PLACES = [];

const ExplorePage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isUnescoOnly, setIsUnescoOnly] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [selectedCity, setSelectedCity] = useState(DEFAULT_CITY);

  const debouncedQuery = useDebouncedValue(searchQuery.trim());

  // Filtre değişince liste baştan başlar
  const filterKey = JSON.stringify([selectedCategory, isUnescoOnly, debouncedQuery, selectedCity]);
  const [listState, setListState] = useState({ filterKey, count: LIST_STEP });
  const visibleCount = listState.filterKey === filterKey ? listState.count : LIST_STEP;

  const { data: places = NO_PLACES, isLoading, isError } = useQuery({
    queryKey: [
      'places',
      { category: selectedCategory, unesco: isUnescoOnly, q: debouncedQuery, city: selectedCity },
    ],
    queryFn: () =>
      placeService.listAll({
        bbox: IZMIR_BBOX_PARAM,
        category: selectedCategory === 'all' ? undefined : selectedCategory,
        unesco: isUnescoOnly ? true : undefined,
        q: debouncedQuery || undefined,
        city: selectedCity,
      }),
  });

  const visiblePlaces = places.slice(0, visibleCount);

  return (
    <div className="flex h-[calc(100vh-5rem)] relative overflow-hidden bg-stone-100">
      <div
        className={`bg-cream border-r border-stone-200 flex-col shadow-map-control z-20 transition-all duration-300 ease-in-out shrink-0 absolute inset-0 md:static md:flex md:w-[380px] ${
          isPanelOpen ? 'flex md:ml-0' : 'hidden md:-ml-[380px]'
        }`}
      >
        <div className="p-4 md:p-6 border-b border-stone-200">
          <div className="flex items-baseline justify-between mb-2">
            <h2 className="font-display text-display-lg text-sienna">Keşfet</h2>
            <span className="font-ui text-xs text-stone-500">
              {isLoading ? '...' : `${places.length} mekan`}
            </span>
          </div>

          {/* Şehir seçici — Türkiye geneline genişleme hazırlığı */}
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="w-full bg-white border border-stone-200 py-2 px-3 rounded-card font-ui text-sm text-stone-700 mb-4 focus:outline-none focus:ring-2 focus:ring-amber/20"
          >
            {CITIES.map((c) => (
              <option key={c.id} value={c.id} disabled={!c.active}>
                {c.name}
                {!c.active ? ' (yakında)' : ''}
              </option>
            ))}
          </select>

          <div className="relative mb-4">
            <input
              type="text"
              placeholder="Mekan veya rota ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-stone-200 py-3 pl-10 pr-4 rounded-card focus:outline-none focus:ring-2 focus:ring-amber/20 focus:border-amber transition-all font-ui text-ui-sm"
            />
            <Search className="absolute left-3 top-3.5 text-stone-400 w-5 h-5" />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide mb-4">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`whitespace-nowrap px-4 py-1.5 rounded-badge font-ui text-sm transition-all border ${
                  selectedCategory === cat.id
                    ? 'bg-sienna text-white border-sienna shadow-card'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-amber'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 cursor-pointer w-max">
            <input
              type="checkbox"
              checked={isUnescoOnly}
              onChange={(e) => setIsUnescoOnly(e.target.checked)}
              className="w-4 h-4 text-turquoise border-stone-300 rounded focus:ring-turquoise"
            />
            <span className="font-ui text-sm text-stone-700">Sadece UNESCO Mirasları</span>
          </label>
        </div>

        <div className="flex-grow overflow-y-auto p-4 pb-20 md:p-6 bg-stone-50/50">
          {isLoading && (
            <div className="flex justify-center items-center h-full text-sienna">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          )}

          {isError && (
            <p className="text-rose-rug font-ui text-sm text-center mt-4">
              Mekanlar yüklenirken bir hata oluştu.
            </p>
          )}

          {!isLoading && !isError && places.length === 0 && (
            <p className="text-stone-500 font-ui text-sm text-center mt-4">
              Bu filtrelerle eşleşen mekan bulunamadı.
            </p>
          )}

          {!isLoading &&
            visiblePlaces.map((place, index) => (
              <Link
                key={`card-wrapper-${place?.id || index}`}
                to={`/mekanlar/${place.id}`}
                className="block mb-4 focus:outline-none focus:ring-2 focus:ring-amber/30 rounded-card"
              >
                <PlaceCard place={place || {}} />
              </Link>
            ))}

          {places.length > visibleCount && (
            <button
              onClick={() => setListState({ filterKey, count: visibleCount + LIST_STEP })}
              className="w-full py-2.5 bg-white border border-stone-200 rounded-card font-ui text-sm text-sienna hover:border-amber transition-all"
            >
              Daha fazla göster ({places.length - visibleCount})
            </button>
          )}
        </div>
      </div>

      <button
        onClick={() => setIsPanelOpen(!isPanelOpen)}
        aria-label={isPanelOpen ? 'Paneli kapat' : 'Paneli aç'}
        className={`hidden md:block absolute top-1/2 -translate-y-1/2 z-30 bg-white p-2 rounded-r-lg shadow-md border border-stone-200 border-l-0 text-stone-600 hover:text-sienna transition-all duration-300 ${
          isPanelOpen ? 'left-[380px]' : 'left-0'
        }`}
      >
        {isPanelOpen ? <ChevronLeft size={24} /> : <ChevronRight size={24} />}
      </button>

      {/* Mobil: liste ile harita arasında geçiş */}
      <button
        onClick={() => setIsPanelOpen(!isPanelOpen)}
        className="md:hidden absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-sienna text-white px-5 py-2.5 rounded-full shadow-lg font-ui text-sm font-semibold"
      >
        {isPanelOpen ? <MapIcon size={18} /> : <List size={18} />}
        {isPanelOpen ? 'Haritayı göster' : 'Listeyi göster'}
      </button>

      <div className="flex-grow relative z-0 w-full h-full">
        <MapContainer
          center={IZMIR_CENTER}
          zoom={9}
          minZoom={8}
          maxZoom={18}
          maxBounds={IZMIR_BOUNDS}
          maxBoundsViscosity={0.8}
          className="w-full h-full"
          zoomControl={false}
        >
          <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />

          {/* Seçili şehrin il sınırı (ince turkuaz; rota çizgisiyle karışmaz) */}
          {getCity(selectedCity).boundary && (
            <Polygon
              positions={getCity(selectedCity).boundary}
              pathOptions={BOUNDARY_STYLE}
            />
          )}

          {!isLoading && (
            <ClusteredPlaceMarkers
              places={places}
              onSelect={(place) => navigate(`/mekanlar/${place.id}`)}
            />
          )}
        </MapContainer>
      </div>
    </div>
  );
};

export default ExplorePage;
