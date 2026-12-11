import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Search, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { usePerson } from '../context/PersonContext';
import { getDashboardPath, getInitials, getRoleLabel } from '../utils/format';
import StatusBadge from './StatusBadge';
import Modal from './Modal';

export default function PersonSwitcher() {
  const { personas, currentPerson, switchPerson, addPerson } = usePerson();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'student',
    department: 'CSE',
    year_of_study: 2,
  });

  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const filtered = personas.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase())
  );

  const groups = [
    { key: 'admin', label: 'Admin', items: filtered.filter((p) => p.role === 'admin') },
    { key: 'organizer', label: 'Organizers', items: filtered.filter((p) => p.role === 'organizer') },
    { key: 'student', label: 'Participants', items: filtered.filter((p) => p.role === 'student') },
  ];

  const handleSelect = async (person) => {
    setOpen(false);
    setSearch('');
    await switchPerson(person);
    navigate(getDashboardPath(person.role));
  };

  const handleCreatePerson = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const created = await addPerson({
        ...form,
        year_of_study: form.year_of_study ? Number(form.year_of_study) : null,
      });
      setAddModalOpen(false);
      setOpen(false);
      setForm({ name: '', email: '', role: 'student', department: 'CSE', year_of_study: 2 });
      navigate(getDashboardPath(created.role));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create person');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        data-testid="person-switcher-trigger"
        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
      >
        <div className="w-7 h-7 rounded-full bg-[#4F46E5] text-white text-xs font-semibold flex items-center justify-center">
          {currentPerson ? getInitials(currentPerson.name) : '?'}
        </div>
        <div className="hidden sm:flex flex-col items-start text-left">
          <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-tight">
            {currentPerson ? currentPerson.name : 'Select Person'}
          </span>
          <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-tight">
            {currentPerson ? getRoleLabel(currentPerson.role) : 'No person'}
          </span>
        </div>
        {currentPerson && (
          <span className="hidden md:inline-flex">
            <StatusBadge value={currentPerson.role} />
          </span>
        )}
        <ChevronDown className="w-4 h-4 text-[#64748B]" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#334155]">
            <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Switch person</p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              No login — demo person selector
            </p>
            <div className="mt-2 relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter persons by name..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto py-1">
            {groups.map((group) =>
              group.items.length > 0 ? (
                <div key={group.key} className="py-1">
                  <div className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    {group.label}
                  </div>
                  {group.items.map((person) => {
                    const isCurrent = currentPerson?.id === person.id;
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => handleSelect(person)}
                        className={`w-full px-3.5 py-2 flex items-center gap-2.5 text-left transition-colors ${
                          isCurrent
                            ? 'bg-indigo-50/70 dark:bg-indigo-900/30'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(person.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                              {person.name}
                            </span>
                            <StatusBadge value={person.role} />
                          </div>
                          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">{person.email}</p>
                        </div>
                        {isCurrent && <Check className="w-4 h-4 text-[#4F46E5] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ) : null
            )}
            {filtered.length === 0 && (
              <p className="px-4 py-6 text-center text-xs text-[#64748B]">No matching person found</p>
            )}
          </div>

          <div className="p-2 border-t border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]">
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-[#4F46E5] hover:bg-indigo-50 dark:hover:bg-indigo-900/30"
            >
              <UserPlus className="w-3.5 h-3.5" />+ Add person
            </button>
          </div>
        </div>
      )}

      <Modal open={addModalOpen} onClose={() => setAddModalOpen(false)} title="Add New Person">
        <form onSubmit={handleCreatePerson} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Riya Verma"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="e.g. riya@eventsphere.local"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
              >
                <option value="student">Participant</option>
                <option value="organizer">Organizer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Department</label>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Year of Study</label>
            <input
              type="number"
              min="1"
              max="6"
              value={form.year_of_study}
              onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Create & Switch'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
