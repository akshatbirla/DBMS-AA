import { useState } from 'react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DashboardCard from '../../components/dashboard/DashboardCard';
import FormInput from '../../components/common/FormInput';
import SelectInput from '../../components/common/SelectInput';
import { useAuth } from '../../hooks/useAuth';
import registrationService from '../../services/registrationService';
import {
  getRoleDashboardPath,
  getRoleDisplayName,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../../utils/validators';

const YEAR_OPTIONS = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
  { value: '5', label: '5th Year' },
];

export default function Profile() {
  const { user, updateUser } = useAuth();

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    organization: user?.organization || '',
    department: user?.department || '',
    academic_year: user?.academic_year ? String(user.academic_year) : '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
  });
  const [passErrors, setPassErrors] = useState({});
  const [savingPass, setSavingPass] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const next = {};
    const nameErr = validateFullName(form.full_name);
    if (nameErr) next.full_name = nameErr;
    const phoneErr = validatePhone(form.phone);
    if (phoneErr) next.phone = phoneErr;

    if (Object.keys(next).length > 0) {
      setProfileErrors(next);
      return;
    }

    setSavingProfile(true);
    try {
      const res = await registrationService.updateUser(user.id, {
        ...form,
        academic_year: form.academic_year ? parseInt(form.academic_year, 10) : null,
      });
      updateUser(res.data);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.message || 'Could not update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    const next = {};
    if (!passwords.current_password) next.current_password = 'Current password is required';
    const newErr = validatePassword(passwords.new_password);
    if (newErr) next.new_password = newErr;

    if (Object.keys(next).length > 0) {
      setPassErrors(next);
      return;
    }

    setSavingPass(true);
    try {
      await registrationService.updateUser(user.id, passwords);
      setPasswords({ current_password: '', new_password: '' });
      toast.success('Password updated successfully');
    } catch (err) {
      toast.error(err.message || 'Could not update password');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <DashboardLayout
      title="My Profile"
      subtitle="Manage your personal information and account password."
      breadcrumbs={[
        { label: 'Dashboard', to: getRoleDashboardPath(user?.role) },
        { label: 'Profile' },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DashboardCard title="Personal Information">
          <form onSubmit={handleProfileSave} className="space-y-4">
            <FormInput
              label="Full Name"
              name="full_name"
              value={form.full_name}
              onChange={(e) => {
                setForm((p) => ({ ...p, full_name: e.target.value }));
                setProfileErrors((p) => ({ ...p, full_name: '' }));
              }}
              error={profileErrors.full_name}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormInput label="Email" name="email" value={user?.email || ''} disabled />
              <FormInput
                label="Role"
                name="role"
                value={getRoleDisplayName(user?.role)}
                disabled
              />
            </div>

            <FormInput
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={(e) => {
                setForm((p) => ({ ...p, phone: e.target.value }));
                setProfileErrors((p) => ({ ...p, phone: '' }));
              }}
              error={profileErrors.phone}
            />

            <FormInput
              label="Organization"
              name="organization"
              value={form.organization}
              onChange={(e) => setForm((p) => ({ ...p, organization: e.target.value }))}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormInput
                label="Department"
                name="department"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
              />
              {user?.role === 'student' && (
                <SelectInput
                  label="Academic Year"
                  name="academic_year"
                  value={form.academic_year}
                  onChange={(e) => setForm((p) => ({ ...p, academic_year: e.target.value }))}
                  options={YEAR_OPTIONS}
                />
              )}
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium disabled:opacity-50 min-h-[44px]"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </DashboardCard>

        <DashboardCard title="Change Password">
          <form onSubmit={handlePasswordSave} className="space-y-4">
            <FormInput
              label="Current Password"
              name="current_password"
              type="password"
              value={passwords.current_password}
              onChange={(e) => {
                setPasswords((p) => ({ ...p, current_password: e.target.value }));
                setPassErrors((p) => ({ ...p, current_password: '' }));
              }}
              error={passErrors.current_password}
              required
            />
            <FormInput
              label="New Password"
              name="new_password"
              type="password"
              value={passwords.new_password}
              onChange={(e) => {
                setPasswords((p) => ({ ...p, new_password: e.target.value }));
                setPassErrors((p) => ({ ...p, new_password: '' }));
              }}
              placeholder="Minimum 8 characters"
              error={passErrors.new_password}
              required
            />
            <button
              type="submit"
              disabled={savingPass}
              className="px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium disabled:opacity-50 min-h-[44px]"
            >
              {savingPass ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </DashboardCard>
      </div>
    </DashboardLayout>
  );
}
