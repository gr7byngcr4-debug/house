import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../utils/api.js';
import { User, Heart, Calendar, CreditCard, Star, MapPin, ChevronRight, Settings, LogOut, Package, Clock, CheckCircle, XCircle, AlertCircle, Bell, Tag, RefreshCcw } from 'lucide-react';

const statusColors = { pending:'badge-yellow', confirmed:'badge-blue', in_progress:'badge-green', completed:'badge-green', cancelled:'badge-red', rejected:'badge-red', refunded:'badge-gray' };
const statusLabels = { pending:'待确认', confirmed:'已确认', in_progress:'入住中', completed:'已完成', cancelled:'已取消', rejected:'已拒绝', refunded:'已退款' };
const statusIcons = { pending: Clock, confirmed: CheckCircle, in_progress: Package, completed: CheckCircle, cancelled: XCircle, rejected: XCircle, refunded: AlertCircle };
const notifIcons = { booking: '📅', review: '⭐', payment: '💰', message: '💬', system: '🔔' };

export default function GuestDashboard() {
  const { user, updateProfile, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'overview';
  const [dashboard, setDashboard] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [profile, setProfile] = useState({ username: '', phone: '', real_name: '', bio: '' });

  useEffect(() => { loadData(); }, [tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'overview') {
        const d = await api.getGuestDashboard();
        setDashboard(d);
      } else if (tab === 'bookings') {
        const data = await api.getMyBookings({ role: 'guest' });
        setBookings(data);
      } else if (tab === 'favorites') {
        const data = await api.getFavorites();
        setFavorites(data);
      } else if (tab === 'notifications') {
        const data = await api.getNotifications({ limit: 50 });
        setNotifications(data.data || []);
      } else if (tab === 'profile') {
        setProfile({ username: user.username, phone: user.phone || '', real_name: user.real_name || '', bio: user.bio || '' });
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleSaveProfile = async () => {
    try {
      await updateProfile(profile);
      setEditMode(false);
      alert('个人信息已更新');
    } catch (e) { alert(e.message); }
  };

  const markRead = async (id) => {
    try {
      await api.markNotifRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
    } catch {}
  };

  const sidebarItems = [
    { key: 'overview', label: '总览', icon: Package },
    { key: 'bookings', label: '我的订单', icon: Calendar },
    { key: 'favorites', label: '我的收藏', icon: Heart },
    { key: 'notifications', label: '通知中心', icon: Bell },
    { key: 'profile', label: '个人资料', icon: Settings },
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
                <p className="text-sm text-gray-500">{user.email}</p>
              </div>
            </div>
          </div>
          <nav className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            {sidebarItems.map(item => (
              <button key={item.key} onClick={() => setSearchParams({ tab: item.key })}
                className={tab === item.key ? 'sidebar-link-active w-full' : 'sidebar-link w-full'}>
                <item.icon className="w-5 h-5" />
                {item.label}
              </button>
            ))}
            <button onClick={logout} className="sidebar-link w-full text-red-500 hover:text-red-600 hover:bg-red-50">
              <LogOut className="w-5 h-5" /> 退出登录
            </button>
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-200 rounded w-1/3" />
              <div className="grid grid-cols-4 gap-4">{Array(4).fill(0).map((_,i) => <div key={i} className="h-24 bg-gray-200 rounded-2xl" />)}</div>
            </div>
          ) : (
            <>
              {/* Overview */}
              {tab === 'overview' && dashboard && (
                <div className="space-y-6 animate-fade-in">
                  <h2 className="text-2xl font-bold">欢迎回来，{user.username} 👋</h2>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: '总订单', value: dashboard.totalBookings, icon: Calendar, color: 'text-blue-500 bg-blue-50' },
                      { label: '已完成', value: dashboard.completedBookings, icon: CheckCircle, color: 'text-emerald-500 bg-emerald-50' },
                      { label: '收藏房源', value: dashboard.favorites, icon: Heart, color: 'text-coral bg-red-50' },
                      { label: '总消费', value: `¥${dashboard.totalSpent.toLocaleString()}`, icon: CreditCard, color: 'text-purple-500 bg-purple-50' },
                    ].map((s, i) => (
                      <div key={i} className="stat-card">
                        <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div>
                        <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                        <p className="text-sm text-gray-500">{s.label}</p>
                      </div>
                    ))}
                  </div>

                  {dashboard.upcomingBookings?.length > 0 && (
                    <div>
                      <h3 className="text-lg font-bold mb-4">即将到来的入住</h3>
                      <div className="space-y-3">
                        {dashboard.upcomingBookings.map(b => (
                          <Link key={b.id} to={`/property/${b.property_id}`} className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-md transition-shadow">
                            <img src={b.cover_image || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=200'} alt="" className="w-20 h-16 rounded-xl object-cover" />
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-gray-900 truncate">{b.property_title}</p>
                              <p className="text-sm text-gray-500 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{b.city}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-medium">{b.check_in} ~ {b.check_out}</p>
                              <span className={statusColors[b.status]}>{statusLabels[b.status]}</span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {dashboard.recentBookings?.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold">最近订单</h3>
                        <button onClick={() => setSearchParams({tab:'bookings'})} className="text-coral text-sm font-medium flex items-center gap-1">查看全部 <ChevronRight className="w-4 h-4" /></button>
                      </div>
                      <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-50">
                        {dashboard.recentBookings.slice(0, 3).map(b => {
                          const Icon = statusIcons[b.status] || Clock;
                          return (
                            <div key={b.id} className="flex items-center gap-4 p-4">
                              <img src={b.cover_image || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=200'} alt="" className="w-14 h-12 rounded-lg object-cover" />
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 truncate">{b.property_title}</p>
                                <p className="text-xs text-gray-400">{b.check_in} ~ {b.check_out}</p>
                              </div>
                              <div className="text-right">
                                <p className="font-bold">¥{b.final_price}</p>
                                <span className={statusColors[b.status] + ' text-xs'}>{statusLabels[b.status]}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Bookings */}
              {tab === 'bookings' && (
                <div className="animate-fade-in">
                  <h2 className="text-2xl font-bold mb-6">我的订单</h2>
                  {bookings.length === 0 ? (
                    <div className="text-center py-16 bg-gray-50 rounded-2xl">
                      <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">暂无订单</p>
                      <Link to="/search" className="btn-primary mt-4 inline-block">去探索房源</Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {bookings.map(b => {
                        const Icon = statusIcons[b.status] || Clock;
                        return (
                          <div key={b.id} className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow">
                            <div className="flex flex-col sm:flex-row gap-4">
                              <img src={b.cover_image || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=200'} alt="" className="sm:w-32 h-24 rounded-xl object-cover" />
                              <div className="flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <h3 className="font-bold text-gray-900">{b.property_title}</h3>
                                    <p className="text-sm text-gray-500 mt-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{b.city}</p>
                                  </div>
                                  <span className={statusColors[b.status]}>{statusLabels[b.status]}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-500">
                                  <span>📅 {b.check_in} ~ {b.check_out}</span>
                                  <span>👥 {b.guests}位房客</span>
                                  <span>🌙 {b.nights}晚</span>
                                </div>
                                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
                                  <span className="text-xs text-gray-400">订单号: {b.booking_no}</span>
                                  <div className="flex items-center gap-3">
                                    {b.status === 'completed' && (
                                      <button onClick={() => setSearchParams({tab:'bookings'})} className="text-coral text-sm hover:underline">评价</button>
                                    )}
                                    {(b.status === 'confirmed' || b.status === 'pending') && (
                                      <button onClick={() => handleBookingAction(b.id, 'cancelled')} className="text-red-500 text-sm hover:underline">取消</button>
                                    )}
                                    <span className="text-lg font-bold text-coral">¥{b.final_price}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Favorites */}
              {tab === 'favorites' && (
                <div className="animate-fade-in">
                  <h2 className="text-2xl font-bold mb-6">我的收藏</h2>
                  {favorites.length === 0 ? (
                    <div className="text-center py-16 bg-gray-50 rounded-2xl">
                      <Heart className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">还没有收藏任何房源</p>
                      <Link to="/search" className="btn-primary mt-4 inline-block">去发现好房源</Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {favorites.map(f => (
                        <Link key={f.id} to={`/property/${f.id}`} className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
                          <img src={f.cover_image || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400'} alt="" className="w-full h-40 object-cover" />
                          <div className="p-4">
                            <h3 className="font-semibold truncate">{f.title}</h3>
                            <div className="flex items-center justify-between mt-2">
                              <span className="text-sm text-gray-500">{f.city}</span>
                              <span className="font-bold text-coral">¥{f.price}/晚</span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Notifications */}
              {tab === 'notifications' && (
                <div className="animate-fade-in">
                  <h2 className="text-2xl font-bold mb-6">通知中心</h2>
                  {notifications.length === 0 ? (
                    <div className="text-center py-16 bg-gray-50 rounded-2xl">
                      <Bell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">暂无通知</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notifications.map(n => (
                        <div key={n.id} onClick={() => !n.is_read && markRead(n.id)}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer ${!n.is_read ? 'bg-coral/5 border-coral/20' : 'bg-white border-gray-100'}`}>
                          <div className="flex gap-3">
                            <span className="text-2xl">{notifIcons[n.type] || '🔔'}</span>
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <p className={`font-medium ${!n.is_read ? 'text-gray-900' : 'text-gray-700'}`}>{n.title}</p>
                                {!n.is_read && <span className="w-2 h-2 bg-coral rounded-full mt-2 shrink-0" />}
                              </div>
                              <p className="text-sm text-gray-500 mt-1">{n.content}</p>
                              <p className="text-xs text-gray-400 mt-2">{n.created_at}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Profile */}
              {tab === 'profile' && (
                <div className="animate-fade-in">
                  <h2 className="text-2xl font-bold mb-6">个人资料</h2>
                  <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5 max-w-xl">
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-16 h-16 bg-gradient-to-br from-coral to-brand-500 rounded-2xl flex items-center justify-center text-white font-bold text-2xl">
                        {user.username?.[0]}
                      </div>
                      <div>
                        <p className="font-bold text-lg">{user.username}</p>
                        <p className="text-sm text-gray-500">{user.email}</p>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">用户名</label>
                      <input type="text" value={profile.username} onChange={e => setProfile({...profile, username: e.target.value})} className="input-field" disabled={!editMode} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">手机号</label>
                      <input type="text" value={profile.phone} onChange={e => setProfile({...profile, phone: e.target.value})} placeholder="未设置" className="input-field" disabled={!editMode} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">真实姓名</label>
                      <input type="text" value={profile.real_name} onChange={e => setProfile({...profile, real_name: e.target.value})} placeholder="未设置" className="input-field" disabled={!editMode} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">个人简介</label>
                      <textarea value={profile.bio} onChange={e => setProfile({...profile, bio: e.target.value})} placeholder="介绍一下自己吧" className="input-field h-24 resize-none" disabled={!editMode} />
                    </div>
                    <div className="flex gap-3 pt-2">
                      {editMode ? (
                        <>
                          <button onClick={handleSaveProfile} className="btn-primary">保存</button>
                          <button onClick={() => setEditMode(false)} className="btn-secondary">取消</button>
                        </>
                      ) : (
                        <button onClick={() => setEditMode(true)} className="btn-primary">编辑资料</button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
