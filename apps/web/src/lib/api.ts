import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('petty_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem('petty_refresh');
        if (!refresh) throw new Error('No refresh token');
        const { data } = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/auth/refresh`,
          { refreshToken: refresh },
        );
        localStorage.setItem('petty_token', data.accessToken);
        localStorage.setItem('petty_refresh', data.refreshToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        localStorage.removeItem('petty_token');
        localStorage.removeItem('petty_refresh');
        if (typeof window !== 'undefined') window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export const authApi = {
  sendOtp: (phone: string) => api.post('/auth/send-otp', { phone }),
  verifyOtp: (phone: string, code: string) => api.post('/auth/verify-otp', { phone, code }),
  refresh: (refreshToken: string) => api.post('/auth/refresh', { refreshToken }),
  logout: () => api.post('/auth/logout'),
};

export const usersApi = {
  getMe: () => api.get('/users/me'),
  updateMe: (data: any) => api.patch('/users/me', data),
  getDashboard: () => api.get('/users/me/dashboard'),
  submitVerification: (data: any) => api.post('/users/me/verification', data),
  getVerification: () => api.get('/users/me/verification'),
};

export const sittersApi = {
  search: (params: any) => api.get('/sitters/search', { params }),
  getById: (id: string) => api.get(`/sitters/${id}`),
  getTop: (city: string) => api.get('/sitters/top', { params: { city } }),
  createProfile: (data: any) => api.post('/sitters/profile', data),
  updateProfile: (data: any) => api.patch('/sitters/profile', data),
  addService: (data: any) => api.post('/sitters/services', data),
  updateService: (id: string, data: any) => api.patch(`/sitters/services/${id}`, data),
  setAvailability: (data: any) => api.post('/sitters/availability', data),
  getAvailability: (sitterId: string, month: number, year: number) =>
    api.get(`/sitters/availability/${sitterId}`, { params: { month, year } }),
};

export const petsApi = {
  getAll: () => api.get('/pets'),
  create: (data: any) => api.post('/pets', data),
  update: (id: string, data: any) => api.patch(`/pets/${id}`, data),
  delete: (id: string) => api.delete(`/pets/${id}`),
};

export const bookingsApi = {
  create: (data: any) => api.post('/bookings', data),
  getOwnerBookings: (params?: any) => api.get('/bookings', { params }),
  getSitterBookings: (params?: any) => api.get('/bookings/sitter', { params }),
  getById: (id: string) => api.get(`/bookings/${id}`),
  getStats: () => api.get('/bookings/stats'),
  accept: (id: string) => api.patch(`/bookings/${id}/accept`),
  decline: (id: string, reason?: string) => api.patch(`/bookings/${id}/decline`, { reason }),
  cancel: (id: string, reason: string) => api.patch(`/bookings/${id}/cancel`, { reason }),
  start: (id: string) => api.patch(`/bookings/${id}/start`),
  complete: (id: string) => api.patch(`/bookings/${id}/complete`),
};

export const paymentsApi = {
  initiate: (bookingId: string, method: string) =>
    api.post('/payments/initiate', { bookingId, method }),
  getByBooking: (bookingId: string) => api.get(`/payments/booking/${bookingId}`),
};

export const messagesApi = {
  getByBooking: (bookingId: string, params?: any) =>
    api.get(`/messages/booking/${bookingId}`, { params }),
  send: (bookingId: string, data: any) => api.post(`/messages/booking/${bookingId}`, data),
};

export const reviewsApi = {
  create: (data: any) => api.post('/reviews', data),
  getSitterReviews: (sitterId: string, params?: any) =>
    api.get(`/reviews/sitter/${sitterId}`, { params }),
  getSitterBreakdown: (sitterId: string) => api.get(`/reviews/sitter/${sitterId}/breakdown`),
  getBookingReview: (bookingId: string) => api.get(`/reviews/booking/${bookingId}`),
};

export const notificationsApi = {
  getAll: (params?: any) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const disputesApi = {
  raise: (data: any) => api.post('/disputes', data),
  getMyDisputes: () => api.get('/disputes/my'),
  getByBooking: (bookingId: string) => api.get(`/disputes/${bookingId}/booking`),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params?: any) => api.get('/admin/users', { params }),
  suspendUser: (id: string, reason: string) =>
    api.patch(`/admin/users/${id}/suspend`, { reason }),
  activateUser: (id: string) => api.patch(`/admin/users/${id}/activate`),
  getVerificationQueue: (status?: string) =>
    api.get('/admin/verifications', { params: { status } }),
  approveVerification: (id: string) => api.patch(`/admin/verifications/${id}/approve`),
  rejectVerification: (id: string, reason: string) =>
    api.patch(`/admin/verifications/${id}/reject`, { reason }),
  getBookings: (params?: any) => api.get('/admin/bookings', { params }),
  getRevenue: (startDate: string, endDate: string) =>
    api.get('/admin/revenue', { params: { startDate, endDate } }),
  getPendingPayouts: () => api.get('/admin/payouts/pending'),
  processPayout: (id: string, bankRef: string) =>
    api.patch(`/admin/payouts/${id}/process`, { bankRef }),
  getFlaggedReviews: () => api.get('/admin/reviews/flagged'),
  removeReview: (id: string) => api.patch(`/admin/reviews/${id}/remove`),
};

export const uploadsApi = {
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/uploads/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadPetPhotos: (files: File[]) => {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    return api.post('/uploads/pet-photos', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadVerification: (files: File[]) => {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    return api.post('/uploads/verification', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default api;
