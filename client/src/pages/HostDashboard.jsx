import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../utils/api.js';
import { LayoutDashboard, Home, Calendar, Star, DollarSign, PlusCircle, ChevronRight, MapPin, Eye, CheckCircle, XCircle, Clock, TrendingUp, Users, Package, LogOut, BarChart3, CalendarDays } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import CalendarManagement from '../components/CalendarManagement.jsx';

const statusColors = { pending:'badge-yellow', confirmed:'badge-blue', in_progress:'badge-green', completed:'badge-green', cancelled:'badge-red', rejected:'badge-red' };
const statusLabels = { pending:'待确认', confirmed:'已确认', in_progress:'入住中', completed:'已完成', cancelled:'已取消', rejected:'已拒绝', refunded:'已退款' };
const propStatusColors = { active:'badge-green', pending:'badge-yellow', inactive:'badge-gray', rejected:'badge-red' };
const propStatusLabels = { active:'已上线', pending:'待审核', inactive:'已下线', rejected:'已拒绝' };

export default function HostDashboard() {
  const { user, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'overview';
  const [data, setData] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, [tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'overview') {
        const d = await api.getHostDashboard();
        setData(d);
      } else if (tab === 'bookings') {
        const d = await api.getMyBookings({ role: 'host' });
        setBookings(d);
      } else if (tab === 'properties' || tab === 'calendar') {
        const d = await api.getProperties({ limit: 50 });
        const my = d.data.filter(p => p.host_id === user.id);
        setProperties(my);
        if (tab === 'calendar' && my.length > 0 && !selectedProperty) {
          setSelectedProperty(my[0].id);
        }
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleBookingAction = async (id, status) => {
    try {
      await api.updateBookingStatus(id, { status });
      loadData();
    } catch (e) { alert(e.message); }
  };

  const sidebarItems = [
    { key: 'overview', label: '数据总览', icon: BarChart3 },
    { key: 'properties', label: '我的房源', icon: Home },
    { key: 'bookings', label: '订单管理', icon: Calendar },
    { key: 'calendar', label: '日历管理', icon: CalendarDays },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <div className="lg:w-64 shrink-0">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-coral to-brand-500 rounded-2xl flex items-center justify-center text-white font-bold text-xl">
                {user.username?.[0] || '?'}
              </div>
              <div>
                <p className="font-bold text-gray-900">{user.username}</p>
                <span className="badge-blue">房东</span>
              </div>
            </div>
          </div>
          <nav className="bg-white rounded-2xl border border-gray-100 overflow-hidden mb-4">
            {sidebarItems.map(item => (
              <button key={item.key} onClick={() => { setSearchParams({ tab: item.key }); if (item.key !== 'calendar') setSelectedProperty(null); }}
                className={tab === item.key ? 'sidebar-link-active w-full' : 'sidebar-link w-full'}>
                <item.icon className="w-5 h-5" />{item.label}
              </button>
            ))}
            <Link to="/host/new" className="sidebar-link w-full text-coral hover:bg-coral/5">
              <PlusCircle className="w-5 h-5" />发布新房源
            </Link>
          </nav>
          <nav className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <Link to="/dashboard" className="sidebar-link w-full"><LayoutDashboard className="w-5 h-5" />房客中心</Link>
            <button onClick={logout} className="sidebar-link w-full text-red-500 hover:bg-red-50"><LogOut className="w-5 h-5" />退出登录</button>
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="animate-pulse space-y-4"><div className="h-8 bg-gray-200 rounded w-1/3" /><div className="grid grid-cols-4 gap-4">{Array(4).fill(0).map((_,i) => <div key={i} className="h-24 bg-gray-200 rounded-2xl" />)}</div></div>
          ) : (
            <>
              {tab === 'overview' && data && (
                <div className="space-y-6 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold">房东中心 🏠</h2>
                    <Link to="/host/new" className="btn-primary text-sm gap-2"><PlusCircle className="w-4 h-4" />发布房源</Link>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: '房源数量', value: data.properties, sub: `${data.activeProperties} 套在线`, icon: Home, color: 'text-blue-500 bg-blue-50' },
                      { label: '总订单', value: data.totalBookings, sub: `${data.pendingBookings} 待处理`, icon: Calendar, color: 'text-emerald-500 bg-emerald-50' },
                      { label: '总收入', value: `¥${data.revenue.toLocaleString()}`, sub: '累计收入', icon: DollarSign, color: 'text-coral bg-red-50' },
                      { label: '平均评分', value: data.rating || '暂无', sub: '综合评分', icon: Star, color: 'text-amber-500 bg-amber-50' },
                    ].map((s, i) => (
                      <div key={i} className="stat-card">
                        <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div>
                        <p className="text-2xl font-bold">{s.value}</p>
                        <p className="text-sm text-gray-500">{s.sub}</p>
                      </div>
                    ))}
                  </div>

                  {data.monthlyRevenue?.length > 0 && (
                    <div className="bg-white rounded-2xl border border-gray-100 p-6">
                      <h3 className="text-lg font-bold mb-4">月收入趋势</h3>
                      <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={data.monthlyRevenue}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip formatter={(v) => [`¥${v.toLocaleString()}`, '收入']} />
                          <Bar dataKey="revenue" fill="#FF5A5F" radius={[6,6,0,0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {data.recentBookings?.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold">最新订单</h3>
                        <button onClick={() => setSearchParams({tab:'bookings'})} className="text-coral text-sm font-medium flex items-center gap-1">查看全部 <ChevronRight className="w-4 h-4" /></button>
                      </div>
                      <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-50">
                        {data.recentBookings.map(b => (
                          <div key={b.id} className="flex items-center gap-4 p-4">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{b.property_title}</p>
                              <p className="text-sm text-gray-500">{b.guest_name} · {b.check_in} ~ {b.check_out}</p>
                            </div>
                            <span className={statusColors[b.status]}>{statusLabels[b.status]}</span>
                            <span className="font-bold">¥{b.final_price}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'properties' && (
                <div className="animate-fade-in">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold">我的房源</h2>
                    <Link to="/host/new" className="btn-primary text-sm gap-2"><PlusCircle className="w-4 h-4" />发布房源</Link>
                  </div>
                  {properties.length === 0 ? (
                    <div className="text-center py-16 bg-gray-50 rounded-2xl">
                      <Home className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">还没有发布房源</p>
                      <Link to="/host/new" className="btn-primary mt-4 inline-block">发布第一个房源</Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {properties.map(p => (
                        <div key={p.id} className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col sm:flex-row gap-4 hover:shadow-md transition-shadow">
                          <img src={p.cover_image || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=200'} alt="" className="sm:w-40 h-28 rounded-xl object-cover" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <Link to={`/property/${p.id}`} className="font-bold text-lg hover:text-coral transition-colors">{p.title}</Link>
                                <p className="text-sm text-gray-500 flex items-center gap-1 mt-1"><MapPin className="w-3.5 h-3.5" />{p.city}{p.district ? ` · ${p.district}` : ''}</p>
                              </div>
                              <span className={propStatusColors[p.status]}>{propStatusLabels[p.status]}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-500">
                              <span className="font-bold text-coral text-base">¥{p.price}/晚</span>
                              {p.rating_avg > 0 && <span className="flex items-center gap-1"><Star className="w-4 h-4 fill-amber-400 text-amber-400" />{Number(p.rating_avg).toFixed(1)}</span>}
                              <span className="flex items-center gap-1"><Eye className="w-4 h-4" />{p.view_count}浏览</span>
                              <span className="flex items-center gap-1"><Users className="w-4 h-4" />{p.booking_count}预订</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'bookings' && (
                <div className="animate-fade-in">
                  <h2 className="text-2xl font-bold mb-6">订单管理</h2>
                  {bookings.length === 0 ? (
                    <div className="text-center py-16 bg-gray-50 rounded-2xl">
                      <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">暂无订单</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {bookings.map(b => (
                        <div key={b.id} className="bg-white rounded-2xl border border-gray-100 p-5">
                          <div className="flex flex-col sm:flex-row gap-4">
                            <img src={b.cover_image || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=200'} alt="" className="sm:w-32 h-24 rounded-xl object-cover" />
                            <div className="flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h3 className="font-bold">{b.property_title}</h3>
                                  <p className="text-sm text-gray-500 mt-1">房客: {b.guest_name} · {b.guests}位</p>
                                </div>
                                <span className={statusColors[b.status]}>{statusLabels[b.status]}</span>
                              </div>
                              <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-500">
                                <span>📅 {b.check_in} ~ {b.check_out} ({b.nights}晚)</span>
                                <span className="font-bold text-coral">¥{b.final_price}</span>
                              </div>
                              {b.status === 'pending' && (
                                <div className="flex gap-2 mt-3">
                                  <button onClick={() => handleBookingAction(b.id, 'confirmed')} className="btn-primary !py-2 text-sm">确认订单</button>
                                  <button onClick={() => handleBookingAction(b.id, 'rejected')} className="btn-secondary !py-2 text-sm text-red-500">拒绝</button>
                                </div>
                              )}
                              {b.status === 'confirmed' && (
                                <button onClick={() => handleBookingAction(b.id, 'completed')} className="btn-primary !py-2 text-sm mt-3">标记完成</button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'calendar' && (
                <div>
                  {/* Property selector */}
                  {properties.length > 0 && (
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">选择房源</label>
                      <select value={selectedProperty || ''} onChange={e => setSelectedProperty(Number(e.target.value))} className="input-field max-w-md">
                        {properties.map(p => (
                          <option key={p.id} value={p.id}>{p.title} ({p.city})</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {selectedProperty ? (
                    <CalendarManagement propertyId={selectedProperty} />
                  ) : (
                    <div className="text-center py-16 bg-gray-50 rounded-2xl">
                      <CalendarDays className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">请先发布房源</p>
                      <Link to="/host/new" className="btn-primary mt-4 inline-block">发布房源</Link>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
