import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { usePerson } from '../../context/PersonContext';
import MainLayout from '../../layouts/MainLayout';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ConfirmationDialog from '../../components/ConfirmationDialog';

export default function ManageUsers() {
  const { loadPersonas } = usePerson();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get('/users', { params: { limit: 50 } })
      .then((r) => setUsers(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRoleChange = async (id, role) => {
    try {
      await api.put(`/users/${id}/role`, { role });
      toast.success('Role updated');
      await loadPersonas();
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Role update failed');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/users/${deleteTarget.id}`);
      toast.success('User deleted');
      setDeleteTarget(null);
      await loadPersonas();
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete user');
    }
  };

  const columns = [
    { key: 'name', label: 'Name', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'email', label: 'Email' },
    { key: 'department', label: 'Dept', render: (r) => r.department || '—' },
    {
      key: 'role',
      label: 'Role',
      render: (r) => (
        <div className="flex items-center gap-2">
          <StatusBadge value={r.role} />
          <select
            value={r.role}
            onChange={(e) => handleRoleChange(r.id, e.target.value)}
            className="text-xs rounded border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-1.5 py-1"
          >
            <option value="student">Participant</option>
            <option value="organizer">Organizer</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <button type="button" onClick={() => setDeleteTarget(r)} className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20">
          <Trash2 className="w-4 h-4 text-[#DC2626]" />
        </button>
      ),
    },
  ];

  return (
    <MainLayout title="Manage Users">
      {loading ? <LoadingSkeleton rows={5} /> : <DataTable columns={columns} data={users} />}
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete User"
        message={`Delete "${deleteTarget?.name}"? Users with existing orders cannot be deleted.`}
        confirmText="Delete"
      />
    </MainLayout>
  );
}
