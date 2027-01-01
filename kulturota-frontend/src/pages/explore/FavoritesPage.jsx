import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { favoriteService } from '../../services/routeService';
import PlaceCard from '../../components/place/PlaceCard';

const FavoritesPage = () => {
  const queryClient = useQueryClient();

  const { data: response, isLoading, isError } = useQuery({
    queryKey: ['myFavorites'],
    queryFn: () => favoriteService.list(),
  });

  const favorites = response?.data?.items || [];

  const handleRemove = async (e, place) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await favoriteService.remove(place.id);
      toast.success('Favorilerden çıkarıldı.');
      queryClient.invalidateQueries({ queryKey: ['myFavorites'] });
    } catch {
      toast.error('Çıkarılamadı, tekrar deneyin.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-stone-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="font-display text-4xl text-sienna mb-2 flex items-center gap-3">
            <Heart className="text-rose-rug" /> Favorilerim
          </h1>
          <p className="font-ui text-stone-600">
            Beğendiğiniz mekanlar burada; karta tıklayarak detayına gidebilirsiniz.
          </p>
        </div>

        {isLoading && (
          <div className="flex justify-center items-center py-20 text-sienna">
            <Loader2 className="w-10 h-10 animate-spin" />
          </div>
        )}

        {isError && (
          <div className="bg-rose-rug/10 border border-rose-rug text-rose-rug p-4 rounded-card font-ui text-center">
            Favorileriniz yüklenirken bir sorun oluştu.
          </div>
        )}

        {!isLoading && !isError && favorites.length === 0 && (
          <div className="bg-white p-12 rounded-organic shadow-sm border border-stone-200 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-rose-rug/10 rounded-full flex items-center justify-center text-rose-rug mb-4">
              <Heart size={32} />
            </div>
            <h3 className="font-ui text-lg font-semibold text-stone-800 mb-2">
              Henüz favori mekanınız yok
            </h3>
            <p className="font-ui text-stone-500 max-w-md mb-4">
              Keşfet sayfasında beğendiğiniz mekanların detayına girip kalbe
              tıklayarak buraya ekleyebilirsiniz.
            </p>
            <Link
              to="/kesfet"
              className="bg-sienna text-white px-6 py-2.5 rounded-organic font-ui font-semibold hover:bg-amber transition-all"
            >
              Keşfete Başla
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {favorites.map((place) => (
            <Link
              key={place.id}
              to={`/mekanlar/${place.id}`}
              className="relative block focus:outline-none focus:ring-2 focus:ring-amber/30 rounded-card"
            >
              <PlaceCard place={place} />
              <button
                onClick={(e) => handleRemove(e, place)}
                title="Favorilerden çıkar"
                className="absolute top-2 right-2 bg-white/90 hover:bg-white text-stone-400 hover:text-rose-rug p-1.5 rounded-full shadow-sm transition-colors"
              >
                <X size={15} />
              </button>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FavoritesPage;
