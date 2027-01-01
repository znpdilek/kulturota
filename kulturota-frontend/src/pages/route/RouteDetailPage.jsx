import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowLeft,
  Loader2,
  Calendar,
  MapPin,
  Globe,
  Lock,
  Share2,
  Trash2,
  Heart,
} from 'lucide-react';
import toast from 'react-hot-toast';
import L from 'leaflet';
import { routeService, routeLikeService } from '../../services/routeService';
import { useAuthStore } from '../../store/authStore';
import {
  TILE_URL,
  TILE_ATTRIBUTION,
  extractLatLng,
  resolvePlaceName,
} from '../../constants/map';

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

const RouteDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: routeData, isLoading: isRouteLoading } = useQuery({
    queryKey: ['routeDetail', id],
    queryFn: () => routeService.detail(id),
  });

  const { data: stopsData, isLoading: isStopsLoading } = useQuery({
    queryKey: ['routeStops', id],
    queryFn: () => routeService.getStops(id),
  });

  const route = routeData?.data;
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const currentUser = useAuthStore((s) => s.user);
  const isOwner = !!currentUser?.id && route?.owner_id === currentUser.id;

  // Beğeni durumu (sadece girişli kullanıcı için sorgulanır)
  const { data: likeData } = useQuery({
    queryKey: ['routeLike', id],
    queryFn: () => routeLikeService.status(id),
    enabled: isAuthenticated && !!route?.is_public,
  });
  const liked = likeData?.data?.liked || false;
  const likeCount = likeData?.data?.like_count ?? null;

  const toggleLike = async () => {
    if (!isAuthenticated) {
      toast.error('Beğenmek için giriş yapın.');
      return;
    }
    try {
      if (liked) await routeLikeService.unlike(id);
      else await routeLikeService.like(id);
      queryClient.invalidateQueries({ queryKey: ['routeLike', id] });
    } catch {
      toast.error('İşlem başarısız.');
    }
  };

  let stops = [];
  if (stopsData?.data) {
    stops = Array.isArray(stopsData.data)
      ? stopsData.data
      : Array.isArray(stopsData.data.items)
      ? stopsData.data.items
      : [];
  }

  const stopLatLngs = stops
    .map((stop) => extractLatLng(stop.place || stop))
    .filter(Boolean);

  const mapCenter = stopLatLngs.length > 0 ? stopLatLngs[0] : [38.4237, 27.1428];

  if (isRouteLoading || isStopsLoading) {
    return (
      <div className="flex h-[calc(100vh-5rem)] items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-sienna" />
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row md:h-[calc(100vh-5rem)] bg-stone-100">
      {/* Sol Panel */}
      <div className="w-full md:w-[400px] bg-cream border-r border-stone-200 flex flex-col shadow-map-control z-20 shrink-0">
        <div className="p-6 border-b border-stone-200 bg-sand/30">
          <Link
            to={isOwner ? '/rotalarim' : '/rotalar'}
            className="inline-flex items-center gap-2 text-stone-500 hover:text-sienna mb-4 transition-colors font-ui text-sm"
          >
            <ArrowLeft size={16} /> {isOwner ? 'Rotalarıma Dön' : 'Rota Keşfine Dön'}
          </Link>
          <h2 className="font-display text-3xl text-sienna mb-2">
            {route?.title || 'İsimsiz Rota'}
          </h2>

          <div className="space-y-2 mt-4">
            <div className="flex items-center gap-2 text-sm font-ui text-stone-600">
              <MapPin size={16} className="text-turquoise" />
              <span>{stops.length} Mekan (Durak)</span>
            </div>
            {route?.created_at && (
              <div className="flex items-center gap-2 text-sm font-ui text-stone-600">
                <Calendar size={16} className="text-amber" />
                <span>{new Date(route.created_at).toLocaleDateString('tr-TR')}</span>
              </div>
            )}
          </div>

          {/* Beğeni — halka açık rotalarda */}
          {route?.is_public && (
            <button
              onClick={toggleLike}
              className={`mt-4 flex items-center gap-1.5 px-3 py-1.5 rounded-card font-ui text-xs border transition-all ${
                liked
                  ? 'bg-rose-rug/10 text-rose-rug border-rose-rug/30'
                  : 'bg-white text-stone-600 border-stone-200 hover:border-rose-rug'
              }`}
            >
              <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
              {liked ? 'Beğenildi' : 'Beğen'}
              {likeCount != null && ` · ${likeCount}`}
            </button>
          )}

          {/* Paylaşım + silme — yalnızca rota sahibi */}
          {isOwner && (
            <div className="flex flex-wrap gap-2 mt-4">
              <button
                onClick={async () => {
                  try {
                    await routeService.update(id, { is_public: !route?.is_public });
                    queryClient.invalidateQueries({ queryKey: ['routeDetail', id] });
                    queryClient.invalidateQueries({ queryKey: ['myRoutes'] });
                    toast.success(
                      route?.is_public ? 'Rota gizlendi.' : 'Rota herkese açık yapıldı!'
                    );
                  } catch {
                    toast.error('Güncellenemedi.');
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-card font-ui text-xs border transition-all ${
                  route?.is_public
                    ? 'bg-turquoise/10 text-turquoise border-turquoise/30'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-amber'
                }`}
              >
                {route?.is_public ? <Globe size={14} /> : <Lock size={14} />}
                {route?.is_public ? 'Herkese Açık' : 'Gizli'}
              </button>

              {route?.is_public && (
                <button
                  onClick={() => {
                    navigator.clipboard
                      .writeText(window.location.href)
                      .then(() => toast.success('Rota bağlantısı kopyalandı!'))
                      .catch(() => toast.error('Bağlantı kopyalanamadı.'));
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-card font-ui text-xs border bg-white text-stone-600 border-stone-200 hover:border-amber transition-all"
                >
                  <Share2 size={14} /> Bağlantıyı Kopyala
                </button>
              )}

              <button
                onClick={async () => {
                  const ok = window.confirm('Bu rota kalıcı olarak silinsin mi?');
                  if (!ok) return;
                  try {
                    await routeService.remove(id);
                    toast.success('Rota silindi.');
                    queryClient.invalidateQueries({ queryKey: ['myRoutes'] });
                    navigate('/rotalarim');
                  } catch {
                    toast.error('Rota silinemedi.');
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-card font-ui text-xs border bg-white text-rose-rug border-stone-200 hover:border-rose-rug transition-all ml-auto"
              >
                <Trash2 size={14} /> Sil
              </button>
            </div>
          )}
        </div>

        {/* Durak Listesi */}
        <div className="p-6 flex flex-col flex-grow overflow-hidden">
          <h3 className="font-ui font-semibold text-stone-700 mb-4">Rota Güzergahı</h3>

          <div className="flex-grow overflow-y-auto pr-2 space-y-3 scrollbar-hide">
            {stops.length === 0 ? (
              <p className="text-sm font-ui text-stone-500 italic">
                Bu rotada henüz mekan yok.
              </p>
            ) : (
              stops.map((stop, index) => {
                const place = stop.place || stop;
                const placeName = resolvePlaceName(place);
                return (
                  <div
                    key={stop.id || index}
                    className="flex items-center p-3 bg-white rounded-card border border-stone-100 shadow-sm"
                  >
                    <div className="w-8 h-8 rounded-full bg-sienna text-white flex items-center justify-center font-ui text-sm font-bold shrink-0 mr-3 shadow-md">
                      {index + 1}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-ui text-sm font-medium text-stone-800 line-clamp-1">
                        {placeName}
                      </h4>
                      <p className="font-ui text-xs text-stone-500 mt-0.5">
                        {place.sehir || place.city || 'İzmir'}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Harita */}
      <div className="h-[60vh] md:h-auto md:flex-grow relative z-0">
        <MapContainer center={mapCenter} zoom={11} className="w-full h-full" zoomControl={false}>
          <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />

          {stops.map((stop, index) => {
            const place = stop.place || stop;
            const latlng = extractLatLng(place);
            if (!latlng) return null;
            return (
              <Marker
                key={`detail-marker-${index}`}
                position={latlng}
                icon={numberedIcon(index + 1)}
              >
                <Popup className="font-ui text-sm">
                  <strong>
                    {index + 1}. {resolvePlaceName(place)}
                  </strong>
                </Popup>
              </Marker>
            );
          })}

          {stopLatLngs.length > 1 && (
            <Polyline
              positions={stopLatLngs}
              pathOptions={{ color: '#A0522D', weight: 3, dashArray: '8 8', opacity: 0.8 }}
            />
          )}
        </MapContainer>
      </div>
    </div>
  );
};

export default RouteDetailPage;
