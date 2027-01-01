import React, { useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useQuery } from '@tanstack/react-query';
import { Search, MapPin, Plus, Trash2, Save, Loader2, GripVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import L from 'leaflet';

import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { placeService } from '../../services/placeService';
import { routeService } from '../../services/routeService';
import { useRouteStore } from '../../store/routeStore';
import ClusteredPlaceMarkers from '../../components/map/ClusteredPlaceMarkers';
import {
  TILE_URL,
  TILE_ATTRIBUTION,
  extractLatLng,
  resolvePlaceName,
} from '../../constants/map';

// NOT: Otomatik rota optimizasyonu (OSRM mesafe/süre + en kısa sıralama)
// kullanıcı talebiyle KALDIRILDI. Duraklar eklenme sırasıyla kaydedilir;
// kullanıcı sürükle-bırak ile sırayı kendisi değiştirebilir.

// Keşfet ile AYNI başlangıç görünümü (tutarlılık için)
const IZMIR_CENTER = [38.42, 27.14];
const IZMIR_BOUNDS = L.latLngBounds(L.latLng(37.80, 26.10), L.latLng(39.40, 28.50));

// Rotadaki duraklar için numaralı işaret
const numberedIcon = (n) =>
  L.divIcon({
    className: 'bg-transparent border-0',
    html: `<div style="
      width:28px;height:28px;border-radius:9999px;background:#A0522D;color:#fff;
      display:flex;align-items:center;justify-content:center;
      font-family:system-ui,sans-serif;font-weight:700;font-size:13px;
      border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);">${n}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });

const RouteBuilderPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const dragFromIndex = useRef(null);

  const { routeStops, routeName, setRouteName, addStop, removeStop, moveStop, clearRoute } =
    useRouteStore();
  const debouncedQuery = useDebouncedValue(searchQuery.trim());

  const { data: response, isLoading } = useQuery({
    queryKey: ['placeSearch', { q: debouncedQuery }],
    queryFn: () => placeService.list({ q: debouncedQuery || undefined, limit: 100 }),
  });

  const safePlaces = useMemo(() => response?.data?.items ?? [], [response]);
  const placesOutsideRoute = useMemo(
    () => safePlaces.filter((place) => !routeStops.some((s) => s.id === place.id)),
    [safePlaces, routeStops]
  );

  const routeCoordinates = routeStops
    .map((stop) => extractLatLng(stop))
    .filter(Boolean);

  const handleSaveRoute = async () => {
    if (!routeName.trim()) {
      toast.error('Lütfen rotanıza bir isim verin!');
      return;
    }
    try {
      setIsSaving(true);
      const routeResponse = await routeService.create({
        title: routeName,
        is_public: false,
      });
      const newRouteId = routeResponse.data.id;

      for (const stop of routeStops) {
        await routeService.addStop(newRouteId, { place_id: stop.id });
      }

      toast.success('Harika! Rotanız başarıyla kaydedildi.');
      clearRoute();
    } catch (error) {
      console.error('Rota kaydetme hatası:', error.response?.data);
      toast.error('Kaydedilemedi. Bağlantınızı kontrol edin.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row md:h-[calc(100vh-5rem)] bg-stone-100">
      <div className="w-full md:w-[400px] bg-cream border-r border-stone-200 flex flex-col z-20 shrink-0">
        <div className="p-6 border-b border-stone-200 bg-sand/30 flex flex-col max-h-[50vh]">
          <div className="flex justify-between items-center mb-4 shrink-0">
            <h2 className="font-display text-2xl text-sienna">Yeni Rotam</h2>
            {routeStops.length > 0 && (
              <button
                onClick={clearRoute}
                className="text-ui-xs font-ui text-rose-rug hover:underline flex items-center gap-1"
              >
                <Trash2 size={14} /> Temizle
              </button>
            )}
          </div>

          {routeStops.length === 0 ? (
            <p className="text-stone-500 font-ui text-sm italic">
              Henüz mekan eklemediniz. Aşağıdan arayıp ekleyin.
            </p>
          ) : (
            <>
              <p className="font-ui text-[11px] text-stone-400 mb-1 shrink-0">
                Sırayı değiştirmek için durakları sürükleyip bırakın.
              </p>
              <div className="space-y-2 overflow-y-auto pr-2 mb-4 flex-grow">
                {routeStops.map((stop, index) => (
                  <div
                    key={`stop-${stop.id}`}
                    draggable
                    onDragStart={(e) => {
                      dragFromIndex.current = index;
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverIndex !== index) setDragOverIndex(index);
                    }}
                    onDragLeave={() => setDragOverIndex(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragFromIndex.current != null) {
                        moveStop(dragFromIndex.current, index);
                      }
                      dragFromIndex.current = null;
                      setDragOverIndex(null);
                    }}
                    onDragEnd={() => {
                      dragFromIndex.current = null;
                      setDragOverIndex(null);
                    }}
                    className={`flex justify-between items-center bg-white p-3 rounded-card shadow-sm border cursor-grab active:cursor-grabbing transition-colors ${
                      dragOverIndex === index
                        ? 'border-amber bg-amber/5'
                        : 'border-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical size={14} className="text-stone-300 shrink-0" />
                      <div className="w-6 h-6 rounded-full bg-sienna text-white flex items-center justify-center font-ui text-xs font-bold shrink-0">
                        {index + 1}
                      </div>
                      <span className="font-ui text-sm font-medium text-stone-800 line-clamp-1">
                        {resolvePlaceName(stop)}
                      </span>
                    </div>
                    <button
                      onClick={() => removeStop(stop.id)}
                      className="text-stone-400 hover:text-rose-rug ml-2 shrink-0"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {routeStops.length > 1 && (
            <div className="shrink-0 pt-2 border-t border-stone-200/50 mt-auto">
              <input
                type="text"
                placeholder="Rota adı (örn: Tarih Turu)"
                value={routeName}
                onChange={(e) => setRouteName(e.target.value)}
                className="w-full bg-white border border-stone-200 py-2 px-3 rounded-card text-sm font-ui mb-3"
              />
              <button
                onClick={handleSaveRoute}
                disabled={isSaving}
                className="w-full bg-sienna text-white py-3 rounded-organic font-ui font-semibold hover:bg-amber transition-all disabled:opacity-50"
              >
                <span className="flex items-center justify-center gap-2">
                  {isSaving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Save size={18} />
                  )}
                  {isSaving ? 'Kaydediliyor...' : 'Rotayı Kaydet'}
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="p-6 flex flex-col flex-grow overflow-hidden max-h-[50vh] md:max-h-none">
          <div className="relative mb-4">
            <input
              type="text"
              placeholder="Mekan ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-stone-200 py-2.5 pl-9 pr-4 rounded-card text-sm font-ui"
            />
            <Search className="absolute left-3 top-3 text-stone-400 w-4 h-4" />
          </div>

          <div className="flex-grow overflow-y-auto pr-2">
            {isLoading ? (
              <div className="flex justify-center p-4">
                <Loader2 className="animate-spin text-sienna" />
              </div>
            ) : (
              safePlaces.map((place) => {
                const isAdded = routeStops.some((stop) => stop.id === place.id);
                return (
                  <div
                    key={`search-${place.id}`}
                    className="flex justify-between items-center p-3 mb-2 bg-white rounded-card border border-stone-100 group"
                  >
                    <div className="pr-2 min-w-0">
                      <h4 className="font-ui text-sm font-medium text-stone-800 line-clamp-1">
                        {resolvePlaceName(place)}
                      </h4>
                      <p className="font-ui text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                        <MapPin size={12} /> {place.sehir || 'İzmir'}
                      </p>
                    </div>
                    <button
                      onClick={() => (isAdded ? removeStop(place.id) : addStop(place))}
                      className={`p-2 rounded-full shrink-0 ${
                        isAdded
                          ? 'bg-turquoise/10 text-turquoise'
                          : 'bg-stone-100 text-stone-500 hover:bg-sienna hover:text-white'
                      }`}
                    >
                      {isAdded ? <Trash2 size={16} /> : <Plus size={16} />}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="h-[60vh] md:h-auto md:flex-grow relative z-0">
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

          {/* Arama sonuçları — Keşfet ile aynı kümeli görünüm */}
          <ClusteredPlaceMarkers
            places={placesOutsideRoute}
            onSelect={(place) => {
              addStop(place);
              toast.success(`${resolvePlaceName(place)} rotaya eklendi.`);
            }}
            actionLabel="+ Rotaya ekle"
          />

          {/* Rota durakları (eklenme sırasıyla numaralı) */}
          {routeStops.map((stop, index) => {
            const latlng = extractLatLng(stop);
            if (!latlng) return null;
            return (
              <Marker key={`order-${stop.id}`} position={latlng} icon={numberedIcon(index + 1)}>
                <Popup>
                  <strong>
                    {index + 1}. {resolvePlaceName(stop)}
                  </strong>
                </Popup>
              </Marker>
            );
          })}

          {routeCoordinates.length > 1 && (
            <Polyline
              positions={routeCoordinates}
              pathOptions={{ color: '#A0522D', weight: 3, dashArray: '8 8', opacity: 0.8 }}
            />
          )}
        </MapContainer>
      </div>
    </div>
  );
};

export default RouteBuilderPage;
