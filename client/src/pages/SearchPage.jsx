import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../utils/api.js';
import PropertyCard from '../components/PropertyCard.jsx';
import { SlidersHorizontal, X, MapPin } from 'lucide-react';

const typeOptions = [
  { value: '', label: '全部类型' },
  { value: 'apartment', label: '公寓' },
  { value: 'house', label: '独栋' },
  { value: 'villa', label: '别墅' },
  { value: 'cabin', label: '木屋' },
  { value: 'loft', label: 'Loft' },
  { value: 'bungalow', label: '民宿' },
];

const sortOptions = [
  { value: '', label: '默认排序' },
  { value: 'price_asc', label: '价格从低到高' },
  { value: 'price_desc', label: '价格从高到低' },
  { value: 'rating', label: '好评优先' },
  { value: 'popular', label: '人气最高' },
];

const priceRanges = [
  { min: '', max: '', label: '不限' },
  { min: 0, max: 300, label: '¥300以下' },
  { min: 300, max: 500, label: '¥300-500' },
  { min: 500, max: 1000, label: '¥500-1000' },
  { min: 1000, max: 2000, label: '¥1000-2000' },
  { min: 2000, max: '', label: '¥2000以上' },
];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  
  const [filters, setFilters] = useState({
    search: searchParams.get('q') || '',
    city: searchParams.get('city') || '',
    type: searchParams.get('type') || '',
    sort: searchParams.get('sort') || '',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
    guests: searchParams.get('guests') || '',
    bedrooms: searchParams.get('bedrooms') || '',
  });

  useEffect(() => { loadProperties(); }, [page, filters.type, filters.sort]);

  const loadProperties = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 12 };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const data = await api.getProperties(params);
      setProperties(data.data);
      setTotal(data.total);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadProperties();
  };

  const clearFilters = () => {
    setFilters({ search: '', city: '', type: '', sort: '', min_price: '', max_price: '', guests: '', bedrooms: '' });
    setPage(1);
  };

  const hasActiveFilters = Object.values(filters).some(v => v);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {filters.search ? `"${filters.search}" 的搜索结果` : filters.city ? `${filters.city}的房源` : '全部房源'}
          </h1>
          <p className="text-gray-500 mt-1">共 {total} 套房源</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowFilters(!showFilters)} className="btn-secondary !py-2.5 text-sm gap-2">
            <SlidersHorizontal className="w-4 h-4" /> 筛选
          </button>
          <select value={filters.sort} onChange={e => setFilters({...filters, sort: e.target.value})} className="input-field !w-auto !py-2.5 text-sm">
            {sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6 animate-slide-up">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">关键词</label>
              <input type="text" value={filters.search} onChange={e => setFilters({...filters, search: e.target.value})}
                placeholder="搜索房源名称..." className="input-field text-sm" />
            </div>
            {/* City */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">城市</label>
              <input type="text" value={filters.city} onChange={e => setFilters({...filters, city: e.target.value})}
                placeholder="输入城市名..." className="input-field text-sm" />
            </div>
            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">房源类型</label>
              <select value={filters.type} onChange={e => setFilters({...filters, type: e.target.value})} className="input-field text-sm">
                {typeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            {/* Guests */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">入住人数</label>
              <select value={filters.guests} onChange={e => setFilters({...filters, guests: e.target.value})} className="input-field text-sm">
                <option value="">不限</option>
                {[1,2,3,4,5,6,8,10].map(n => <option key={n} value={n}>{n}人及以上</option>)}
              </select>
            </div>
            {/* Price Range */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">价格区间</label>
              <div className="flex flex-wrap gap-2">
                {priceRanges.map((r, i) => (
                  <button key={i} onClick={() => setFilters({...filters, min_price: r.min, max_price: r.max})}
                    className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${
                      filters.min_price == r.min && filters.max_price == r.max ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 hover:border-gray-400'
                    }`}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            {/* Bedrooms */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">卧室数</label>
              <select value={filters.bedrooms} onChange={e => setFilters({...filters, bedrooms: e.target.value})} className="input-field text-sm">
                <option value="">不限</option>
                {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}间及以上</option>)}
              </select>
            </div>
            {/* Actions */}
            <div className="flex items-end gap-2">
              <button onClick={() => { setPage(1); loadProperties(); }} className="btn-primary !py-2.5 text-sm flex-1">应用筛选</button>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="btn-ghost text-sm text-red-500">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Results */}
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
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {properties.map((p, i) => (
              <div key={p.id} className="animate-slide-up" style={{ animationDelay: `${i * 40}ms` }}>
                <PropertyCard property={p} />
              </div>
            ))}
          </div>
          {/* Pagination */}
          {total > 12 && (
            <div className="flex justify-center gap-2 mt-10">
              {Array.from({ length: Math.ceil(total / 12) }, (_, i) => (
                <button key={i} onClick={() => setPage(i + 1)}
                  className={`w-10 h-10 rounded-xl font-medium transition-all ${page === i + 1 ? 'bg-coral text-white' : 'bg-white border border-gray-200 hover:border-gray-400'}`}>
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-20">
          <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">没有找到符合条件的房源</p>
          <button onClick={clearFilters} className="btn-secondary mt-4 text-sm">清除筛选条件</button>
        </div>
      )}
    </div>
  );
}
