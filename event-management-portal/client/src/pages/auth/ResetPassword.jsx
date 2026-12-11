import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PublicLayout from '../../components/layout/PublicLayout';
import FormInput from '../../components/common/FormInput';
import authService from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { getRoleDashboardPath, validatePassword } from '../../utils/validators';

export default function ResetPassword() {
  const { isAuthenticated, user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getRoleDashboardPath(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!token.trim()) next.token = 'Reset token is required';
    const passErr = validatePassword(newPassword);
    if (passErr) next.newPassword = passErr;

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      await authService.resetPassword({ token: token.trim(), newPassword });
      toast.success('Password reset successfully. Please login.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Reset failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Reset Password
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Enter a new password for your account.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <FormInput
              label="Reset Token"
              name="token"
              value={token}
              onChange={(e) => {
                setToken(e.target.value);
                setErrors((p) => ({ ...p, token: '' }));
              }}
              placeholder="Paste reset token"
              error={errors.token}
              required
            />

            <FormInput
              label="New Password"
              name="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setErrors((p) => ({ ...p, newPassword: '' }));
              }}
              placeholder="Minimum 8 characters"
              error={errors.newPassword}
              required
            />

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors disabled:opacity-50 min-h-[44px]"
            >
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            <Link to="/login" className="font-medium text-primary hover:text-primary-hover">
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
