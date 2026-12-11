import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PublicLayout from '../../components/layout/PublicLayout';
import FormInput from '../../components/common/FormInput';
import GoogleSignInButton from '../../components/auth/GoogleSignInButton';
import authService from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { getRoleDashboardPath, validateEmail } from '../../utils/validators';
import { APP_NAME } from '../../config/app';

export default function Login() {
  const { isAuthenticated, user, loginSuccess } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getRoleDashboardPath(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const emailErr = validateEmail(email);
    if (emailErr) nextErrors.email = emailErr;
    if (!password) nextErrors.password = 'Password is required';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.login({ email, password });
      const { user: loggedInUser, token } = res.data;
      loginSuccess(loggedInUser, token);
      toast.success(`Welcome back, ${loggedInUser.full_name}!`);

      const redirect = searchParams.get('redirect');
      if (redirect && redirect.startsWith('/')) {
        navigate(redirect, { replace: true });
      } else {
        navigate(getRoleDashboardPath(loggedInUser.role), { replace: true });
      }
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Sign in to {APP_NAME}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Enter your credentials to access your dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <FormInput
              label="Email Address"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: '' }));
              }}
              placeholder="you@example.com"
              error={errors.email}
              required
            />

            <FormInput
              label="Password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: '' }));
              }}
              placeholder="••••••••"
              error={errors.password}
              required
            />

            <div className="flex items-center justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-primary hover:text-primary-hover"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors disabled:opacity-50 min-h-[44px]"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <GoogleSignInButton />

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-medium text-primary hover:text-primary-hover">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
