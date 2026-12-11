import Modal from './Modal';

export default function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  destructive = true,
  loading = false,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md" preventBackdropClose={destructive}>
      <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mb-5">{message}</p>
      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium rounded-lg border border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
        <button
          type="button"
          autoFocus
          disabled={loading}
          onClick={onConfirm}
          className={`px-4 py-2 text-sm font-medium rounded-lg text-white disabled:opacity-50 ${
            destructive ? 'bg-[#DC2626] hover:bg-red-700' : 'bg-[#4F46E5] hover:bg-[#4338CA]'
          }`}
        >
          {loading ? 'Processing...' : confirmText}
        </button>
      </div>
    </Modal>
  );
}
