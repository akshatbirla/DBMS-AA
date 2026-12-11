import ConfirmationDialog from '../common/ConfirmationDialog';

export default function DeleteConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Deletion',
  message = 'This action cannot be undone. Are you sure you want to delete this item?',
  confirmLabel = 'Delete',
  loading = false,
}) {
  return (
    <ConfirmationDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title={title}
      message={message}
      confirmLabel={confirmLabel}
      cancelLabel="Cancel"
      variant="danger"
      loading={loading}
    />
  );
}
