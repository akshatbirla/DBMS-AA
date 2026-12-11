import Modal from '../common/Modal';

export default function AttendanceModal({
  isOpen,
  onClose,
  participant,
  onMark,
  loading = false,
}) {
  if (!participant) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Update Attendance"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700"
        >
          Close
        </button>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{participant.full_name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{participant.email}</p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            data-primary-action="true"
            disabled={loading}
            onClick={() => onMark(participant.registration_id, 'present')}
            className="flex-1 py-2.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium"
          >
            Mark Present
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onMark(participant.registration_id, 'absent')}
            className="flex-1 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium"
          >
            Mark Absent
          </button>
        </div>
      </div>
    </Modal>
  );
}
