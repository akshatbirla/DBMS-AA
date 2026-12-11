import api from './api';

const registrationService = {
  registerForEvent: (eventId) => api.post('/registrations', { event_id: eventId }),
  getAllRegistrations: (params) => api.get('/registrations', { params }),
  getMyRegistrations: (params) => api.get('/registrations/my', { params }),
  getEventRegistrations: (eventId, params) => api.get(`/registrations/event/${eventId}`, { params }),
  cancelRegistration: (id) => api.put(`/registrations/${id}/cancel`),
  getRegistrationById: (id) => api.get(`/registrations/${id}`),

  getEventAttendance: (eventId) => api.get(`/attendance/event/${eventId}`),
  markAttendance: (payload) => api.post('/attendance', payload),
  updateAttendance: (id, payload) => api.put(`/attendance/${id}`, payload),

  getMyNotifications: (params) => api.get('/notifications/my', { params }),
  markNotificationRead: (id) => api.put(`/notifications/${id}/read`),
  markAllNotificationsRead: () => api.put('/notifications/read-all'),

  getUsers: (params) => api.get('/users', { params }),
  getUserById: (id) => api.get(`/users/${id}`),
  createUser: (payload) => api.post('/users', payload),
  updateUser: (id, payload) => api.put(`/users/${id}`, payload),
  deleteUser: (id) => api.delete(`/users/${id}`),
  toggleActiveUser: (id) => api.put(`/users/${id}/toggle-active`),
};

export default registrationService;
