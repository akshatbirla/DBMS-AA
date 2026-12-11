import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { useAuth } from '../../hooks/useAuth';
import { getRoleDashboardPath } from '../../utils/validators';

export default function Unauthorized() {
  const { user, isAuthenticated } = useAuth();
  const target = isAuthenticated ? getRoleDashboardPath(user?.role) : '/';

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          You don&apos;t have access
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          Your current role does not permit viewing this page.
        </p>
        <Link
          to={target}
          className="mt-6 inline-flex items-center px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium min-h-[44px]"
        >
          Back to Dashboard
        </Link>
      </div>
    </PublicLayout>
  );
}
