import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PublicLayout from '../../components/layout/PublicLayout';
import FormInput from '../../components/common/FormInput';
import authService from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { getRoleDashboardPath, validateEmail } from '../../utils/validators';

export default function ForgotPassword() {
  const { isAuthenticated, user } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoToken, setDemoToken] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getRoleDashboardPath(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.forgotPassword({ email });
      setSubmitted(true);
      setEmailSent(Boolean(res.emailSent));
      setDemoToken(res.resetToken || '');
      toast.success(res.message || 'Reset request processed');
    } catch (err) {
      toast.error(err.message || 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Forgot Password
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Enter your account email to generate a password reset token.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <FormInput
              label="Email Address"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              placeholder="you@example.com"
              error={error}
              required
            />

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors disabled:opacity-50 min-h-[44px]"
            >
              {submitting ? 'Sending...' : 'Request Reset Link'}
            </button>
          </form>

          {submitted && (
            <div className="mt-6 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                {emailSent
                  ? `A password reset email has been sent to ${email}. Please check your inbox.`
                  : `If an account exists for ${email}, a reset link has been generated.`}
              </p>
              {demoToken && (
                <>
                  <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                    Demo mode — no email service configured. Use the button below to reset:
                  </p>
                  <p className="text-[11px] font-mono break-all bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700">
                    {demoToken}
                  </p>
                  <Link
                    to={`/reset-password?token=${encodeURIComponent(demoToken)}`}
                    className="block w-full text-center py-2 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium"
                  >
                    Go to Reset Page
                  </Link>
                </>
              )}
            </div>
          )}

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Remembered your password?{' '}
            <Link to="/login" className="font-medium text-primary hover:text-primary-hover">
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
