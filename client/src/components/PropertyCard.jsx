import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Heart, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../utils/api.js';

const typeLabels = { apartment:'公寓', house:'独栋', villa:'别墅', cabin:'木屋', loft:'Loft', bungalow:'民宿', treehouse:'树屋', boat:'船屋', camping:'露营', resort:'度假村' };

export default function PropertyCard({ property: p }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  
  let images = [];
  try { images = typeof p.images === 'string' ? JSON.parse(p.images) : p.images || []; } catch(e) {}
  if (!images.length && p.cover_image) images = [p.cover_image];
  if (!images.length) images = ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800'];

  const toggleFav = async (e) => {
    e.preventDefault();
    if (!user) return;
    setLiked(!liked);
    try { await api.toggleFavorite(p.id); } catch(e) { setLiked(liked); }
  };

  return (
    <Link to={`/property/${p.id}`} className="group block">
      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100 mb-3">
        <img
          src={images[imgIdx] || images[0]}
          alt={p.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        {/* Image dots */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {images.slice(0, 5).map((_, i) => (
              <button
                key={i}
                onClick={(e) => { e.preventDefault(); setImgIdx(i); }}
                className={`w-1.5 h-1.5 rounded-full transition-all ${i === imgIdx ? 'bg-white w-3' : 'bg-white/60'}`}
              />
            ))}
          </div>
        )}
        {/* Favorite button */}
        <button onClick={toggleFav} className="absolute top-3 right-3 p-2 hover:scale-110 transition-transform">
          <Heart className={`w-5 h-5 ${liked ? 'fill-coral text-coral' : 'text-white drop-shadow-lg'}`} />
        </button>
        {/* Tags */}
        {p.instant_book === 1 && (
          <span className="absolute top-3 left-3 badge bg-white/90 text-gray-800 text-xs font-semibold backdrop-blur-sm">
            闪订
          </span>
        )}
      </div>
      
      <div className="space-y-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-gray-900 line-clamp-1 group-hover:text-coral transition-colors">{p.title}</h3>
          {p.rating_avg > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="text-sm font-medium">{Number(p.rating_avg).toFixed(1)}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1 text-gray-500 text-sm">
          <MapPin className="w-3.5 h-3.5" />
          <span>{p.city}{p.district ? ` · ${p.district}` : ''}</span>
        </div>
        <div className="flex items-baseline gap-1 pt-1">
          <span className="text-lg font-bold text-gray-900">¥{p.price}</span>
          <span className="text-sm text-gray-500">/晚</span>
          {p.original_price > p.price && (
            <span className="text-sm text-gray-400 line-through ml-1">¥{p.original_price}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
