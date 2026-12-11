import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client';
import MainLayout from '../../layouts/MainLayout';

export default function EventForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [venues, setVenues] = useState([]);
  const [organizers, setOrganizers] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [promos, setPromos] = useState([]);
  const [questions, setQuestions] = useState([]);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category_id: '',
    venue_id: '',
    capacity: 100,
    status: 'draft',
    banner_url: '',
    lineup: '',
    schedule: '',
    registration_deadline: '',
    starts_at: '',
    ends_at: '',
  });

  const [newTicket, setNewTicket] = useState({ name: '', kind: 'paid', price: 199, quantity_limit: 50, per_order_limit: 4, is_hidden: false });
  const [newPromo, setNewPromo] = useState({ code: '', discount_type: 'percent', discount_value: 10, max_uses: 50, unlocks_hidden: false });
  const [newQuestion, setNewQuestion] = useState({ question_text: '', question_type: 'text', is_required: true });
  const [assignOrgId, setAssignOrgId] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/categories'),
      api.get('/venues'),
      api.get('/users', { params: { role: 'organizer' } }).catch(() => ({ data: { data: [] } })),
    ]).then(([cRes, vRes, oRes]) => {
      setCategories(cRes.data.data || []);
      setVenues(vRes.data.data || []);
      setOrganizers(oRes.data.data || []);
    });

    if (isEdit) {
      Promise.all([
        api.get(`/events/${id}`),
        api.get(`/events/${id}/promos`).catch(() => ({ data: { data: [] } })),
      ]).then(([evRes, pRes]) => {
        const ev = evRes.data.data;
        setForm({
          title: ev.title || '',
          description: ev.description || '',
          category_id: ev.category_id || '',
          venue_id: ev.venue_id || '',
          capacity: ev.capacity || 100,
          status: ev.status || 'draft',
          banner_url: ev.banner_url || '',
          lineup: ev.lineup || '',
          schedule: ev.schedule || '',
          registration_deadline: ev.registration_deadline ? ev.registration_deadline.slice(0, 16) : '',
          starts_at: ev.dates?.[0]?.starts_at ? ev.dates[0].starts_at.slice(0, 16) : '',
          ends_at: ev.dates?.[0]?.ends_at ? ev.dates[0].ends_at.slice(0, 16) : '',
        });
        setTickets(ev.ticket_types || []);
        setQuestions(ev.questions || []);
        setPromos(pRes.data.data || []);
      });
    }
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEdit) {
        await api.put(`/events/${id}`, form);
        toast.success('Event updated');
      } else {
        const payload = {
          ...form,
          dates: form.starts_at && form.ends_at ? [{ starts_at: form.starts_at, ends_at: form.ends_at, capacity: form.capacity }] : [],
        };
        const res = await api.post('/events', payload);
        toast.success('Event created! Add ticket types below.');
        navigate(`/admin/events/${res.data.data.id}/edit`);
        return;
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  };

  const handleAddTicket = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/ticket-types', { ...newTicket, event_id: id });
      setTickets([...tickets, res.data.data]);
      setNewTicket({ name: '', kind: 'paid', price: 199, quantity_limit: 50, per_order_limit: 4, is_hidden: false });
      toast.success('Ticket type added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add ticket');
    }
  };

  const handleAddPromo = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/promos', { ...newPromo, event_id: id });
      setPromos([...promos, res.data.data]);
      setNewPromo({ code: '', discount_type: 'percent', discount_value: 10, max_uses: 50, unlocks_hidden: false });
      toast.success('Promo code added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add promo');
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/questions', { ...newQuestion, event_id: id });
      setQuestions([...questions, res.data.data]);
      setNewQuestion({ question_text: '', question_type: 'text', is_required: true });
      toast.success('Question added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add question');
    }
  };

  const handleAssignOrganizer = async () => {
    if (!assignOrgId) return;
    try {
      await api.post(`/events/${id}/organizers`, { user_id: assignOrgId });
      toast.success('Organizer assigned');
      setAssignOrgId('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assign failed');
    }
  };

  return (
    <MainLayout title={isEdit ? 'Edit Event' : 'Create Event'}>
      <div className="space-y-6 max-w-3xl">
        <form onSubmit={handleSubmit} className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold">Event Details</h3>
          <div>
            <label className="block text-xs font-medium mb-1">Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description *</label>
            <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category *</label>
              <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]">
                <option value="">Select</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Venue *</label>
              <select required value={form.venue_id} onChange={(e) => setForm({ ...form, venue_id: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]">
                <option value="">Select</option>
                {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Capacity *</label>
              <input type="number" min="1" required value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
            </div>
          </div>
          {!isEdit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Starts At</label>
                <input type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Ends At</label>
                <input type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => navigate('/admin/events')} className="px-4 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155]">
              Back
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] text-white">
              {isEdit ? 'Save Event' : 'Create Event'}
            </button>
          </div>
        </form>

        {isEdit && (
          <>
            <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 space-y-4">
              <h3 className="text-base font-semibold">Assign Organizer</h3>
              <div className="flex gap-2">
                <select value={assignOrgId} onChange={(e) => setAssignOrgId(e.target.value)} className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]">
                  <option value="">Select organizer</option>
                  {organizers.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.email})</option>)}
                </select>
                <button type="button" onClick={handleAssignOrganizer} className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] text-white">Assign</button>
              </div>
            </div>

            <form onSubmit={handleAddTicket} className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 space-y-3">
              <h3 className="text-base font-semibold">Ticket Types ({tickets.length})</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input required placeholder="Name" value={newTicket.name} onChange={(e) => setNewTicket({ ...newTicket, name: e.target.value })} className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
                <select value={newTicket.kind} onChange={(e) => setNewTicket({ ...newTicket, kind: e.target.value })} className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]">
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                  <option value="tiered">Tiered</option>
                  <option value="donation">Donation</option>
                </select>
                <input type="number" placeholder="Price" value={newTicket.price} onChange={(e) => setNewTicket({ ...newTicket, price: Number(e.target.value) })} className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
                <input type="number" placeholder="Limit" value={newTicket.quantity_limit} onChange={(e) => setNewTicket({ ...newTicket, quantity_limit: Number(e.target.value) })} className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
              </div>
              <button type="submit" className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#4F46E5] text-white">+ Add Ticket Type</button>
            </form>

            <form onSubmit={handleAddPromo} className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 space-y-3">
              <h3 className="text-base font-semibold">Promo Codes ({promos.length})</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input required placeholder="Code (e.g. SAVE20)" value={newPromo.code} onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value })} className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
                <select value={newPromo.discount_type} onChange={(e) => setNewPromo({ ...newPromo, discount_type: e.target.value })} className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]">
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
                <input type="number" placeholder="Value" value={newPromo.discount_value} onChange={(e) => setNewPromo({ ...newPromo, discount_value: Number(e.target.value) })} className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox" checked={newPromo.unlocks_hidden} onChange={(e) => setNewPromo({ ...newPromo, unlocks_hidden: e.target.checked })} />
                  Unlocks Hidden
                </label>
              </div>
              <button type="submit" className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#4F46E5] text-white">+ Add Promo Code</button>
            </form>

            <form onSubmit={handleAddQuestion} className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-6 space-y-3">
              <h3 className="text-base font-semibold">Registration Questions ({questions.length})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input required placeholder="Question text" value={newQuestion.question_text} onChange={(e) => setNewQuestion({ ...newQuestion, question_text: e.target.value })} className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]" />
                <select value={newQuestion.question_type} onChange={(e) => setNewQuestion({ ...newQuestion, question_type: e.target.value })} className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]">
                  <option value="text">Text</option>
                  <option value="yes_no">Yes / No</option>
                  <option value="single_choice">Single Choice</option>
                </select>
              </div>
              <button type="submit" className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#4F46E5] text-white">+ Add Question</button>
            </form>
          </>
        )}
      </div>
    </MainLayout>
  );
}
