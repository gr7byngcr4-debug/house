import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../utils/api.js';
import { LayoutDashboard, Users, Home, Calendar, DollarSign, BarChart3, Shield, CheckCircle, XCircle, Eye, Search, TrendingUp, Star, Package, LogOut, Tag, RefreshCcw } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line } from 'recharts';
import CouponManagement from '../components/CouponManagement.jsx';

const statusColors = { pending:'badge-yellow', confirmed:'badge-blue', in_progress:'badge-green', completed:'badge-green', cancelled:'badge-red', rejected:'badge-red', refunded:'badge-gray' };
const statusLabels = { pending:'待确认', confirmed:'已确认', in_progress:'入住中', completed:'已完成', cancelled:'已取消', rejected:'已拒绝', refunded:'已退款' };
const roleLabels = { guest:'房客', host:'房东', admin:'管理员', support:'客服', finance:'财务' };
const roleColors = { guest:'badge-gray', host:'badge-blue', admin:'badge-red', support:'badge-yellow', finance:'badge-green' };
const propStatusColors = { active:'badge-green', pending:'badge-yellow', inactive:'badge-gray', rejected:'badge-red' };
const propStatusLabels = { active:'已上线', pending:'待审核', inactive:'已下线', rejected:'已拒绝' };
const refundStatusColors = { pending:'badge-yellow', approved:'badge-blue', processed:'badge-green', rejected:'badge-red' };

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'overview';
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [revenueChart, setRevenueChart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => { loadData(); }, [tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'overview') {
        const [s, r] = await Promise.all([api.getAdminStats(), api.getRevenueChart()]);
        setStats(s); setRevenueChart(r);
      } else if (tab === 'users') {
        const d = await api.getUsers({ search });
        setUsers(d.data);
      } else if (tab === 'properties') {
        const d = await api.getAdminProperties({ search, status: filterStatus });
        setProperties(d.data);
      } else if (tab === 'bookings') {
        const d = await api.getAdminBookings({ search, status: filterStatus });
        setBookings(d.data);
      } else if (tab === 'finance') {
        const d = await api.getSettlements();
        setSettlements(d.data);
      } else if (tab === 'refunds') {
        const d = await api.getRefunds({ status: filterStatus });
        setRefunds(d.data);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleUserAction = async (id, data) => {
    try { await api.updateUser(id, data); loadData(); } catch (e) { alert(e.message); }
  };
  const handlePropertyAction = async (id, status) => {
    try { await api.updateAdminProperty(id, { status }); loadData(); } catch (e) { alert(e.message); }
  };
  const handleRefundAction = async (id, status) => {
    try { await api.updateRefund(id, { status }); loadData(); } catch (e) { alert(e.message); }
  };

  const isAdmin = user.role === 'admin';
  const sidebarItems = [
    { key: 'overview', label: '数据总览', icon: BarChart3, roles: ['admin','finance'] },
    { key: 'users', label: '用户管理', icon: Users, roles: ['admin','support'] },
    { key: 'properties', label: '房源管理', icon: Home, roles: ['admin','support'] },
    { key: 'bookings', label: '订单管理', icon: Calendar, roles: ['admin','finance','support'] },
    { key: 'coupons', label: '优惠券', icon: Tag, roles: ['admin'] },
    { key: 'finance', label: '财务结算', icon: DollarSign, roles: ['admin','finance'] },
    { key: 'refunds', label: '退款管理', icon: RefreshCcw, roles: ['admin','finance'] },
  ].filter(i => i.roles.includes(user.role));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <div className="lg:w-64 shrink-0">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center text-white font-bold text-xl">
                <Shield className="w-7 h-7" />
              </div>
              <div>
                <p className="font-bold text-gray-900">{user.username}</p>
                <span className={roleColors[user.role]}>{roleLabels[user.role]}</span>
              </div>
            </div>
          </div>
          <nav className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            {sidebarItems.map(item => (
              <button key={item.key} onClick={() => { setSearchParams({ tab: item.key }); setSearch(''); setFilterStatus(''); }}
                className={tab === item.key ? 'sidebar-link-active w-full' : 'sidebar-link w-full'}>
                <item.icon className="w-5 h-5" />{item.label}
              </button>
            ))}
            <div className="border-t border-gray-100">
              <Link to="/dashboard" className="sidebar-link w-full"><LayoutDashboard className="w-5 h-5" />个人中心</Link>
              <button onClick={logout} className="sidebar-link w-full text-red-500 hover:bg-red-50"><LogOut className="w-5 h-5" />退出登录</button>
            </div>
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {loading && tab !== 'coupons' ? (
            <div className="animate-pulse space-y-4"><div className="h-8 bg-gray-200 rounded w-1/3" /><div className="grid grid-cols-4 gap-4">{Array(4).fill(0).map((_,i) => <div key={i} className="h-24 bg-gray-200 rounded-2xl" />)}</div></div>
          ) : (
            <>
              {/* Overview */}
              {tab === 'overview' && stats && (
                <div className="space-y-6 animate-fade-in">
                  <h2 className="text-2xl font-bold">平台数据总览 📊</h2>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: '注册用户', value: stats.users.toLocaleString(), icon: Users, color: 'text-blue-500 bg-blue-50', trend: `含 ${stats.hosts} 房东` },
                      { label: '房源总数', value: stats.properties, icon: Home, color: 'text-emerald-500 bg-emerald-50', trend: `${stats.activeProperties} 在线 · ${stats.pendingProperties} 待审` },
                      { label: '总订单', value: stats.bookings.toLocaleString(), icon: Calendar, color: 'text-purple-500 bg-purple-50', trend: `今日 ${stats.todayBookings} 单` },
                      { label: '总交易额', value: `¥${(stats.revenue/10000).toFixed(1)}万`, icon: DollarSign, color: 'text-coral bg-red-50', trend: `今日 ¥${stats.todayRevenue.toLocaleString()}` },
                    ].map((s, i) => (
                      <div key={i} className="stat-card">
                        <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div>
                        <p className="text-2xl font-bold">{s.value}</p>
                        <p className="text-sm text-gray-500">{s.label}</p>
                        <p className="text-xs text-gray-400 mt-1">{s.trend}</p>
                      </div>
                    ))}
                  </div>

                  {/* Chart */}
                  {revenueChart.length > 0 && (
                    <div className="bg-white rounded-2xl border border-gray-100 p-6">
                      <h3 className="text-lg font-bold mb-4">近30天收入趋势</h3>
                      <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={revenueChart}>
                          <defs>
                            <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#FF5A5F" stopOpacity={0.15}/>
                              <stop offset="95%" stopColor="#FF5A5F" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={v => v?.slice(5)} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(v, n) => [n === 'revenue' ? `¥${v?.toLocaleString()}` : v, n === 'revenue' ? '收入' : '订单数']} />
                          <Area type="monotone" dataKey="revenue" stroke="#FF5A5F" fill="url(#colorRev)" strokeWidth={2} />
                          <Line type="monotone" dataKey="bookings" stroke="#888" strokeWidth={1} dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* Quick Stats Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-6 text-white">
                      <Star className="w-8 h-8 mb-3 opacity-80" />
                      <p className="text-3xl font-bold">{stats.reviews}</p>
                      <p className="text-white/80">总评价数</p>
                    </div>
                    <div className="bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl p-6 text-white">
                      <TrendingUp className="w-8 h-8 mb-3 opacity-80" />
                      <p className="text-3xl font-bold">{stats.activeProperties}</p>
                      <p className="text-white/80">在线房源</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl p-6 text-white">
                      <Package className="w-8 h-8 mb-3 opacity-80" />
                      <p className="text-3xl font-bold">{stats.todayBookings}</p>
                      <p className="text-white/80">今日订单</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Users */}
              {tab === 'users' && (
                <div className="animate-fade-in">
                  <h2 className="text-2xl font-bold mb-6">用户管理</h2>
                  <div className="flex gap-3 mb-6">
                    <div className="flex-1 relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input type="text" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key==='Enter' && loadData()} placeholder="搜索用户名/邮箱/手机..." className="input-field pl-10" />
                    </div>
                    <button onClick={loadData} className="btn-primary">搜索</button>
                  </div>
                  <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 text-sm text-gray-500">
                          <tr><th className="text-left px-6 py-4 font-medium">用户</th><th className="text-left px-6 py-4 font-medium">邮箱</th><th className="text-left px-6 py-4 font-medium">角色</th><th className="text-left px-6 py-4 font-medium">状态</th><th className="text-left px-6 py-4 font-medium">注册时间</th>{isAdmin && <th className="text-left px-6 py-4 font-medium">操作</th>}</tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {users.map(u => (
                            <tr key={u.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 bg-gray-200 rounded-full flex items-center justify-center font-medium text-gray-600 text-sm">{u.username?.[0]}</div>
                                  <div><p className="font-medium">{u.username}</p>{u.real_name && <p className="text-xs text-gray-400">{u.real_name}</p>}</div>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-600">{u.email}</td>
                              <td className="px-6 py-4"><span className={roleColors[u.role]}>{roleLabels[u.role]}</span></td>
                              <td className="px-6 py-4">
                                {u.is_active ? <span className="badge-green">正常</span> : <span className="badge-red">禁用</span>}
                                {u.is_verified ? <span className="badge-blue ml-1">已认证</span> : null}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-500">{u.created_at}</td>
                              {isAdmin && (
                                <td className="px-6 py-4">
                                  <div className="flex gap-2">
                                    {u.is_active ? (
                                      <button onClick={() => handleUserAction(u.id, { is_active: 0 })} className="text-red-500 text-sm hover:underline">禁用</button>
                                    ) : (
                                      <button onClick={() => handleUserAction(u.id, { is_active: 1 })} className="text-emerald-500 text-sm hover:underline">启用</button>
                                    )}
                                    {!u.is_verified && <button onClick={() => handleUserAction(u.id, { is_verified: 1 })} className="text-blue-500 text-sm hover:underline">认证</button>}
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Properties */}
              {tab === 'properties' && (
                <div className="animate-fade-in">
                  <h2 className="text-2xl font-bold mb-6">房源管理</h2>
                  <div className="flex gap-3 mb-6">
                    <div className="flex-1 relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input type="text" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key==='Enter' && loadData()} placeholder="搜索房源/城市/房东..." className="input-field pl-10" />
                    </div>
                    <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); }} className="input-field !w-auto">
                      <option value="">全部状态</option>
                      <option value="pending">待审核</option>
                      <option value="active">已上线</option>
                      <option value="inactive">已下线</option>
                      <option value="rejected">已拒绝</option>
                    </select>
                    <button onClick={loadData} className="btn-primary">搜索</button>
                  </div>
                  <div className="space-y-4">
                    {properties.map(p => (
                      <div key={p.id} className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col sm:flex-row gap-4">
                        <img src={p.cover_image || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=200'} alt="" className="sm:w-36 h-24 rounded-xl object-cover" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-bold">{p.title}</h3>
                              <p className="text-sm text-gray-500">{p.city} · {p.type} · 房东: {p.host_name}</p>
                            </div>
                            <span className={propStatusColors[p.status]}>{propStatusLabels[p.status]}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-500">
                            <span className="font-bold text-coral">¥{p.price}/晚</span>
                            <span>👁 {p.view_count}</span>
                            <span>📅 {p.booking_count}预订</span>
                            {p.rating_avg > 0 && <span>⭐ {Number(p.rating_avg).toFixed(1)} ({p.rating_count})</span>}
                          </div>
                          {p.status === 'pending' && isAdmin && (
                            <div className="flex gap-2 mt-3">
                              <button onClick={() => handlePropertyAction(p.id, 'active')} className="btn-primary !py-2 text-sm">通过审核</button>
                              <button onClick={() => handlePropertyAction(p.id, 'rejected')} className="btn-secondary !py-2 text-sm text-red-500">拒绝</button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {properties.length === 0 && <div className="text-center py-16 text-gray-400">暂无数据</div>}
                  </div>
                </div>
              )}

              {/* Bookings */}
              {tab === 'bookings' && (
                <div className="animate-fade-in">
                  <h2 className="text-2xl font-bold mb-6">订单管理</h2>
                  <div className="flex gap-3 mb-6">
                    <div className="flex-1 relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input type="text" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key==='Enter' && loadData()} placeholder="搜索订单号/房源名..." className="input-field pl-10" />
                    </div>
                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input-field !w-auto">
                      <option value="">全部状态</option>
                      {Object.entries(statusLabels).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <button onClick={loadData} className="btn-primary">搜索</button>
                  </div>
                  <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 text-sm text-gray-500">
                          <tr><th className="text-left px-6 py-4 font-medium">订单号</th><th className="text-left px-6 py-4 font-medium">房源</th><th className="text-left px-6 py-4 font-medium">房客</th><th className="text-left px-6 py-4 font-medium">房东</th><th className="text-left px-6 py-4 font-medium">入住日期</th><th className="text-left px-6 py-4 font-medium">金额</th><th className="text-left px-6 py-4 font-medium">状态</th></tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {bookings.map(b => (
                            <tr key={b.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 text-sm font-mono">{b.booking_no}</td>
                              <td className="px-6 py-4 text-sm font-medium max-w-[200px] truncate">{b.property_title}</td>
                              <td className="px-6 py-4 text-sm">{b.guest_name}</td>
                              <td className="px-6 py-4 text-sm">{b.host_name}</td>
                              <td className="px-6 py-4 text-sm">{b.check_in} ~ {b.check_out}</td>
                              <td className="px-6 py-4 text-sm font-bold">¥{b.final_price}</td>
                              <td className="px-6 py-4"><span className={statusColors[b.status]}>{statusLabels[b.status]}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {bookings.length === 0 && <div className="text-center py-16 text-gray-400">暂无数据</div>}
                  </div>
                </div>
              )}

              {/* Coupons */}
              {tab === 'coupons' && isAdmin && <CouponManagement />}

              {/* Finance */}
              {tab === 'finance' && (
                <div className="animate-fade-in">
                  <h2 className="text-2xl font-bold mb-6">财务结算</h2>
                  {settlements.length > 0 && (
                    <div className="grid grid-cols-3 gap-4 mb-6">
                      <div className="stat-card">
                        <p className="text-sm text-gray-500">总交易额</p>
                        <p className="text-2xl font-bold mt-1">¥{settlements.reduce((s,x)=>s+x.amount,0).toLocaleString()}</p>
                      </div>
                      <div className="stat-card">
                        <p className="text-sm text-gray-500">平台佣金</p>
                        <p className="text-2xl font-bold mt-1 text-coral">¥{settlements.reduce((s,x)=>s+x.platform_fee,0).toLocaleString()}</p>
                      </div>
                      <div className="stat-card">
                        <p className="text-sm text-gray-500">税费</p>
                        <p className="text-2xl font-bold mt-1">¥{settlements.reduce((s,x)=>s+x.tax,0).toLocaleString()}</p>
                      </div>
                    </div>
                  )}
                  <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 text-sm text-gray-500">
                          <tr><th className="text-left px-6 py-4 font-medium">房东</th><th className="text-left px-6 py-4 font-medium">订单号</th><th className="text-left px-6 py-4 font-medium">交易金额</th><th className="text-left px-6 py-4 font-medium">平台佣金</th><th className="text-left px-6 py-4 font-medium">税费</th><th className="text-left px-6 py-4 font-medium">房东净收入</th><th className="text-left px-6 py-4 font-medium">状态</th></tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {settlements.map(s => (
                            <tr key={s.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 text-sm font-medium">{s.host_name}</td>
                              <td className="px-6 py-4 text-sm font-mono">{s.booking_no}</td>
                              <td className="px-6 py-4 text-sm font-bold">¥{s.amount.toLocaleString()}</td>
                              <td className="px-6 py-4 text-sm text-coral">¥{s.platform_fee.toLocaleString()}</td>
                              <td className="px-6 py-4 text-sm">¥{s.tax.toLocaleString()}</td>
                              <td className="px-6 py-4 text-sm font-bold text-emerald-600">¥{s.net_amount.toLocaleString()}</td>
                              <td className="px-6 py-4"><span className="badge-green">已结算</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {settlements.length === 0 && <div className="text-center py-16 text-gray-400">暂无结算数据</div>}
                  </div>
                </div>
              )}

              {/* Refunds */}
              {tab === 'refunds' && (
                <div className="animate-fade-in">
                  <h2 className="text-2xl font-bold mb-6">退款管理</h2>
                  <div className="flex gap-3 mb-6">
                    <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); }} className="input-field !w-auto">
                      <option value="">全部状态</option>
                      <option value="pending">待处理</option>
                      <option value="approved">已批准</option>
                      <option value="processed">已退款</option>
                      <option value="rejected">已拒绝</option>
                    </select>
                    <button onClick={loadData} className="btn-primary">筛选</button>
                  </div>
                  <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 text-sm text-gray-500">
                          <tr><th className="text-left px-6 py-4 font-medium">订单号</th><th className="text-left px-6 py-4 font-medium">房源</th><th className="text-left px-6 py-4 font-medium">申请人</th><th className="text-left px-6 py-4 font-medium">退款金额</th><th className="text-left px-6 py-4 font-medium">原因</th><th className="text-left px-6 py-4 font-medium">状态</th><th className="text-left px-6 py-4 font-medium">操作</th></tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {refunds.map(r => (
                            <tr key={r.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 text-sm font-mono">{r.booking_no}</td>
                              <td className="px-6 py-4 text-sm max-w-[150px] truncate">{r.property_title}</td>
                              <td className="px-6 py-4 text-sm">{r.username}</td>
                              <td className="px-6 py-4 text-sm font-bold text-coral">¥{r.amount.toLocaleString()}</td>
                              <td className="px-6 py-4 text-sm text-gray-500 max-w-[150px] truncate">{r.reason || '-'}</td>
                              <td className="px-6 py-4"><span className={refundStatusColors[r.status] || 'badge-gray'}>{{pending:'待处理',approved:'已批准',processed:'已退款',rejected:'已拒绝'}[r.status]}</span></td>
                              <td className="px-6 py-4">
                                {r.status === 'pending' && (
                                  <div className="flex gap-2">
                                    <button onClick={() => handleRefundAction(r.id, 'processed')} className="text-emerald-500 text-sm hover:underline">退款</button>
                                    <button onClick={() => handleRefundAction(r.id, 'rejected')} className="text-red-500 text-sm hover:underline">拒绝</button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {refunds.length === 0 && <div className="text-center py-16 text-gray-400">暂无退款申请</div>}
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
