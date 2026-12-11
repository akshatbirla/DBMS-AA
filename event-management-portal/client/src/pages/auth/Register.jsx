import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PublicLayout from '../../components/layout/PublicLayout';
import FormInput from '../../components/common/FormInput';
import SelectInput from '../../components/common/SelectInput';
import GoogleSignInButton from '../../components/auth/GoogleSignInButton';
import authService from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import {
  getRoleDashboardPath,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../../utils/validators';
import { APP_NAME } from '../../config/app';

const YEAR_OPTIONS = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
  { value: '5', label: '5th Year' },
];

export default function Register() {
  const { isAuthenticated, user, loginSuccess } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    organization: '',
    department: '',
    academic_year: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getRoleDashboardPath(user.role)} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    const nameErr = validateFullName(form.full_name);
    if (nameErr) next.full_name = nameErr;
    const emailErr = validateEmail(form.email);
    if (emailErr) next.email = emailErr;
    const passErr = validatePassword(form.password);
    if (passErr) next.password = passErr;
    const phoneErr = validatePhone(form.phone);
    if (phoneErr) next.phone = phoneErr;

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.register({
        ...form,
        academic_year: form.academic_year ? parseInt(form.academic_year, 10) : undefined,
      });
      const { user: newUser, token } = res.data;
      loginSuccess(newUser, token);
      toast.success(`Welcome to ${APP_NAME}, ${newUser.full_name}!`);
      navigate('/user/dashboard', { replace: true });
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      toast.error(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Create Participant Account
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Register once to explore and join events on {APP_NAME}.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <FormInput
              label="Full Name"
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              placeholder="e.g., Ananya Gupta"
              error={errors.full_name}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormInput
                label="Email Address"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                error={errors.email}
                required
              />
              <FormInput
                label="Phone Number"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="9876543210"
                error={errors.phone}
              />
            </div>

            <FormInput
              label="Password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              error={errors.password}
              required
            />

            <FormInput
              label="Organization / College"
              name="organization"
              value={form.organization}
              onChange={handleChange}
              placeholder="e.g., Acropolis Institute of Technology & Research"
              error={errors.organization}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormInput
                label="Course / Department"
                name="department"
                value={form.department}
                onChange={handleChange}
                placeholder="e.g., CSE"
                error={errors.department}
              />
              <SelectInput
                label="Academic Year"
                name="academic_year"
                value={form.academic_year}
                onChange={handleChange}
                options={YEAR_OPTIONS}
                placeholder="Select year"
                error={errors.academic_year}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors disabled:opacity-50 min-h-[44px]"
            >
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <GoogleSignInButton />

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-primary hover:text-primary-hover">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
