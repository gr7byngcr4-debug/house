import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../utils/api.js';
import { MessageCircle, Send, ArrowLeft, User } from 'lucide-react';

export default function MessagesPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => { loadConversations(); }, []);

  useEffect(() => {
    if (activeConv) loadMessages(activeConv);
  }, [activeConv]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const data = await api.getConversations();
      setConversations(data);
      if (data.length > 0 && !activeConv) setActiveConv(data[0].conversation_id);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const loadMessages = async (convId) => {
    try {
      const data = await api.getMessages(convId);
      setMessages(data);
    } catch (e) { console.error(e); }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !activeConv) return;
    setSending(true);
    try {
      const conv = conversations.find(c => c.conversation_id === activeConv);
      if (!conv) return;
      await api.sendMessage({ receiver_id: conv.other_user_id, content: newMsg });
      setNewMsg('');
      loadMessages(activeConv);
      loadConversations();
    } catch (e) { alert(e.message); }
    setSending(false);
  };

  const activeConvData = conversations.find(c => c.conversation_id === activeConv);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold mb-6">消息中心</h1>
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ height: 'calc(100vh - 200px)', minHeight: '500px' }}>
        <div className="flex h-full">
          {/* Conversation List */}
          <div className={`w-full sm:w-80 border-r border-gray-100 flex flex-col ${activeConv ? 'hidden sm:flex' : 'flex'}`}>
            <div className="p-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">对话</h2>
            </div>
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="p-4 space-y-4">
                  {Array(4).fill(0).map((_, i) => (
                    <div key={i} className="animate-pulse flex gap-3">
                      <div className="w-12 h-12 bg-gray-200 rounded-full" />
                      <div className="flex-1"><div className="h-4 bg-gray-200 rounded w-3/4 mb-2" /><div className="h-3 bg-gray-200 rounded w-1/2" /></div>
                    </div>
                  ))}
                </div>
              ) : conversations.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <MessageCircle className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                  <p>暂无消息</p>
                </div>
              ) : (
                conversations.map(c => (
                  <button key={c.conversation_id} onClick={() => setActiveConv(c.conversation_id)}
                    className={`w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors text-left ${activeConv === c.conversation_id ? 'bg-coral/5 border-l-2 border-coral' : ''}`}>
                    <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center shrink-0">
                      {c.other_avatar ? <img src={c.other_avatar} alt="" className="w-full h-full rounded-full object-cover" /> : <User className="w-5 h-5 text-gray-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="font-medium truncate">{c.other_name}</p>
                        <span className="text-xs text-gray-400 shrink-0">{c.last_time?.slice(5, 16)}</span>
                      </div>
                      <p className="text-sm text-gray-500 truncate">{c.last_message}</p>
                    </div>
                    {c.unread > 0 && <span className="w-5 h-5 bg-coral text-white text-xs rounded-full flex items-center justify-center shrink-0">{c.unread}</span>}
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Messages */}
          <div className={`flex-1 flex flex-col ${!activeConv ? 'hidden sm:flex' : 'flex'}`}>
            {activeConv && activeConvData ? (
              <>
                {/* Header */}
                <div className="p-4 border-b border-gray-100 flex items-center gap-3">
                  <button onClick={() => setActiveConv(null)} className="sm:hidden p-1"><ArrowLeft className="w-5 h-5" /></button>
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                    {activeConvData.other_avatar ? <img src={activeConvData.other_avatar} alt="" className="w-full h-full rounded-full object-cover" /> : <User className="w-4 h-4 text-gray-400" />}
                  </div>
                  <div>
                    <p className="font-semibold">{activeConvData.other_name}</p>
                    <p className="text-xs text-gray-400">在线</p>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map(m => {
                    const isMine = m.sender_id === user.id;
                    return (
                      <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] ${isMine ? 'order-2' : ''}`}>
                          {!isMine && (
                            <div className="flex items-center gap-2 mb-1">
                              <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center">
                                {m.sender_avatar ? <img src={m.sender_avatar} alt="" className="w-full h-full rounded-full object-cover" /> : <User className="w-3 h-3 text-gray-400" />}
                              </div>
                              <span className="text-xs text-gray-400">{m.sender_name}</span>
                            </div>
                          )}
                          <div className={`px-4 py-2.5 rounded-2xl text-sm ${isMine ? 'bg-coral text-white rounded-br-md' : 'bg-gray-100 text-gray-900 rounded-bl-md'}`}>
                            {m.content}
                          </div>
                          <p className={`text-xs text-gray-400 mt-1 ${isMine ? 'text-right' : ''}`}>{m.created_at?.slice(11, 16)}</p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <form onSubmit={handleSend} className="p-4 border-t border-gray-100">
                  <div className="flex items-center gap-3">
                    <input type="text" value={newMsg} onChange={e => setNewMsg(e.target.value)} placeholder="输入消息..." className="flex-1 input-field !py-2.5" />
                    <button type="submit" disabled={sending || !newMsg.trim()} className="btn-primary !p-3 rounded-xl">
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-200" />
                  <p className="text-lg">选择一个对话开始聊天</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
