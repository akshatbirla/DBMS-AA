export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const indianPhoneRegex = /^(\+91[\-\s]?)?[6-9]\d{9}$/;

export const validateEmail = (email) => {
  if (!email || !email.trim()) return 'Email is required';
  if (!emailRegex.test(email.trim())) return 'Enter a valid email address';
  return '';
};

export const validatePassword = (password) => {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  return '';
};

export const validatePhone = (phone) => {
  if (!phone || !phone.trim()) return '';
  if (!indianPhoneRegex.test(phone.trim())) return 'Enter a valid 10-digit Indian phone number';
  return '';
};

export const validateFullName = (name) => {
  if (!name || name.trim().length < 3) return 'Full name must be at least 3 characters';
  return '';
};

export const getRoleDashboardPath = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'organizer') return '/organizer/dashboard';
  return '/user/dashboard';
};

export const getRoleDisplayName = (role) => {
  if (role === 'student') return 'Participant';
  if (role === 'organizer') return 'Organizer';
  if (role === 'admin') return 'Admin';
  return role;
};
