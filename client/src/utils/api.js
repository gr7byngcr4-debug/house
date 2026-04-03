const BASE = '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '请求失败');
  return data;
}

export const api = {
  // Auth
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  quickLogin: (role) => request('/auth/quick-login', { method: 'POST', body: JSON.stringify({ role }) }),
  getMe: () => request('/auth/me'),
  updateProfile: (body) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(body) }),

  // Properties
  getProperties: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/properties?${qs}`);
  },
  getProperty: (id) => request(`/properties/${id}`),
  createProperty: (body) => request('/properties', { method: 'POST', body: JSON.stringify(body) }),
  updateProperty: (id, body) => request(`/properties/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteProperty: (id) => request(`/properties/${id}`, { method: 'DELETE' }),
  toggleFavorite: (id) => request(`/properties/${id}/favorite`, { method: 'POST' }),
  getFavorites: () => request('/properties/user/favorites'),

  // Bookings
  createBooking: (body) => request('/bookings', { method: 'POST', body: JSON.stringify(body) }),
  getMyBookings: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/bookings/my?${qs}`);
  },
  getBooking: (id) => request(`/bookings/${id}`),
  updateBookingStatus: (id, body) => request(`/bookings/${id}/status`, { method: 'PUT', body: JSON.stringify(body) }),

  // Reviews
  createReview: (body) => request('/reviews', { method: 'POST', body: JSON.stringify(body) }),
  getPropertyReviews: (propertyId, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/reviews/property/${propertyId}?${qs}`);
  },
  replyReview: (id, reply) => request(`/reviews/${id}/reply`, { method: 'PUT', body: JSON.stringify({ reply }) }),

  // Messages
  getConversations: () => request('/messages/conversations'),
  getMessages: (convId) => request(`/messages/${convId}`),
  sendMessage: (body) => request('/messages', { method: 'POST', body: JSON.stringify(body) }),
  getUnreadCount: () => request('/messages/unread/count'),

  // Dashboard
  getHostDashboard: () => request('/dashboard/host'),
  getGuestDashboard: () => request('/dashboard/guest'),

  // Admin
  getAdminStats: () => request('/admin/stats'),
  getUsers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/users?${qs}`);
  },
  updateUser: (id, body) => request(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  getAdminProperties: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/properties?${qs}`);
  },
  updateAdminProperty: (id, body) => request(`/admin/properties/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  getAdminBookings: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/bookings?${qs}`);
  },
  getRevenueChart: () => request('/admin/revenue-chart'),
  getSettlements: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/settlements?${qs}`);
  },

  // Coupons
  getCoupons: () => request('/coupons'),
  validateCoupon: (code, amount) => request('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, amount }) }),
  createCoupon: (body) => request('/coupons', { method: 'POST', body: JSON.stringify(body) }),
  updateCoupon: (id, body) => request(`/coupons/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  applyCoupon: (code, booking_id) => request('/coupons/apply', { method: 'POST', body: JSON.stringify({ code, booking_id }) }),

  // Availability
  getPropertyAvailability: (propertyId, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/availability/property/${propertyId}?${qs}`);
  },
  checkAvailability: (propertyId, checkIn, checkOut) => {
    return request(`/availability/check/${propertyId}?check_in=${checkIn}&check_out=${checkOut}`);
  },
  setAvailability: (propertyId, dates) => request(`/availability/property/${propertyId}`, { method: 'POST', body: JSON.stringify({ dates }) }),
  getBlockedDates: (propertyId) => request(`/availability/blocked/${propertyId}`),

  // Notifications
  getNotifications: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/notifications?${qs}`);
  },
  getUnreadNotifCount: () => request('/notifications/unread'),
  markNotifRead: (id) => request(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllNotifRead: () => request('/notifications/read-all', { method: 'PUT' }),
  deleteNotification: (id) => request(`/notifications/${id}`, { method: 'DELETE' }),

  // Refunds
  createRefund: (body) => request('/refunds', { method: 'POST', body: JSON.stringify(body) }),
  getRefunds: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/refunds?${qs}`);
  },
  updateRefund: (id, body) => request(`/refunds/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  getMyRefunds: () => request('/refunds/my'),
};
