import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../utils/api.js';
import PropertyCard from '../components/PropertyCard.jsx';
import { Search, MapPin, Star, Shield, HeadphonesIcon, CreditCard, ChevronRight, Sparkles, TrendingUp, Award } from 'lucide-react';

const categories = [
  { key: '', label: '全部', icon: '🏠' },
  { key: 'apartment', label: '公寓', icon: '🏢' },
  { key: 'house', label: '独栋', icon: '🏡' },
  { key: 'villa', label: '别墅', icon: '🏰' },
  { key: 'cabin', label: '木屋', icon: '🛖' },
  { key: 'loft', label: 'Loft', icon: '🏗️' },
  { key: 'bungalow', label: '民宿', icon: '🛖' },
  { key: 'treehouse', label: '树屋', icon: '🌲' },
  { key: 'boat', label: '船屋', icon: '⛵' },
];

const cities = [
  { name: '杭州', img: 'https://images.unsplash.com/photo-1599571234909-29ed5d1321d6?w=400', count: 2680 },
  { name: '上海', img: 'https://images.unsplash.com/photo-1538428494232-9c0d8a3ab403?w=400', count: 4120 },
  { name: '厦门', img: 'https://images.unsplash.com/photo-1558005137-d9619a5c539f?w=400', count: 1890 },
  { name: '成都', img: 'https://images.unsplash.com/photo-1590736969955-71cc94901144?w=400', count: 3210 },
  { name: '三亚', img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400', count: 1560 },
  { name: '大理', img: 'https://images.unsplash.com/photo-1580881862483-84a7b0e39a85?w=400', count: 980 },
  { name: '丽江', img: 'https://images.unsplash.com/photo-1573China537601-d8b4b0f1e93a?w=400', count: 1340 },
  { name: '莫干山', img: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?w=400', count: 520 },
];

export default function HomePage() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadProperties();
  }, [selectedType]);

  const loadProperties = async () => {
    setLoading(true);
    try {
      const params = { limit: 12 };
      if (selectedType) params.type = selectedType;
      const data = await api.getProperties(params);
      setProperties(data.data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-orange-50 via-white to-rose-50 overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-10 w-72 h-72 bg-coral/20 rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-20 w-96 h-96 bg-brand-300/20 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-coral/10 rounded-full text-coral text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" /> 超过 10,000+ 精选房源等你探索
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
              发现你的
              <span className="gradient-text"> 理想栖所</span>
            </h1>
            <p className="text-lg sm:text-xl text-gray-500 mb-10 leading-relaxed">
              从城市公寓到山间别墅，每一次入住都是独特体验。<br className="hidden sm:block" />
              栖悦为你精选全国优质民宿，开启美好旅程。
            </p>
            
            {/* Search Box */}
            <form onSubmit={(e) => { e.preventDefault(); const q = e.target.search.value; if (q) navigate(`/search?q=${encodeURIComponent(q)}`); }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center max-w-2xl mx-auto bg-white rounded-2xl shadow-lg shadow-gray-200/50 border border-gray-100 p-2">
              <div className="flex items-center flex-1 px-4 py-2">
                <MapPin className="w-5 h-5 text-gray-400 mr-3 shrink-0" />
                <input name="search" type="text" placeholder="你想去哪里？输入城市或目的地..." className="flex-1 outline-none text-gray-900 placeholder:text-gray-400" />
              </div>
              <button type="submit" className="btn-primary !rounded-xl !px-8 shrink-0 mt-2 sm:mt-0">
                <Search className="w-5 h-5 mr-2 inline" />搜索房源
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Category Tabs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4 relative z-10">
        <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-hide">
          {categories.map(c => (
            <button
              key={c.key}
              onClick={() => setSelectedType(c.key)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl whitespace-nowrap transition-all duration-200 shrink-0 ${
                selectedType === c.key 
                  ? 'bg-gray-900 text-white shadow-lg' 
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-400 hover:shadow-sm'
              }`}
            >
              <span className="text-lg">{c.icon}</span>
              <span className="font-medium text-sm">{c.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Property Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array(8).fill(0).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[4/3] bg-gray-200 rounded-2xl mb-3" />
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : properties.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {properties.map((p, i) => (
              <div key={p.id} className="animate-slide-up" style={{ animationDelay: `${i * 50}ms` }}>
                <PropertyCard property={p} />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-gray-400 text-lg">暂无符合条件的房源</p>
          </div>
        )}
      </section>

      {/* Hot Cities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="section-title">热门城市</h2>
            <p className="text-gray-500 mt-1">探索最受欢迎的旅行目的地</p>
          </div>
          <Link to="/search" className="flex items-center gap-1 text-coral font-medium hover:gap-2 transition-all">
            查看全部 <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {cities.map((city, i) => (
            <button
              key={city.name}
              onClick={() => navigate(`/search?city=${city.name}`)}
              className="group relative aspect-[4/5] rounded-2xl overflow-hidden"
            >
              <img src={city.img} alt={city.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-4 text-left">
                <h3 className="text-white text-xl font-bold">{city.name}</h3>
                <p className="text-white/80 text-sm">{city.count} 套房源</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="bg-gray-50 py-20 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="section-title">为什么选择栖悦</h2>
            <p className="text-gray-500 mt-2">我们致力于为每一位旅客提供最优质的住宿体验</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: Shield, title: '安心保障', desc: '所有房源经过严格审核，实名认证房东，全程保险保障' },
              { icon: Star, title: '品质甄选', desc: '专业团队实地探访，只推荐评分4.5以上的优质房源' },
              { icon: CreditCard, title: '无忧退订', desc: '入住前48小时免费取消，灵活退改，出行更安心' },
              { icon: HeadphonesIcon, title: '24H客服', desc: '专属客服团队全天候在线，随时为您解决入住问题' },
            ].map((item, i) => (
              <div key={i} className="text-center p-6">
                <div className="w-14 h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4">
                  <item.icon className="w-7 h-7 text-coral" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="relative bg-gradient-to-r from-coral to-brand-600 rounded-3xl overflow-hidden p-10 sm:p-16 text-center">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute -top-20 -right-20 w-80 h-80 bg-white rounded-full" />
            <div className="absolute -bottom-10 -left-10 w-60 h-60 bg-white rounded-full" />
          </div>
          <div className="relative">
            <Award className="w-12 h-12 text-white/80 mx-auto mb-4" />
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">成为栖悦房东</h2>
            <p className="text-white/80 text-lg mb-8 max-w-xl mx-auto">
              分享您的闲置空间，获得额外收入。超过 50,000 位房东信赖栖悦平台
            </p>
            <Link to="/login" className="inline-flex items-center gap-2 px-8 py-4 bg-white text-coral rounded-xl font-bold text-lg hover:shadow-xl transition-all hover:-translate-y-0.5">
              <TrendingUp className="w-5 h-5" /> 立即开始赚钱
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-coral to-brand-500 rounded-lg flex items-center justify-center">
                  <MapPin className="w-4 h-4 text-white" />
                </div>
                <span className="text-white font-bold text-lg">栖悦</span>
              </div>
              <p className="text-sm leading-relaxed">发现你的理想栖所<br />让每一次旅行都有家的温暖</p>
            </div>
            {[
              { title: '关于我们', items: ['关于栖悦', '新闻中心', '加入我们', '合作伙伴'] },
              { title: '房东支持', items: ['发布房源', '房东保障', '社区论坛', '运营指南'] },
              { title: '帮助中心', items: ['常见问题', '安全须知', '退款政策', '联系我们'] },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="text-white font-semibold mb-4">{col.title}</h4>
                <ul className="space-y-2">
                  {col.items.map(item => <li key={item}><a href="#" className="text-sm hover:text-white transition-colors">{item}</a></li>)}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-sm">
            <p>© 2024 栖悦 · 精选民宿预订平台. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
