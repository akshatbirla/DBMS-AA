import api from './api';

const eventService = {
  getEvents: (params) => api.get('/events', { params }),
  getOrganizerEvents: (params) => api.get('/events/organizer/assigned', { params }),
  getEventById: (id) => api.get(`/events/${id}`),
  createEvent: (payload) => api.post('/events', payload),
  updateEvent: (id, payload) => api.put(`/events/${id}`, payload),
  deleteEvent: (id) => api.delete(`/events/${id}`),

  publishEvent: (id) => api.put(`/events/${id}/publish`),
  openRegistration: (id) => api.put(`/events/${id}/open-registration`),
  closeRegistration: (id) => api.put(`/events/${id}/close-registration`),
  startEvent: (id) => api.put(`/events/${id}/start`),
  completeEvent: (id) => api.put(`/events/${id}/complete`),
  cancelEvent: (id) => api.put(`/events/${id}/cancel`),

  getEventOrganizers: (id) => api.get(`/events/${id}/organizers`),
  assignOrganizer: (id, organizerId) => api.post(`/events/${id}/organizers`, { organizer_id: organizerId }),
  removeOrganizer: (id, organizerId) => api.delete(`/events/${id}/organizers/${organizerId}`),

  getCategories: () => api.get('/categories'),
  createCategory: (payload) => api.post('/categories', payload),
  updateCategory: (id, payload) => api.put(`/categories/${id}`, payload),
  deleteCategory: (id) => api.delete(`/categories/${id}`),
};

export default eventService;
