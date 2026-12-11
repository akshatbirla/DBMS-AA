import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import RoleGuard from './RoleGuard';

// Public pages
import Landing from '../pages/public/Landing';
import EventDiscovery from '../pages/public/EventDiscovery';
import EventDetailsPublic from '../pages/public/EventDetailsPublic';
import Unauthorized from '../pages/public/Unauthorized';
import NotFound from '../pages/public/NotFound';

// Auth pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';

// Student / User pages
import UserDashboard from '../pages/user/UserDashboard';
import MyEvents from '../pages/user/MyEvents';
import Notifications from '../pages/user/Notifications';
import Profile from '../pages/user/Profile';

// Admin pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import EventManagement from '../pages/admin/EventManagement';
import EventCreate from '../pages/admin/EventCreate';
import EventEdit from '../pages/admin/EventEdit';
import EventDetails from '../pages/admin/EventDetails';
import CategoryManagement from '../pages/admin/CategoryManagement';
import UserManagement from '../pages/admin/UserManagement';
import RegistrationManagement from '../pages/admin/RegistrationManagement';
import AttendanceManagement from '../pages/admin/AttendanceManagement';
import Reports from '../pages/admin/Reports';
import Settings from '../pages/admin/Settings';

// Organizer pages
import OrganizerDashboard from '../pages/organizer/OrganizerDashboard';
import OrganizerEvents from '../pages/organizer/OrganizerEvents';
import OrganizerEventDetails from '../pages/organizer/OrganizerEventDetails';
import OrganizerParticipants from '../pages/organizer/OrganizerParticipants';
import OrganizerAttendance from '../pages/organizer/OrganizerAttendance';
import OrganizerProfile from '../pages/organizer/OrganizerProfile';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/events" element={<EventDiscovery />} />
      <Route path="/events/:id" element={<EventDetailsPublic />} />
      <Route path="/unauthorized" element={<Unauthorized />} />
      <Route path="/404" element={<NotFound />} />

      {/* Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Student / Participant */}
      <Route
        path="/user/dashboard"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['student']}>
              <UserDashboard />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/my-events"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['student']}>
              <MyEvents />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/notifications"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['student']}>
              <Notifications />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/profile"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['student']}>
              <Profile />
            </RoleGuard>
          </ProtectedRoute>
        }
      />

      {/* Admin */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <AdminDashboard />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <EventManagement />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events/create"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <EventCreate />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events/:id"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <EventDetails />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events/:id/edit"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <EventEdit />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/categories"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <CategoryManagement />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <UserManagement />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/registrations"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <RegistrationManagement />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/attendance"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <AttendanceManagement />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <Reports />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['admin']}>
              <Settings />
            </RoleGuard>
          </ProtectedRoute>
        }
      />

      {/* Organizer */}
      <Route
        path="/organizer/dashboard"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['organizer']}>
              <OrganizerDashboard />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/organizer/events"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['organizer']}>
              <OrganizerEvents />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/organizer/events/:id"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['organizer']}>
              <OrganizerEventDetails />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/organizer/events/:id/participants"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['organizer']}>
              <OrganizerParticipants />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/organizer/events/:id/attendance"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['organizer']}>
              <OrganizerAttendance />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/organizer/profile"
        element={
          <ProtectedRoute>
            <RoleGuard allowedRoles={['organizer']}>
              <OrganizerProfile />
            </RoleGuard>
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
