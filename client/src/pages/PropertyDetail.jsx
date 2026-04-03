import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../utils/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import PropertyCard from '../components/PropertyCard.jsx';
import { Star, Heart, Share2, MapPin, Users, Bed, Bath, Clock, Shield, Wifi, Car, Coffee, Tv, Wind, Flame, ChevronLeft, ChevronRight, Check, MessageCircle, Tag, AlertCircle } from 'lucide-react';

const amenityIcons = { WiFi: Wifi, '停车位': Car, '厨房': Coffee, '投影仪': Tv, '空调': Wind, '壁炉': Flame };

export default function PropertyDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imgIdx, setImgIdx] = useState(0);
  const [showAllImgs, setShowAllImgs] = useState(false);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [liked, setLiked] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponInfo, setCouponInfo] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [availLoading, setAvailLoading] = useState(false);

  useEffect(() => { loadProperty(); }, [id]);

  useEffect(() => {
    if (checkIn && checkOut && property) {
      checkDateAvailability();
    } else {
      setAvailability(null);
    }
  }, [checkIn, checkOut]);

  const loadProperty = async () => {
    setLoading(true);
    try {
      const data = await api.getProperty(id);
      setProperty(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const checkDateAvailability = async () => {
    setAvailLoading(true);
    try {
      const data = await api.checkAvailability(id, checkIn, checkOut);
      setAvailability(data);
    } catch { setAvailability(null); }
    setAvailLoading(false);
  };

  const handleValidateCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponError('');
    try {
      const data = await api.validateCoupon(couponCode.trim().toUpperCase(), totalPrice);
      setCouponInfo(data);
    } catch (e) {
      setCouponError(e.message);
      setCouponInfo(null);
    }
    setCouponLoading(false);
  };

  const handleBook = async () => {
    if (!user) { navigate('/login'); return; }
    if (!checkIn || !checkOut) { alert('请选择入住和退房日期'); return; }
    if (availability && !availability.available) { alert(availability.reason); return; }
    setBookingLoading(true);
    try {
      const booking = await api.createBooking({ property_id: property.id, check_in: checkIn, check_out: checkOut, guests });
      if (couponInfo) {
        try { await api.applyCoupon(couponCode.trim().toUpperCase(), booking.id); } catch {}
      }
      alert('预订成功！');
      navigate('/dashboard');
    } catch (e) { alert(e.message); }
    setBookingLoading(false);
  };

  if (loading) return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-gray-200 rounded w-1/2" />
        <div className="aspect-[16/9] bg-gray-200 rounded-2xl" />
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2 space-y-3"><div className="h-4 bg-gray-200 rounded" /><div className="h-4 bg-gray-200 rounded w-3/4" /></div>
          <div className="h-64 bg-gray-200 rounded-2xl" />
        </div>
      </div>
    </div>
  );

  if (!property) return <div className="text-center py-20 text-gray-400">房源不存在</div>;

  let images = [];
  try { images = typeof property.images === 'string' ? JSON.parse(property.images) : property.images || []; } catch(e) {}
  if (!images.length) images = [property.cover_image].filter(Boolean);
  if (!images.length) images = ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800'];

  let amenities = [];
  try { amenities = typeof property.amenities === 'string' ? JSON.parse(property.amenities) : property.amenities || []; } catch(e) {}
  
  let tags = [];
  try { tags = typeof property.tags === 'string' ? JSON.parse(property.tags) : property.tags || []; } catch(e) {}

  const nights = checkIn && checkOut ? Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000*60*60*24)) : 0;
  const totalPrice = nights * property.price;
  const serviceFee = Math.round(totalPrice * 0.06);
  const cleaningFee = Math.round(property.price * 0.3);
  const discount = couponInfo?.discount || 0;
  const finalPrice = Math.max(0, totalPrice + serviceFee + (nights > 0 ? cleaningFee : 0) - discount);

  const typeLabels = { apartment:'公寓', house:'独栋', villa:'别墅', cabin:'木屋', loft:'Loft', bungalow:'民宿', treehouse:'树屋', boat:'船屋' };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{property.title}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-500">
            {property.rating_avg > 0 && (
              <span className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <strong className="text-gray-900">{Number(property.rating_avg).toFixed(1)}</strong>
                ({property.rating_count}条评价)
              </span>
            )}
            <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{property.city}{property.district ? ` · ${property.district}` : ''}</span>
            <span className="badge-blue">{typeLabels[property.type] || property.type}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-ghost gap-2 text-sm"><Share2 className="w-4 h-4" /> 分享</button>
          <button onClick={() => setLiked(!liked)} className={`btn-ghost gap-2 text-sm ${liked ? 'text-coral' : ''}`}>
            <Heart className={`w-4 h-4 ${liked ? 'fill-coral' : ''}`} /> {liked ? '已收藏' : '收藏'}
          </button>
        </div>
      </div>

      {/* Image Gallery */}
      <div className="image-grid grid-cols-1 sm:grid-cols-4 sm:grid-rows-2 h-[300px] sm:h-[450px] mb-8">
        <div className="sm:col-span-2 sm:row-span-2 relative cursor-pointer" onClick={() => setShowAllImgs(true)}>
          <img src={images[0]} alt="" className="w-full h-full object-cover" />
        </div>
        {images.slice(1, 5).map((img, i) => (
          <div key={i} className="hidden sm:block relative cursor-pointer" onClick={() => { setImgIdx(i+1); setShowAllImgs(true); }}>
            <img src={img} alt="" className="w-full h-full object-cover" />
          </div>
        ))}
        {images.length > 5 && (
          <button onClick={() => setShowAllImgs(true)} className="hidden sm:flex items-center justify-center bg-black/30 text-white font-medium text-sm hover:bg-black/40 transition-colors">
            查看全部 {images.length} 张照片
          </button>
        )}
      </div>

      {/* Full Image Modal */}
      {showAllImgs && (
        <div className="fixed inset-0 bg-black z-50 flex items-center justify-center" onClick={() => setShowAllImgs(false)}>
          <button onClick={(e) => { e.stopPropagation(); setShowAllImgs(false); }} className="absolute top-4 left-4 text-white p-2 hover:bg-white/10 rounded-full">
            关闭
          </button>
          <img src={images[imgIdx]} alt="" className="max-w-full max-h-[80vh] object-contain" onClick={e => e.stopPropagation()} />
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
            <button onClick={(e) => { e.stopPropagation(); setImgIdx(Math.max(0, imgIdx-1)); }} className="p-2 bg-white/20 rounded-full text-white hover:bg-white/30"><ChevronLeft className="w-5 h-5" /></button>
            <span className="text-white py-2 px-3">{imgIdx + 1} / {images.length}</span>
            <button onClick={(e) => { e.stopPropagation(); setImgIdx(Math.min(images.length-1, imgIdx+1)); }} className="p-2 bg-white/20 rounded-full text-white hover:bg-white/30"><ChevronRight className="w-5 h-5" /></button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left: Details */}
        <div className="lg:col-span-2 space-y-8">
          {/* Host Info */}
          <div className="flex items-center justify-between pb-6 border-b border-gray-100">
            <div>
              <h2 className="text-xl font-bold">{typeLabels[property.type]} · {property.area_sqm}㎡</h2>
              <div className="flex items-center gap-4 mt-2 text-gray-600">
                <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {property.max_guests}位房客</span>
                <span className="flex items-center gap-1"><Bed className="w-4 h-4" /> {property.bedrooms}间卧室 · {property.beds}张床</span>
                <span className="flex items-center gap-1"><Bath className="w-4 h-4" /> {property.bathrooms}间卫生间</span>
              </div>
            </div>
            <div className="text-right">
              <div className="w-12 h-12 bg-gradient-to-br from-coral to-brand-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                {property.host_name?.[0] || '?'}
              </div>
              <p className="text-sm text-gray-600 mt-1">{property.host_name}</p>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-lg font-bold mb-3">房源介绍</h3>
            <p className="text-gray-600 leading-relaxed whitespace-pre-line">{property.description}</p>
          </div>

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map(t => <span key={t} className="px-3 py-1.5 bg-gray-100 rounded-full text-sm text-gray-700">{t}</span>)}
            </div>
          )}

          {/* Amenities */}
          <div>
            <h3 className="text-lg font-bold mb-4">房源设施</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {amenities.map(a => {
                const Icon = amenityIcons[a] || Check;
                return (
                  <div key={a} className="flex items-center gap-3 text-gray-700">
                    <Icon className="w-5 h-5 text-gray-400" />
                    <span className="text-sm">{a}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Check-in/out */}
          <div className="bg-gray-50 rounded-2xl p-6">
            <h3 className="text-lg font-bold mb-4">入住须知</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-gray-500">入住时间</span><p className="font-medium mt-1">{property.check_in_time} 后</p></div>
              <div><span className="text-gray-500">退房时间</span><p className="font-medium mt-1">{property.check_out_time} 前</p></div>
              <div><span className="text-gray-500">最少入住</span><p className="font-medium mt-1">{property.min_nights}晚</p></div>
              <div><span className="text-gray-500">最多入住</span><p className="font-medium mt-1">{property.max_nights}晚</p></div>
            </div>
          </div>

          {/* Reviews */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                房客评价 {property.rating_avg > 0 && (
                  <span className="text-amber-500 ml-1">
                    <Star className="w-5 h-5 inline fill-amber-400" /> {Number(property.rating_avg).toFixed(1)}
                  </span>
                )}
              </h3>
            </div>
            {property.reviews?.length > 0 ? (
              <div className="space-y-6">
                {property.reviews.slice(0, showReviews ? undefined : 3).map(r => (
                  <div key={r.id} className="pb-6 border-b border-gray-100 last:border-0">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center font-medium text-gray-600">
                        {r.is_anonymous ? '匿' : (r.username?.[0] || '?')}
                      </div>
                      <div>
                        <p className="font-medium">{r.is_anonymous ? '匿名用户' : r.username}</p>
                        <p className="text-sm text-gray-400">{r.created_at}</p>
                      </div>
                      <div className="ml-auto flex items-center gap-0.5">
                        {Array(5).fill(0).map((_, i) => <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />)}
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm leading-relaxed">{r.content}</p>
                    {r.host_reply && (
                      <div className="mt-3 ml-6 p-3 bg-gray-50 rounded-xl">
                        <p className="text-sm font-medium text-gray-700">房东回复</p>
                        <p className="text-sm text-gray-600 mt-1">{r.host_reply}</p>
                      </div>
                    )}
                  </div>
                ))}
                {property.reviews.length > 3 && (
                  <button onClick={() => setShowReviews(!showReviews)} className="btn-secondary text-sm w-full">
                    {showReviews ? '收起' : `查看全部 ${property.reviews.length} 条评价`}
                  </button>
                )}
              </div>
            ) : (
              <p className="text-gray-400 text-center py-8">暂无评价</p>
            )}
          </div>
        </div>

        {/* Right: Booking Card */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 bg-white rounded-2xl border border-gray-200 shadow-lg p-6">
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-3xl font-bold">¥{property.price}</span>
              <span className="text-gray-500">/晚</span>
              {property.original_price > property.price && (
                <span className="text-sm text-gray-400 line-through ml-2">¥{property.original_price}</span>
              )}
            </div>

            {/* Date inputs */}
            <div className="border border-gray-200 rounded-xl overflow-hidden mb-4">
              <div className="grid grid-cols-2">
                <div className="p-3 border-r border-gray-200">
                  <label className="text-xs font-semibold text-gray-500 uppercase">入住</label>
                  <input type="date" value={checkIn} onChange={e => { setCheckIn(e.target.value); setCouponInfo(null); setCouponError(''); }} min={today} className="w-full text-sm outline-none mt-1" />
                </div>
                <div className="p-3">
                  <label className="text-xs font-semibold text-gray-500 uppercase">退房</label>
                  <input type="date" value={checkOut} onChange={e => { setCheckOut(e.target.value); setCouponInfo(null); setCouponError(''); }} min={checkIn || today} className="w-full text-sm outline-none mt-1" />
                </div>
              </div>
              <div className="p-3 border-t border-gray-200">
                <label className="text-xs font-semibold text-gray-500 uppercase">房客</label>
                <select value={guests} onChange={e => setGuests(Number(e.target.value))} className="w-full text-sm outline-none mt-1 bg-transparent">
                  {Array(property.max_guests).fill(0).map((_, i) => <option key={i+1} value={i+1}>{i+1}位房客</option>)}
                </select>
              </div>
            </div>

            {/* Availability check result */}
            {availability && !availability.available && (
              <div className="flex items-center gap-2 p-3 bg-red-50 rounded-xl text-red-600 text-sm mb-4">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {availability.reason}
              </div>
            )}
            {availability && availability.available && (
              <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl text-emerald-600 text-sm mb-4">
                <Check className="w-4 h-4 shrink-0" />
                所选日期可以预订
              </div>
            )}

            {/* Coupon input */}
            {nights > 0 && (
              <div className="mb-4">
                <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1"><Tag className="w-3 h-3" /> 优惠券</label>
                <div className="flex gap-2 mt-1.5">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponError(''); setCouponInfo(null); }}
                    placeholder="输入优惠码"
                    className="flex-1 input-field !py-2 text-sm"
                  />
                  <button onClick={handleValidateCoupon} disabled={couponLoading || !couponCode.trim()} className="btn-secondary !py-2 !px-4 text-sm shrink-0">
                    {couponLoading ? '验证中...' : '使用'}
                  </button>
                </div>
                {couponError && <p className="text-xs text-red-500 mt-1">{couponError}</p>}
                {couponInfo && (
                  <div className="flex items-center gap-2 p-2 bg-emerald-50 rounded-lg text-emerald-600 text-xs mt-1.5">
                    <Check className="w-3.5 h-3.5" />
                    {couponInfo.name} - 已优惠 ¥{couponInfo.discount}
                  </div>
                )}
              </div>
            )}

            {/* Price breakdown */}
            {nights > 0 && (
              <div className="space-y-3 text-sm mb-4">
                <div className="flex justify-between"><span className="text-gray-600">¥{property.price} × {nights}晚</span><span>¥{totalPrice}</span></div>
                <div className="flex justify-between"><span className="text-gray-600">服务费</span><span>¥{serviceFee}</span></div>
                <div className="flex justify-between"><span className="text-gray-600">清洁费</span><span>¥{cleaningFee}</span></div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600"><span>优惠券</span><span>-¥{discount}</span></div>
                )}
                <div className="border-t border-gray-200 pt-3 flex justify-between font-bold text-base">
                  <span>总计</span><span>¥{finalPrice}</span>
                </div>
              </div>
            )}

            <button
              onClick={handleBook}
              disabled={bookingLoading || (availability && !availability.available)}
              className="btn-primary w-full text-lg disabled:opacity-50"
            >
              {bookingLoading ? '预订中...' : property.instant_book ? '立即预订' : '申请预订'}
            </button>

            {property.instant_book ? (
              <p className="text-center text-sm text-gray-500 mt-3 flex items-center justify-center gap-1">
                <Flame className="w-4 h-4 text-coral" /> 支持闪订 · 即时确认
              </p>
            ) : (
              <p className="text-center text-sm text-gray-500 mt-3">预订需房东确认</p>
            )}

            {/* Contact host */}
            <button className="btn-secondary w-full mt-3 text-sm gap-2" onClick={() => { if (!user) navigate('/login'); else navigate('/messages'); }}>
              <MessageCircle className="w-4 h-4" /> 联系房东
            </button>

            {/* Trust badges */}
            <div className="mt-6 pt-6 border-t border-gray-100 space-y-3">
              <div className="flex items-center gap-3 text-sm text-gray-500">
                <Shield className="w-4 h-4 text-emerald-500" /> 平台保障 · 安心入住
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-500">
                <Clock className="w-4 h-4 text-blue-500" /> 入住前48小时免费取消
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Nearby */}
      {property.nearby?.length > 0 && (
        <section className="mt-16">
          <h3 className="section-title mb-6">附近房源推荐</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {property.nearby.map(p => <PropertyCard key={p.id} property={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
