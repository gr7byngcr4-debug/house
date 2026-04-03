import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Search, Menu, X, User, Heart, MessageCircle, LogOut, LayoutDashboard, Home, PlusCircle, Shield, Bell } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 bg-gradient-to-br from-coral to-brand-500 rounded-xl flex items-center justify-center shadow-lg shadow-coral/25">
              <Home className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold gradient-text hidden sm:block">栖悦</span>
          </Link>

          {/* Search Bar - Desktop */}
          <form onSubmit={handleSearch} className="hidden md:flex items-center flex-1 max-w-xl mx-8">
            <div className="flex items-center w-full bg-gray-50 rounded-full border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all">
              <input
                type="text"
                placeholder="搜索目的地、房源..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 px-5 py-2.5 bg-transparent outline-none text-sm"
              />
              <button type="submit" className="mx-1.5 p-2 bg-coral text-white rounded-full hover:bg-coralDark transition-colors">
                <Search className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {(user.role === 'host' || user.role === 'admin') && (
                  <Link to="/host/new" className="hidden lg:flex btn-ghost text-sm gap-1.5">
                    <PlusCircle className="w-4 h-4" /> 发布房源
                  </Link>
                )}
                <Link to="/messages" className="p-2.5 hover:bg-gray-100 rounded-full transition-colors relative">
                  <MessageCircle className="w-5 h-5 text-gray-600" />
                </Link>
                <button className="p-2.5 hover:bg-gray-100 rounded-full transition-colors relative">
                  <Bell className="w-5 h-5 text-gray-600" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-coral rounded-full" />
                </button>
                
                {/* User Menu */}
                <div className="relative">
                  <button
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="flex items-center gap-2 p-1.5 hover:shadow-md rounded-full border border-gray-200 transition-all"
                  >
                    <Menu className="w-4 h-4 text-gray-500 ml-1" />
                    <div className="w-8 h-8 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center overflow-hidden">
                      {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : <User className="w-4 h-4 text-gray-500" />}
                    </div>
                  </button>

                  {menuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                      <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-dropdown border border-gray-100 py-2 z-50 animate-scale-in">
                        <div className="px-4 py-3 border-b border-gray-100">
                          <p className="font-semibold text-gray-900">{user.username}</p>
                          <p className="text-sm text-gray-500">{user.email}</p>
                          <span className={`badge mt-1.5 ${user.role === 'admin' ? 'badge-red' : user.role === 'host' ? 'badge-blue' : user.role === 'support' ? 'badge-yellow' : user.role === 'finance' ? 'badge-green' : 'badge-gray'}`}>
                            {{ guest: '房客', host: '房东', admin: '管理员', support: '客服', finance: '财务' }[user.role]}
                          </span>
                        </div>
                        <div className="py-1">
                          <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-gray-700">
                            <User className="w-4 h-4" /> 我的账户
                          </Link>
                          <Link to="/dashboard?tab=favorites" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-gray-700">
                            <Heart className="w-4 h-4" /> 我的收藏
                          </Link>
                          {(user.role === 'host' || user.role === 'admin') && (
                            <Link to="/host" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-gray-700">
                              <LayoutDashboard className="w-4 h-4" /> 房东中心
                            </Link>
                          )}
                          {(user.role === 'admin' || user.role === 'support' || user.role === 'finance') && (
                            <Link to="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-gray-700">
                              <Shield className="w-4 h-4" /> 管理后台
                            </Link>
                          )}
                        </div>
                        <div className="border-t border-gray-100 pt-1">
                          <button onClick={() => { logout(); setMenuOpen(false); navigate('/'); }} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-gray-700 w-full text-left">
                            <LogOut className="w-4 h-4" /> 退出登录
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-ghost text-sm">登录</Link>
                <Link to="/login?register=1" className="btn-primary text-sm !px-5 !py-2.5">注册</Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search */}
      <form onSubmit={handleSearch} className="md:hidden px-4 pb-3">
        <div className="flex items-center bg-gray-50 rounded-xl border border-gray-200">
          <input
            type="text"
            placeholder="搜索目的地、房源..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 px-4 py-2.5 bg-transparent outline-none text-sm"
          />
          <button type="submit" className="mx-2 p-2 bg-coral text-white rounded-lg">
            <Search className="w-4 h-4" />
          </button>
        </div>
      </form>
    </nav>
  );
}
