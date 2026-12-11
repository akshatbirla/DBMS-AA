import { GoogleLogin } from '@react-oauth/google';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import authService from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { getRoleDashboardPath } from '../../utils/validators';

export default function GoogleSignInButton() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  if (!clientId) {
    return null;
  }

  const handleSuccess = async (credentialResponse) => {
    try {
      const res = await authService.googleLogin(credentialResponse.credential);
      const { user, token } = res.data;
      loginSuccess(user, token);
      toast.success(`Welcome, ${user.full_name}!`);

      const redirect = searchParams.get('redirect');
      if (redirect && redirect.startsWith('/')) {
        navigate(redirect, { replace: true });
      } else {
        navigate(getRoleDashboardPath(user.role), { replace: true });
      }
    } catch (err) {
      toast.error(err.message || 'Google sign-in failed');
    }
  };

  return (
    <div className="mt-5">
      <div className="relative flex items-center justify-center my-4">
        <div className="border-t border-slate-200 dark:border-slate-700 w-full" />
        <span className="px-3 text-xs text-slate-400 bg-white dark:bg-slate-800 whitespace-nowrap">
          OR
        </span>
        <div className="border-t border-slate-200 dark:border-slate-700 w-full" />
      </div>
      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => toast.error('Google sign-in was cancelled or failed')}
          width="100%"
        />
      </div>
    </div>
  );
}
