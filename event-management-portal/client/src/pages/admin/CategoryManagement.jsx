import { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/common/FormInput';
import DeleteConfirmModal from '../../components/modals/DeleteConfirmModal';
import eventService from '../../services/eventService';

export default function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ category_name: '', description: '' });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventService.getCategories();
      setCategories(res.data || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setForm({ category_name: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({ category_name: cat.category_name, description: cat.description || '' });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.category_name.trim() || form.category_name.trim().length < 2) {
      toast.error('Category name must be at least 2 characters');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await eventService.updateCategory(editing.id, form);
        toast.success('Category updated');
      } else {
        await eventService.createCategory(form);
        toast.success('Category created');
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      toast.error(err.message || 'Could not save category');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await eventService.deleteCategory(deleteTarget.id);
      toast.success('Category deleted');
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      toast.error(err.message || 'Cannot delete category');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'category_name', label: 'Category Name' },
    { key: 'description', label: 'Description' },
    {
      key: 'event_count',
      label: 'Events',
      render: (r) => <span className="font-semibold">{r.event_count ?? 0}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <Edit2 className="w-3.5 h-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Category Management"
      subtitle="Organize events into normalized categories."
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin/dashboard' },
        { label: 'Categories' },
      ]}
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      }
    >
      <DataTable
        columns={columns}
        data={categories}
        loading={loading}
        emptyTitle="No categories"
        emptyDescription="Add a category to start organizing events."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Add Category'}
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
            label="Category Name"
            name="category_name"
            value={form.category_name}
            onChange={(e) => setForm((p) => ({ ...p, category_name: e.target.value }))}
            required
          />
          <FormInput
            label="Description"
            name="description"
            as="textarea"
            rows={3}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />
        </form>
      </Modal>

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Category"
        message={`Delete category "${deleteTarget?.category_name}"? Categories with assigned events cannot be deleted.`}
        loading={deleting}
      />
    </DashboardLayout>
  );
}
