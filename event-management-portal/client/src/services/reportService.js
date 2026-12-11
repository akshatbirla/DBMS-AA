import api from './api';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const downloadAuthenticatedCsv = async (path, filename) => {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    throw new Error('Failed to export CSV');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const reportService = {
  getDashboard: () => api.get('/reports/dashboard'),
  getOrganizerDashboard: () => api.get('/reports/organizer-dashboard'),
  getEventStatistics: () => api.get('/reports/event-statistics'),
  getAttendanceReport: () => api.get('/reports/attendance'),
  getMonthlyRegistrations: () => api.get('/reports/monthly-registrations'),
  getPopularEvents: () => api.get('/reports/popular-events'),
  getCategoryWise: () => api.get('/reports/category-wise'),
  exportEventsCsv: () => downloadAuthenticatedCsv('/reports/export/events.csv', 'events_report.csv'),
  exportRegistrationsCsv: () =>
    downloadAuthenticatedCsv('/reports/export/registrations.csv', 'registrations_report.csv'),
};

export default reportService;
