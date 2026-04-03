import { useState, useEffect } from 'react';
import { api } from '../utils/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Tag, Plus, X, Check, Clock, AlertCircle } from 'lucide-react';
import dayjs from 'dayjs';

export default function CouponManagement() {
  const { user } = useAuth();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    code: '', name: '', type: 'fixed', value: '', min_amount: '', max_discount: '',
    usage_limit: '', per_user_limit: 1, start_date: dayjs().format('YYYY-MM-DD'),
    end_date: dayjs().add(3, 'month').format('YYYY-MM-DD'),
  });

  useEffect(() => { loadCoupons(); }, []);

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const data = await api.getCoupons();
      setCoupons(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleCreate = async () => {
    if (!form.code || !form.name || !form.value) { alert('请填写必填信息'); return; }
    try {
      await api.createCoupon({ ...form, code: form.code.toUpperCase(), value: Number(form.value), min_amount: Number(form.min_amount) || 0, max_discount: Number(form.max_discount) || 0, usage_limit: Number(form.usage_limit) || 0 });
      setShowForm(false);
      setForm({ code: '', name: '', type: 'fixed', value: '', min_amount: '', max_discount: '', usage_limit: '', per_user_limit: 1, start_date: dayjs().format('YYYY-MM-DD'), end_date: dayjs().add(3, 'month').format('YYYY-MM-DD') });
      loadCoupons();
    } catch (e) { alert(e.message); }
  };

  const toggleActive = async (id, isActive) => {
    try {
      await api.updateCoupon(id, { is_active: isActive ? 0 : 1 });
      loadCoupons();
    } catch (e) { alert(e.message); }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">优惠券管理</h2>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary text-sm gap-2">
          {showForm ? <><X className="w-4 h-4" /> 取消</> : <><Plus className="w-4 h-4" /> 创建优惠券</>}
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6 animate-slide-up">
          <h3 className="font-bold mb-4">创建新优惠券</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">优惠码 *</label>
              <input type="text" value={form.code} onChange={e => setForm({...form, code: e.target.value.toUpperCase()})} placeholder="如: SUMMER50" className="input-field text-sm uppercase" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">名称 *</label>
              <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="优惠券名称" className="input-field text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">类型</label>
              <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="input-field text-sm">
                <option value="fixed">固定金额</option>
                <option value="percent">百分比折扣</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{form.type === 'fixed' ? '优惠金额 (¥) *' : '折扣百分比 (%) *'}</label>
              <input type="number" value={form.value} onChange={e => setForm({...form, value: e.target.value})} placeholder={form.type === 'fixed' ? '100' : '20'} className="input-field text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">最低消费 (¥)</label>
              <input type="number" value={form.min_amount} onChange={e => setForm({...form, min_amount: e.target.value})} placeholder="0" className="input-field text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">最大优惠 (¥，百分比类型)</label>
              <input type="number" value={form.max_discount} onChange={e => setForm({...form, max_discount: e.target.value})} placeholder="不限" className="input-field text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">总发放量</label>
              <input type="number" value={form.usage_limit} onChange={e => setForm({...form, usage_limit: e.target.value})} placeholder="不限" className="input-field text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">每用户限用次数</label>
              <input type="number" value={form.per_user_limit} onChange={e => setForm({...form, per_user_limit: Number(e.target.value)})} min={1} className="input-field text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">生效日期</label>
              <input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} className="input-field text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">过期日期</label>
              <input type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} className="input-field text-sm" />
            </div>
          </div>
          <div className="flex justify-end mt-4">
            <button onClick={handleCreate} className="btn-primary gap-2"><Check className="w-4 h-4" /> 创建</button>
          </div>
        </div>
      )}

      {/* Coupons Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 text-sm text-gray-500">
              <tr>
                <th className="text-left px-6 py-4 font-medium">优惠码</th>
                <th className="text-left px-6 py-4 font-medium">名称</th>
                <th className="text-left px-6 py-4 font-medium">类型/金额</th>
                <th className="text-left px-6 py-4 font-medium">使用情况</th>
                <th className="text-left px-6 py-4 font-medium">有效期</th>
                <th className="text-left px-6 py-4 font-medium">状态</th>
                <th className="text-left px-6 py-4 font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {coupons.map(c => {
                const now = dayjs().format('YYYY-MM-DD');
                const expired = now > c.end_date;
                const notStarted = now < c.start_date;
                return (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <code className="px-2 py-1 bg-gray-100 rounded text-sm font-mono font-bold">{c.code}</code>
                    </td>
                    <td className="px-6 py-4 text-sm">{c.name}</td>
                    <td className="px-6 py-4 text-sm">
                      {c.type === 'fixed' ? (
                        <span className="font-bold text-coral">减 ¥{c.value}</span>
                      ) : (
                        <span className="font-bold text-blue-600">{c.value}% 折扣</span>
                      )}
                      {c.min_amount > 0 && <p className="text-xs text-gray-400">满 ¥{c.min_amount} 可用</p>}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span>{c.used_count}</span>
                      {c.usage_limit > 0 && <span className="text-gray-400"> / {c.usage_limit}</span>}
                      {c.usage_limit > 0 && (
                        <div className="w-20 h-1.5 bg-gray-100 rounded-full mt-1">
                          <div className="h-full bg-coral rounded-full" style={{ width: `${Math.min(100, c.used_count / c.usage_limit * 100)}%` }} />
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <p>{c.start_date}</p>
                      <p>{c.end_date}</p>
                    </td>
                    <td className="px-6 py-4">
                      {expired ? <span className="badge-red">已过期</span> :
                       notStarted ? <span className="badge-yellow">未生效</span> :
                       c.is_active ? <span className="badge-green">有效</span> :
                       <span className="badge-gray">已停用</span>}
                    </td>
                    <td className="px-6 py-4">
                      {!expired && (
                        <button onClick={() => toggleActive(c.id, c.is_active)} className={`text-sm ${c.is_active ? 'text-red-500 hover:underline' : 'text-emerald-500 hover:underline'}`}>
                          {c.is_active ? '停用' : '启用'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {coupons.length === 0 && <div className="text-center py-16 text-gray-400">暂无优惠券</div>}
      </div>
    </div>
  );
}
