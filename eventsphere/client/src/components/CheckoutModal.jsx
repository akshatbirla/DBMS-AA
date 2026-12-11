import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { usePerson } from '../context/PersonContext';
import { formatCurrency } from '../utils/format';
import Modal from './Modal';

export default function CheckoutModal({ open, onClose, event, draft, questions = [], onSuccess }) {
  const { currentPerson, refreshAlertsCount } = usePerson();
  const [answers, setAnswers] = useState({});
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  if (!draft) return null;

  const handleConfirm = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const formattedAnswers = questions
        .filter((q) => answers[q.id] !== undefined && answers[q.id] !== '')
        .map((q) => ({ question_id: q.id, answer_text: answers[q.id] }));

      const res = await api.post('/checkout', {
        event_id: event.id,
        items: draft.items.map((i) => ({
          ticket_type_id: i.ticket_type_id,
          quantity: i.quantity,
          donation_amount: i.donation_amount,
        })),
        addons: draft.addons.map((a) => ({ addon_id: a.addon_id, quantity: a.quantity })),
        promo_code: draft.promo_code,
        answers: formattedAnswers,
        marketing_opt_in: marketingOptIn,
      });

      await refreshAlertsCount();
      toast.success('Booking confirmed! Pass issued.');
      onClose();
      if (onSuccess) onSuccess(res.data.data);
      navigate('/user/passes');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Complete Booking">
      <form onSubmit={handleConfirm} className="space-y-4">
        <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs space-y-1">
          <div className="font-semibold text-sm">{event.title}</div>
          <div className="text-[#64748B]">
            Booking as: <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{currentPerson?.name}</span> ({currentPerson?.email})
          </div>
        </div>

        {questions.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Registration Questions</h4>
            {questions.map((q) => (
              <div key={q.id}>
                <label className="block text-xs font-medium mb-1">
                  {q.question_text} {q.is_required && <span className="text-red-500">*</span>}
                </label>
                {q.question_type === 'text' ? (
                  <input
                    required={q.is_required}
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
                  />
                ) : (
                  <select
                    required={q.is_required}
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
                  >
                    <option value="">Select an option</option>
                    {(q.options?.length ? q.options : ['Yes', 'No']).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#334155] space-y-1.5 text-xs">
          {draft.items.map((item) => (
            <div key={item.ticket_type_id} className="flex justify-between">
              <span>
                {item.name} × {item.quantity}
              </span>
              <span>{formatCurrency(item.unit_price * item.quantity)}</span>
            </div>
          ))}
          {draft.addons.map((a) => (
            <div key={a.addon_id} className="flex justify-between text-[#64748B]">
              <span>
                {a.name} × {a.quantity}
              </span>
              <span>{formatCurrency(a.unit_price * a.quantity)}</span>
            </div>
          ))}
          <div className="flex justify-between font-semibold text-sm pt-2 border-t border-[#E2E8F0] dark:border-[#334155]">
            <span>Total</span>
            <span>{formatCurrency(draft.summary.total)}</span>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#64748B] cursor-pointer">
          <input
            type="checkbox"
            checked={marketingOptIn}
            onChange={(e) => setMarketingOptIn(e.target.checked)}
            className="rounded border-[#E2E8F0]"
          />
          Receive campus event updates from this organizer
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#334155]"
          >
            Cancel
          </button>
          <button
            type="submit"
            autoFocus
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white disabled:opacity-50"
          >
            {submitting ? 'Processing...' : 'Confirm Booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
