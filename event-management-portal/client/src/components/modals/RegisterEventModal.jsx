import Modal from '../common/Modal';
import { formatDate, formatTime } from '../../utils/formatDate';

export default function RegisterEventModal({
  isOpen,
  onClose,
  onConfirm,
  event,
  loading = false,
}) {
  if (!event) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Confirm Event Registration"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 min-h-[40px]"
          >
            Cancel
          </button>
          <button
            type="button"
            data-primary-action="true"
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-primary hover:bg-primary-hover text-white disabled:opacity-50 min-h-[40px]"
          >
            {loading ? 'Registering...' : 'Confirm Registration'}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-slate-600 dark:text-slate-300">
          You are about to register for the following event:
        </p>
        <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-4 space-y-1.5 text-sm">
          <p className="font-semibold text-slate-900 dark:text-slate-100">{event.title}</p>
          <p className="text-slate-600 dark:text-slate-400">
            Date: {formatDate(event.event_date)} • {formatTime(event.start_time)}
          </p>
          <p className="text-slate-600 dark:text-slate-400">Venue: {event.venue}</p>
        </div>
      </div>
    </Modal>
  );
}
