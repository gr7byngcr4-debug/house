import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api.js';
import { Home, MapPin, Users, Bed, Bath, Maximize, DollarSign, Clock, Camera, Plus, X, ArrowLeft, Check, Sparkles } from 'lucide-react';

const typeOptions = [
  { value: 'apartment', label: '公寓', icon: '🏢', desc: '城市中的温馨居所' },
  { value: 'house', label: '独栋', icon: '🏡', desc: '独享私密空间' },
  { value: 'villa', label: '别墅', icon: '🏰', desc: '豪华度假体验' },
  { value: 'cabin', label: '木屋', icon: '🛖', desc: '山林中的小屋' },
  { value: 'loft', label: 'Loft', icon: '🏗️', desc: '时尚工业风空间' },
  { value: 'bungalow', label: '民宿', icon: '🛖', desc: '当地特色住宿' },
];

const amenityOptions = ['WiFi','空调','洗衣机','冰箱','厨房','电视','投影仪','浴缸','停车位','游泳池','健身房','花园','BBQ','壁炉','智能门锁','吹风机','熨斗','烘干机','咖啡机','音响'];

export default function CreateProperty() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', type: 'apartment', city: '', district: '', address: '',
    price: '', original_price: '', max_guests: 2, bedrooms: 1, beds: 1, bathrooms: 1, area_sqm: '',
    amenities: [], cover_image: '', images: [], instant_book: false,
    check_in_time: '14:00', check_out_time: '12:00', min_nights: 1, max_nights: 30, tags: [],
  });

  const update = (key, val) => setForm({ ...form, [key]: val });
  const toggleAmenity = (a) => {
    const arr = form.amenities.includes(a) ? form.amenities.filter(x => x !== a) : [...form.amenities, a];
    update('amenities', arr);
  };

  const coverOptions = [
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800',
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800',
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800',
    'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800',
    'https://images.unsplash.com/photo-1587061949409-02df41d5e562?w=800',
    'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800',
  ];

  const handleSubmit = async () => {
    if (!form.title || !form.city || !form.price) { alert('请填写必填信息'); return; }
    setLoading(true);
    try {
      const data = { ...form, price: Number(form.price), original_price: Number(form.original_price) || Number(form.price) * 1.3, area_sqm: Number(form.area_sqm) || 0, cover_image: form.cover_image || coverOptions[0], images: form.images.length ? form.images : coverOptions.slice(0, 3) };
      const result = await api.createProperty(data);
      alert('房源发布成功！');
      navigate('/host?tab=properties');
    } catch (e) { alert(e.message); }
    setLoading(false);
  };

  const steps = [
    { num: 1, label: '基本信息' },
    { num: 2, label: '房源详情' },
    { num: 3, label: '设施与照片' },
    { num: 4, label: '价格规则' },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6">
        <ArrowLeft className="w-4 h-4" /> 返回
      </button>

      <div className="mb-8">
        <h1 className="text-2xl font-bold flex items-center gap-2"><Sparkles className="w-6 h-6 text-coral" /> 发布新房源</h1>
        <p className="text-gray-500 mt-1">填写房源信息，开始接单赚钱</p>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-10">
        {steps.map((s, i) => (
          <div key={s.num} className="flex items-center gap-2 flex-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${step >= s.num ? 'bg-coral text-white' : 'bg-gray-100 text-gray-400'}`}>
              {step > s.num ? <Check className="w-4 h-4" /> : s.num}
            </div>
            <span className={`text-sm font-medium hidden sm:block ${step >= s.num ? 'text-gray-900' : 'text-gray-400'}`}>{s.label}</span>
            {i < steps.length - 1 && <div className={`flex-1 h-0.5 ${step > s.num ? 'bg-coral' : 'bg-gray-200'}`} />}
          </div>
        ))}
      </div>

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <div className="space-y-6 animate-fade-in">
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-2">房源标题 *</label>
            <input type="text" value={form.title} onChange={e => update('title', e.target.value)} placeholder="给你的房源起个吸引人的名字" className="input-field text-lg" maxLength={50} />
            <p className="text-xs text-gray-400 mt-1">{form.title.length}/50</p>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-3">房源类型 *</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {typeOptions.map(t => (
                <button key={t.value} onClick={() => update('type', t.value)}
                  className={`p-4 rounded-2xl border-2 text-left transition-all ${form.type === t.value ? 'border-coral bg-coral/5 shadow-md' : 'border-gray-200 hover:border-gray-300'}`}>
                  <span className="text-2xl">{t.icon}</span>
                  <p className="font-semibold mt-2">{t.label}</p>
                  <p className="text-xs text-gray-500">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-2">房源描述</label>
            <textarea value={form.description} onChange={e => update('description', e.target.value)} placeholder="描述你的房源特色、位置优势、装修风格等..." className="input-field h-32 resize-none" />
          </div>
        </div>
      )}

      {/* Step 2: Details */}
      {step === 2 && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2"><MapPin className="w-4 h-4 inline mr-1" />城市 *</label>
              <input type="text" value={form.city} onChange={e => update('city', e.target.value)} placeholder="如：杭州" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">区域</label>
              <input type="text" value={form.district} onChange={e => update('district', e.target.value)} placeholder="如：西湖区" className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-2">详细地址</label>
            <input type="text" value={form.address} onChange={e => update('address', e.target.value)} placeholder="街道、门牌号" className="input-field" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2"><Users className="w-4 h-4 inline mr-1" />可住人数</label>
              <input type="number" value={form.max_guests} onChange={e => update('max_guests', Number(e.target.value))} min={1} max={20} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2"><Bed className="w-4 h-4 inline mr-1" />卧室</label>
              <input type="number" value={form.bedrooms} onChange={e => update('bedrooms', Number(e.target.value))} min={1} max={10} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">床位</label>
              <input type="number" value={form.beds} onChange={e => update('beds', Number(e.target.value))} min={1} max={20} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2"><Bath className="w-4 h-4 inline mr-1" />卫生间</label>
              <input type="number" value={form.bathrooms} onChange={e => update('bathrooms', Number(e.target.value))} min={1} max={10} className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-2"><Maximize className="w-4 h-4 inline mr-1" />面积 (㎡)</label>
            <input type="number" value={form.area_sqm} onChange={e => update('area_sqm', e.target.value)} placeholder="如：80" className="input-field" />
          </div>
        </div>
      )}

      {/* Step 3: Amenities & Photos */}
      {step === 3 && (
        <div className="space-y-6 animate-fade-in">
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-3">房源设施</label>
            <div className="flex flex-wrap gap-2">
              {amenityOptions.map(a => (
                <button key={a} onClick={() => toggleAmenity(a)}
                  className={`px-4 py-2 rounded-xl border text-sm transition-all ${form.amenities.includes(a) ? 'border-coral bg-coral/5 text-coral font-medium' : 'border-gray-200 hover:border-gray-300'}`}>
                  {form.amenities.includes(a) && <Check className="w-3.5 h-3.5 inline mr-1" />}{a}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-3">选择封面照片</label>
            <div className="grid grid-cols-4 gap-3">
              {coverOptions.map((img, i) => (
                <button key={i} onClick={() => update('cover_image', img)}
                  className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${form.cover_image === img ? 'border-coral ring-2 ring-coral/30' : 'border-transparent hover:border-gray-300'}`}>
                  <img src={img} alt="" className="w-full h-full object-cover" />
                  {form.cover_image === img && <div className="absolute inset-0 bg-coral/20 flex items-center justify-center"><Check className="w-6 h-6 text-white" /></div>}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">选择一张作为房源封面（演示用，实际运营中可上传自定义图片）</p>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-2">入住/退房时间</label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500">入住时间</label>
                <input type="time" value={form.check_in_time} onChange={e => update('check_in_time', e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="text-xs text-gray-500">退房时间</label>
                <input type="time" value={form.check_out_time} onChange={e => update('check_out_time', e.target.value)} className="input-field" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Pricing */}
      {step === 4 && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2"><DollarSign className="w-4 h-4 inline mr-1" />每晚价格 (¥) *</label>
              <input type="number" value={form.price} onChange={e => update('price', e.target.value)} placeholder="如：398" className="input-field text-lg font-bold" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">原价 (¥)</label>
              <input type="number" value={form.original_price} onChange={e => update('original_price', e.target.value)} placeholder="划线价（可选）" className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">最少入住天数</label>
              <input type="number" value={form.min_nights} onChange={e => update('min_nights', Number(e.target.value))} min={1} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">最多入住天数</label>
              <input type="number" value={form.max_nights} onChange={e => update('max_nights', Number(e.target.value))} min={1} className="input-field" />
            </div>
          </div>
          <div className="bg-gray-50 rounded-2xl p-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={form.instant_book} onChange={e => update('instant_book', e.target.checked)} className="w-5 h-5 accent-coral" />
              <div>
                <p className="font-semibold">开启闪订</p>
                <p className="text-sm text-gray-500">房客可以直接预订，无需您手动确认</p>
              </div>
            </label>
          </div>

          {/* Summary */}
          <div className="bg-gradient-to-br from-coral/5 to-brand-50 rounded-2xl p-6 border border-coral/10">
            <h3 className="font-bold mb-4">房源预览</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">标题</span><span className="font-medium">{form.title || '未填写'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">类型</span><span className="font-medium">{typeOptions.find(t=>t.value===form.type)?.label}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">位置</span><span className="font-medium">{form.city || '未填写'}{form.district ? ` · ${form.district}` : ''}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">可住</span><span className="font-medium">{form.max_guests}人 · {form.bedrooms}卧 · {form.beds}床 · {form.bathrooms}卫</span></div>
              <div className="flex justify-between"><span className="text-gray-500">价格</span><span className="font-bold text-coral text-lg">¥{form.price || 0}/晚</span></div>
              <div className="flex justify-between"><span className="text-gray-500">设施</span><span className="font-medium">{form.amenities.length}项</span></div>
              <div className="flex justify-between"><span className="text-gray-500">闪订</span><span className="font-medium">{form.instant_book ? '已开启' : '未开启'}</span></div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between mt-10 pt-6 border-t border-gray-100">
        {step > 1 ? (
          <button onClick={() => setStep(step - 1)} className="btn-secondary">上一步</button>
        ) : <div />}
        {step < 4 ? (
          <button onClick={() => setStep(step + 1)} className="btn-primary">下一步</button>
        ) : (
          <button onClick={handleSubmit} disabled={loading} className="btn-primary gap-2">
            {loading ? '发布中...' : <><Sparkles className="w-4 h-4" /> 发布房源</>}
          </button>
        )}
      </div>
    </div>
  );
}
