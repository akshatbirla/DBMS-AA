import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DashboardCard from '../../components/dashboard/DashboardCard';
import { APP_NAME } from '../../config/app';
import reportService from '../../services/reportService';

export default function Settings() {
  const [tableCount, setTableCount] = useState(null);

  useEffect(() => {
    reportService
      .getDashboard()
      .then((res) => setTableCount(res.data?.totals?.table_count ?? null))
      .catch(() => {});
  }, []);

  return (
    <DashboardLayout
      title="System Settings"
      subtitle="Application configuration and database metadata."
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin/dashboard' },
        { label: 'Settings' },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DashboardCard title="Application Configuration">
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Application Name
              </p>
              <p className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {APP_NAME}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                To rename the portal, update <code className="font-mono">APP_NAME</code> in{' '}
                <code className="font-mono">client/src/config/app.js</code> and{' '}
                <code className="font-mono">server/src/config/app.js</code>.
              </p>
            </div>
          </div>
        </DashboardCard>

        <DashboardCard title="Database Information">
          <div className="space-y-2 text-sm">
            <p>
              <span className="text-slate-500 dark:text-slate-400">Engine:</span>{' '}
              <span className="font-medium">PostgreSQL 15+ (native pg driver)</span>
            </p>
            <p>
              <span className="text-slate-500 dark:text-slate-400">Public Base Tables:</span>{' '}
              <span className="font-medium">{tableCount !== null ? tableCount : '9 (schema.sql)'}</span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
              Demo credentials for local testing are documented in <code className="font-mono">README.md</code> and{' '}
              <code className="font-mono">PROJECT_MASTER.md</code>.
            </p>
          </div>
        </DashboardCard>
      </div>
    </DashboardLayout>
  );
}
