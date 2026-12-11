import { Navigate, Route, Routes, Link } from 'react-router-dom';
import { usePerson } from '../context/PersonContext';
import { getDashboardPath, getRoleLabel } from '../utils/format';
import MainLayout from '../layouts/MainLayout';

import ExploreEvents from '../pages/public/ExploreEvents';
import EventDetails from '../pages/public/EventDetails';
import OrganizerPage from '../pages/public/OrganizerPage';

import UserDashboard from '../pages/user/UserDashboard';
import MyPasses from '../pages/user/MyPasses';
import MyOrders from '../pages/user/MyOrders';
import MyWaitlist from '../pages/user/MyWaitlist';
import Notifications from '../pages/user/Notifications';
import Profile from '../pages/user/Profile';

import OrganizerDashboard from '../pages/organizer/OrganizerDashboard';
import MyEvents from '../pages/organizer/MyEvents';
import EventAttendees from '../pages/organizer/EventAttendees';
import CheckIn from '../pages/organizer/CheckIn';
import EventStats from '../pages/organizer/EventStats';

import AdminDashboard from '../pages/admin/AdminDashboard';
import ManageEvents from '../pages/admin/ManageEvents';
import EventForm from '../pages/admin/EventForm';
import ManageUsers from '../pages/admin/ManageUsers';
import ManageCategories from '../pages/admin/ManageCategories';
import ManageVenues from '../pages/admin/ManageVenues';
import AllOrders from '../pages/admin/AllOrders';
import Insights from '../pages/admin/Insights';
import ActivityLog from '../pages/admin/ActivityLog';
import Settings from '../pages/admin/Settings';

function RoleGate({ allowed, children }) {
  const { currentPerson, loading } = usePerson();
  if (loading) return null;
  const role = currentPerson?.role || 'student';

  if (!allowed.includes(role)) {
    return (
      <MainLayout title="Access Restricted">
        <div className="max-w-lg mx-auto bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-8 text-center space-y-4">
          <h2 className="text-lg font-semibold">Not available for {getRoleLabel(role)}</h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            Switch person from the top-right dropdown to access this section, or return to your dashboard.
          </p>
          <Link
            to={getDashboardPath(role)}
            className="inline-block px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] text-white"
          >
            Go to My Dashboard
          </Link>
        </div>
      </MainLayout>
    );
  }
  return children;
}

function RootRedirect() {
  const { currentPerson } = usePerson();
  return <Navigate to={getDashboardPath(currentPerson?.role || 'admin')} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Public */}
      <Route path="/explore" element={<ExploreEvents />} />
      <Route path="/events/:slug" element={<EventDetails />} />
      <Route path="/organizers/:slug" element={<OrganizerPage />} />

      {/* Student / Participant */}
      <Route path="/user/dashboard" element={<RoleGate allowed={['student']}><UserDashboard /></RoleGate>} />
      <Route path="/user/passes" element={<RoleGate allowed={['student']}><MyPasses /></RoleGate>} />
      <Route path="/user/orders" element={<RoleGate allowed={['student']}><MyOrders /></RoleGate>} />
      <Route path="/user/waitlist" element={<RoleGate allowed={['student']}><MyWaitlist /></RoleGate>} />
      <Route path="/user/notifications" element={<RoleGate allowed={['student']}><Notifications /></RoleGate>} />
      <Route path="/user/profile" element={<RoleGate allowed={['student']}><Profile /></RoleGate>} />

      {/* Organizer */}
      <Route path="/organizer/dashboard" element={<RoleGate allowed={['organizer']}><OrganizerDashboard /></RoleGate>} />
      <Route path="/organizer/events" element={<RoleGate allowed={['organizer']}><MyEvents /></RoleGate>} />
      <Route path="/organizer/events/:id/attendees" element={<RoleGate allowed={['organizer']}><EventAttendees /></RoleGate>} />
      <Route path="/organizer/events/:id/checkin" element={<RoleGate allowed={['organizer']}><CheckIn /></RoleGate>} />
      <Route path="/organizer/events/:id/stats" element={<RoleGate allowed={['organizer']}><EventStats /></RoleGate>} />
      <Route path="/organizer/notifications" element={<RoleGate allowed={['organizer']}><Notifications /></RoleGate>} />
      <Route path="/organizer/profile" element={<RoleGate allowed={['organizer']}><Profile /></RoleGate>} />

      {/* Admin */}
      <Route path="/admin/dashboard" element={<RoleGate allowed={['admin']}><AdminDashboard /></RoleGate>} />
      <Route path="/admin/events" element={<RoleGate allowed={['admin']}><ManageEvents /></RoleGate>} />
      <Route path="/admin/events/new" element={<RoleGate allowed={['admin']}><EventForm /></RoleGate>} />
      <Route path="/admin/events/:id/edit" element={<RoleGate allowed={['admin']}><EventForm /></RoleGate>} />
      <Route path="/admin/events/:id/attendees" element={<RoleGate allowed={['admin']}><EventAttendees /></RoleGate>} />
      <Route path="/admin/events/:id/checkin" element={<RoleGate allowed={['admin']}><CheckIn /></RoleGate>} />
      <Route path="/admin/users" element={<RoleGate allowed={['admin']}><ManageUsers /></RoleGate>} />
      <Route path="/admin/categories" element={<RoleGate allowed={['admin']}><ManageCategories /></RoleGate>} />
      <Route path="/admin/venues" element={<RoleGate allowed={['admin']}><ManageVenues /></RoleGate>} />
      <Route path="/admin/orders" element={<RoleGate allowed={['admin']}><AllOrders /></RoleGate>} />
      <Route path="/admin/insights" element={<RoleGate allowed={['admin']}><Insights /></RoleGate>} />
      <Route path="/admin/activity-log" element={<RoleGate allowed={['admin']}><ActivityLog /></RoleGate>} />
      <Route path="/admin/settings" element={<RoleGate allowed={['admin']}><Settings /></RoleGate>} />
      <Route path="/admin/notifications" element={<RoleGate allowed={['admin']}><Notifications /></RoleGate>} />
      <Route path="/admin/profile" element={<RoleGate allowed={['admin']}><Profile /></RoleGate>} />

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
