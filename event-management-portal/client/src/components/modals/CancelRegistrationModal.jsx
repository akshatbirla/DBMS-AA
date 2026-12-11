import ConfirmationDialog from '../common/ConfirmationDialog';

export default function CancelRegistrationModal({
  isOpen,
  onClose,
  onConfirm,
  eventTitle,
  loading = false,
}) {
  return (
    <ConfirmationDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Cancel Registration"
      message={`Are you sure you want to cancel your registration for "${eventTitle || 'this event'}"? Your seat will be released immediately.`}
      confirmLabel="Yes, Cancel Registration"
      cancelLabel="Keep Registration"
      variant="danger"
      loading={loading}
    />
  );
}
