import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Home, User, Building2, Shield, Headphones, Calculator, Eye, EyeOff, ArrowLeft } from 'lucide-react';

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const isRegister = searchParams.get('register') === '1';
  const [mode, setMode] = useState(isRegister ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('guest');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register, quickLogin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(username, email, password, role);
      }
      navigate('/');
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  const handleQuickLogin = async (r) => {
    setLoading(true);
    try {
      await quickLogin(r);
      navigate('/');
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  const quickAccounts = [
    { role: 'guest', label: '房客账号', icon: User, desc: '浏览和预订房源', color: 'from-blue-500 to-cyan-500' },
    { role: 'host', label: '房东账号', icon: Building2, desc: '管理房源和订单', color: 'from-coral to-brand-500' },
    { role: 'admin', label: '管理员账号', icon: Shield, desc: '平台运营管理', color: 'from-purple-500 to-pink-500' },
    { role: 'support', label: '客服账号', icon: Headphones, desc: '处理用户问题', color: 'from-emerald-500 to-teal-500' },
    { role: 'finance', label: '财务账号', icon: Calculator, desc: '查看结算数据', color: 'from-amber-500 to-orange-500' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-rose-50 flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-coral to-brand-700" />
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-80 h-80 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <Link to="/" className="flex items-center gap-3 mb-12">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <Home className="w-7 h-7" />
            </div>
            <span className="text-3xl font-bold">栖悦</span>
          </Link>
          <h1 className="text-5xl font-bold leading-tight mb-6">
            欢迎来到<br />栖悦民宿平台
          </h1>
          <p className="text-xl text-white/80 leading-relaxed">
            超过 10,000 套精选房源，覆盖全国 200+ 城市。<br />
            从城市公寓到山间别墅，发现你的理想栖所。
          </p>
          <div className="mt-12 flex gap-8">
            <div><p className="text-4xl font-bold">10K+</p><p className="text-white/70 text-sm">精选房源</p></div>
            <div><p className="text-4xl font-bold">50K+</p><p className="text-white/70 text-sm">注册用户</p></div>
            <div><p className="text-4xl font-bold">4.8</p><p className="text-white/70 text-sm">平均评分</p></div>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-8 lg:hidden">
            <ArrowLeft className="w-4 h-4" /> 返回首页
          </Link>

          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-10 h-10 bg-gradient-to-br from-coral to-brand-500 rounded-xl flex items-center justify-center">
              <Home className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold gradient-text">栖悦</span>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {mode === 'login' ? '登录栖悦' : '注册栖悦账号'}
          </h2>
          <p className="text-gray-500 mb-8">
            {mode === 'login' ? '欢迎回来，登录后继续您的旅程' : '创建账号，开启美好旅程'}
          </p>

          {error && <div className="bg-red-50 text-red-600 rounded-xl p-4 mb-6 text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">用户名</label>
                  <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="输入用户名" className="input-field" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">身份</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => setRole('guest')}
                      className={`p-3 rounded-xl border-2 text-center transition-all ${role === 'guest' ? 'border-coral bg-coral/5' : 'border-gray-200 hover:border-gray-300'}`}>
                      <User className="w-5 h-5 mx-auto mb-1" />
                      <span className="text-sm font-medium">我是房客</span>
                    </button>
                    <button type="button" onClick={() => setRole('host')}
                      className={`p-3 rounded-xl border-2 text-center transition-all ${role === 'host' ? 'border-coral bg-coral/5' : 'border-gray-200 hover:border-gray-300'}`}>
                      <Building2 className="w-5 h-5 mx-auto mb-1" />
                      <span className="text-sm font-medium">我是房东</span>
                    </button>
                  </div>
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">邮箱 / 用户名</label>
              <input type="text" value={email} onChange={e => setEmail(e.target.value)} placeholder="输入邮箱或用户名" className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">密码</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="输入密码" className="input-field pr-12" required />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full text-base py-3.5">
              {loading ? '处理中...' : mode === 'login' ? '登录' : '注册'}
            </button>
          </form>

          <div className="text-center mt-4">
            <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="text-coral text-sm font-medium hover:underline">
              {mode === 'login' ? '没有账号？立即注册' : '已有账号？立即登录'}
            </button>
          </div>

          {/* Quick Login */}
          <div className="mt-10">
            <div className="flex items-center gap-4 mb-6">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-sm text-gray-400">快速体验（演示账号）</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {quickAccounts.map(a => (
                <button key={a.role} onClick={() => handleQuickLogin(a.role)} disabled={loading}
                  className="group p-3 rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all text-center">
                  <div className={`w-9 h-9 mx-auto mb-2 rounded-xl bg-gradient-to-br ${a.color} flex items-center justify-center text-white group-hover:scale-110 transition-transform`}>
                    <a.icon className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-medium text-gray-700">{a.label}</p>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 text-center mt-3">演示密码统一为 123456</p>
          </div>
        </div>
      </div>
    </div>
  );
}
