import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/common/FormInput';
import SelectInput from '../../components/common/SelectInput';
import DeleteConfirmModal from '../../components/modals/DeleteConfirmModal';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../hooks/useAuth';
import registrationService from '../../services/registrationService';
import {
  getRoleDisplayName,
  validateEmail,
  validateFullName,
  validatePassword,
} from '../../utils/validators';

const ROLE_OPTIONS = [
  { value: 'student', label: 'Participant (student)' },
  { value: 'organizer', label: 'Organizer' },
  { value: 'admin', label: 'Admin' },
];

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    organization: '',
    department: '',
    role: 'student',
  });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await registrationService.getUsers({
        search: debouncedSearch || undefined,
        role: role || undefined,
        page,
        limit: 10,
      });
      setUsers(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, role, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      full_name: '',
      email: '',
      password: '',
      phone: '',
      organization: '',
      department: '',
      role: 'student',
    });
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setForm({
      full_name: u.full_name,
      email: u.email,
      password: '',
      phone: u.phone || '',
      organization: u.organization || '',
      department: u.department || '',
      role: u.role,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nameErr = validateFullName(form.full_name);
    if (nameErr) return toast.error(nameErr);

    if (!editing) {
      const emailErr = validateEmail(form.email);
      if (emailErr) return toast.error(emailErr);
      const passErr = validatePassword(form.password);
      if (passErr) return toast.error(passErr);
    }

    setSaving(true);
    try {
      if (editing) {
        await registrationService.updateUser(editing.id, {
          full_name: form.full_name,
          phone: form.phone,
          organization: form.organization,
          department: form.department,
          role: form.role,
        });
        toast.success('User updated');
      } else {
        await registrationService.createUser(form);
        toast.success('User created');
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u) => {
    try {
      await registrationService.toggleActiveUser(u.id);
      toast.success(`User ${u.is_active ? 'deactivated' : 'activated'}`);
      await loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await registrationService.deleteUser(deleteTarget.id);
      toast.success('User deleted');
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to delete user');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'full_name', label: 'Name' },
    { key: 'email', label: 'Email' },
    {
      key: 'role',
      label: 'Role',
      render: (r) => <span className="font-medium">{getRoleDisplayName(r.role)}</span>,
    },
    { key: 'department', label: 'Department' },
    {
      key: 'is_active',
      label: 'Status',
      render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => {
        const isSelf = r.id === currentUser?.id;
        return (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="text-xs font-medium text-primary hover:underline"
            >
              Edit
            </button>
            {!isSelf && (
              <>
                <button
                  type="button"
                  onClick={() => handleToggleActive(r)}
                  className="text-xs font-medium text-amber-600 hover:underline"
                >
                  {r.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(r)}
                  className="text-xs font-medium text-red-600 hover:underline inline-flex items-center gap-0.5"
                >
                  <Trash2 className="w-3 h-3" />
                  Delete
                </button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DashboardLayout
      title="User Management"
      subtitle="Create and manage admin, organizer, and participant accounts."
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin/dashboard' },
        { label: 'Users' },
      ]}
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Create User
        </button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 max-w-2xl">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search name or email..."
        />
        <FilterDropdown
          value={role}
          onChange={(v) => {
            setRole(v);
            setPage(1);
          }}
          allLabel="All Roles"
          options={ROLE_OPTIONS}
        />
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
        emptyTitle="No users found"
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit User' : 'Create User'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              data-primary-action="true"
              disabled={saving}
              onClick={handleSave}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-primary hover:bg-primary-hover text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormInput
            label="Full Name"
            name="full_name"
            value={form.full_name}
            onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
            required
          />
          {!editing && (
            <>
              <FormInput
                label="Email"
                name="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
              <FormInput
                label="Password"
                name="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Minimum 8 characters"
                required
              />
            </>
          )}
          <div className="grid grid-cols-2 gap-3">
            <SelectInput
              label="Role"
              name="role"
              value={form.role}
              disabled={editing?.id === currentUser?.id}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              options={ROLE_OPTIONS}
              required
            />
            <FormInput
              label="Department"
              name="department"
              value={form.department}
              onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
            <FormInput
              label="Organization"
              name="organization"
              value={form.organization}
              onChange={(e) => setForm((p) => ({ ...p, organization: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete User"
        message={`Permanently delete user "${deleteTarget?.full_name}"?`}
        loading={deleting}
      />
    </DashboardLayout>
  );
}
