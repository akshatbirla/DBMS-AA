import { useState } from 'react';
import { Minus, Plus, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { usePerson } from '../context/PersonContext';
import { formatCurrency } from '../utils/format';

export default function TicketPanel({
  event,
  tickets,
  setTickets,
  addons,
  onOpenCheckout,
  onJoinWaitlist,
}) {
  const { taxPercent } = usePerson();
  const [quantities, setQuantities] = useState({});
  const [donations, setDonations] = useState({});
  const [addonQty, setAddonQty] = useState({});
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [checkingPromo, setCheckingPromo] = useState(false);

  const isSoldOut = Number(event.free_seats) <= 0;
  const canBook = ['published', 'registration_open'].includes(event.status);

  const updateQty = (tt, delta) => {
    setQuantities((prev) => {
      const next = Math.max(0, Math.min(tt.per_order_limit, (prev[tt.id] || 0) + delta));
      return { ...prev, [tt.id]: next };
    });
  };

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    try {
      setCheckingPromo(true);
      const res = await api.post('/promos/validate', {
        event_id: event.id,
        code: promoInput.trim(),
      });
      const promo = res.data.data;
      setAppliedPromo(promo);
      if (promo.unlocked_tickets?.length) {
        setTickets((prev) => {
          const ids = new Set(prev.map((t) => t.id));
          const merged = [...prev];
          for (const ut of promo.unlocked_tickets) {
            if (!ids.has(ut.id)) merged.push(ut);
          }
          return merged;
        });
        toast.success(`Promo "${promo.code}" applied & hidden tickets unlocked!`);
      } else {
        toast.success(`Promo "${promo.code}" applied!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid promo code');
    } finally {
      setCheckingPromo(false);
    }
  };

  const selectedItems = tickets
    .filter((tt) => (quantities[tt.id] || 0) > 0)
    .map((tt) => ({
      ticket_type_id: tt.id,
      name: tt.name,
      kind: tt.kind,
      quantity: quantities[tt.id],
      unit_price: tt.kind === 'free' ? 0 : tt.kind === 'donation' ? Number(donations[tt.id] ?? tt.min_donation ?? 0) : Number(tt.price),
      donation_amount: tt.kind === 'donation' ? Number(donations[tt.id] ?? tt.min_donation ?? 0) : undefined,
    }));

  const selectedAddons = addons
    .filter((a) => (addonQty[a.id] || 0) > 0)
    .map((a) => ({
      addon_id: a.id,
      name: a.name,
      quantity: addonQty[a.id],
      unit_price: Number(a.price),
    }));

  const subtotal =
    selectedItems.reduce((s, i) => s + i.unit_price * i.quantity, 0) +
    selectedAddons.reduce((s, a) => s + a.unit_price * a.quantity, 0);

  let discount = 0;
  if (appliedPromo) {
    discount =
      appliedPromo.discount_type === 'percent'
        ? (subtotal * Number(appliedPromo.discount_value)) / 100
        : Number(appliedPromo.discount_value);
    discount = Math.min(discount, subtotal);
  }
  const taxable = Math.max(subtotal - discount, 0);
  const tax = (taxable * taxPercent) / 100;
  const total = taxable + tax;

  return (
    <div className="bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 shadow-sm lg:sticky lg:top-20 space-y-5">
      <div>
        <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Tickets</h3>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
          {event.free_seats} of {event.capacity} event seats available
        </p>
      </div>

      <div className="space-y-3">
        {tickets.map((tt) => {
          const qty = quantities[tt.id] || 0;
          const remaining = Number(tt.remaining_count ?? 0);
          return (
            <div
              key={tt.id}
              className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#334155] space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold">{tt.name}</span>
                    {tt.is_hidden && (
                      <span className="px-1.5 py-0.5 text-[10px] rounded bg-indigo-50 text-[#4F46E5] font-medium">
                        Unlocked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {tt.kind === 'free'
                      ? 'Free'
                      : tt.kind === 'donation'
                      ? `Donation (₹${tt.min_donation || 0} – ₹${tt.max_donation || 5000})`
                      : formatCurrency(tt.price)}
                    {' · '}
                    {remaining} left
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={qty <= 0}
                    onClick={() => updateQty(tt, -1)}
                    className="w-7 h-7 rounded-md border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center disabled:opacity-40"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center text-sm font-medium">{qty}</span>
                  <button
                    type="button"
                    disabled={!canBook || isSoldOut || qty >= tt.per_order_limit || qty >= remaining}
                    onClick={() => updateQty(tt, 1)}
                    className="w-7 h-7 rounded-md border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {tt.kind === 'donation' && qty > 0 && (
                <div>
                  <label className="block text-[11px] text-[#64748B] mb-1">Donation amount (₹)</label>
                  <input
                    type="number"
                    min={tt.min_donation || 0}
                    max={tt.max_donation || 100000}
                    value={donations[tt.id] ?? tt.min_donation ?? 50}
                    onChange={(e) => setDonations({ ...donations, [tt.id]: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {addons.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#334155]">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Add-ons</h4>
          {addons.map((a) => {
            const q = addonQty[a.id] || 0;
            return (
              <div key={a.id} className="flex items-center justify-between text-xs py-1">
                <div>
                  <span className="font-medium">{a.name}</span>
                  <span className="text-[#64748B] ml-1.5">({formatCurrency(a.price)})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={q <= 0}
                    onClick={() => setAddonQty({ ...addonQty, [a.id]: Math.max(0, q - 1) })}
                    className="w-6 h-6 rounded border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center disabled:opacity-40"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-4 text-center">{q}</span>
                  <button
                    type="button"
                    disabled={q >= a.stock}
                    onClick={() => setAddonQty({ ...addonQty, [a.id]: Math.min(a.stock, q + 1) })}
                    className="w-6 h-6 rounded border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center disabled:opacity-40"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#334155]">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="Promo code (e.g. FEST10)"
              className="w-full pl-8 pr-2.5 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]"
            />
          </div>
          <button
            type="button"
            disabled={checkingPromo}
            onClick={handleApplyPromo}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Apply
          </button>
        </div>
      </div>

      <div className="space-y-1.5 text-xs pt-2 border-t border-[#E2E8F0] dark:border-[#334155]">
        <div className="flex justify-between text-[#64748B]">
          <span>Subtotal</span>
          <span>{formatCurrency(subtotal)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-[#16A34A]">
            <span>Discount ({appliedPromo?.code})</span>
            <span>-{formatCurrency(discount)}</span>
          </div>
        )}
        <div className="flex justify-between text-[#64748B]">
          <span>Tax / Fee ({taxPercent}%)</span>
          <span>{formatCurrency(tax)}</span>
        </div>
        <div className="flex justify-between text-sm font-semibold pt-1 border-t border-[#E2E8F0] dark:border-[#334155]">
          <span>Total</span>
          <span>{formatCurrency(total)}</span>
        </div>
      </div>

      {isSoldOut ? (
        <button
          type="button"
          onClick={() => onJoinWaitlist(tickets[0]?.id)}
          className="w-full py-2.5 text-sm font-medium rounded-lg bg-[#D97706] hover:bg-amber-700 text-white"
        >
          Sold Out — Join Waitlist
        </button>
      ) : (
        <button
          type="button"
          disabled={!canBook || selectedItems.length === 0}
          onClick={() =>
            onOpenCheckout({
              items: selectedItems,
              addons: selectedAddons,
              promo_code: appliedPromo?.code || null,
              summary: { subtotal, discount, tax, total },
            })
          }
          className="w-full py-2.5 text-sm font-medium rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white disabled:opacity-40"
        >
          {canBook ? 'Book Now' : `Bookings ${event.status.replace(/_/g, ' ')}`}
        </button>
      )}
    </div>
  );
}
