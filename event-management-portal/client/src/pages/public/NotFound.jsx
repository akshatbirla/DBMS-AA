import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <p className="text-5xl font-bold text-primary">404</p>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-3">
          Page Not Found
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium min-h-[44px]"
        >
          Back to Home
        </Link>
      </div>
    </PublicLayout>
  );
}
