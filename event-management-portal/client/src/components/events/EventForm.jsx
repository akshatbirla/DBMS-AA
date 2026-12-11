import { useState } from 'react';
import FormInput from '../common/FormInput';
import SelectInput from '../common/SelectInput';
import { toInputDate, toInputDateTime } from '../../utils/formatDate';

export default function EventForm({
  initialData = null,
  categories = [],
  onSubmit,
  submitting = false,
  isEdit = false,
}) {
  const [form, setForm] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    category_id: initialData?.category_id || '',
    event_date: toInputDate(initialData?.event_date) || '',
    start_time: initialData?.start_time ? String(initialData.start_time).slice(0, 5) : '09:00',
    end_time: initialData?.end_time ? String(initialData.end_time).slice(0, 5) : '17:00',
    venue: initialData?.venue || '',
    max_participants: initialData?.max_participants || 100,
    registration_deadline: toInputDateTime(initialData?.registration_deadline) || '',
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const next = {};
    if (!form.title.trim() || form.title.trim().length < 3) {
      next.title = 'Event title must be at least 3 characters';
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      next.description = 'Description must be at least 10 characters';
    }
    if (!form.category_id) {
      next.category_id = 'Category is required';
    }
    if (!form.event_date) {
      next.event_date = 'Event date is required';
    } else if (!isEdit) {
      const today = new Date().toISOString().slice(0, 10);
      if (form.event_date < today) {
        next.event_date = 'Event date must be today or in the future';
      }
    }
    if (!form.start_time) next.start_time = 'Start time is required';
    if (!form.end_time) {
      next.end_time = 'End time is required';
    } else if (form.start_time && form.end_time <= form.start_time) {
      next.end_time = 'End time must be after start time';
    }
    if (!form.venue.trim()) {
      next.venue = 'Venue is required';
    }
    const maxP = Number(form.max_participants);
    if (!maxP || maxP < 1 || maxP > 5000) {
      next.max_participants = 'Capacity must be between 1 and 5000';
    }
    if (!form.registration_deadline) {
      next.registration_deadline = 'Registration deadline is required';
    } else if (form.event_date) {
      const dlDate = form.registration_deadline.slice(0, 10);
      if (dlDate > form.event_date) {
        next.registration_deadline = 'Deadline must be on or before the event date';
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleAction = (statusOverride) => (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      max_participants: parseInt(form.max_participants, 10),
      ...(statusOverride ? { status: statusOverride } : {}),
    });
  };

  return (
    <form className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <FormInput
            label="Event Title"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g., TechFest 2026 — National Hackathon"
            error={errors.title}
            required
          />
        </div>

        <SelectInput
          label="Category"
          name="category_id"
          value={form.category_id}
          onChange={handleChange}
          options={categories.map((c) => ({ value: c.id, label: c.category_name }))}
          placeholder="Select category"
          error={errors.category_id}
          required
        />

        <FormInput
          label="Venue"
          name="venue"
          value={form.venue}
          onChange={handleChange}
          placeholder="e.g., Main Auditorium, Block A"
          error={errors.venue}
          required
        />

        <FormInput
          label="Event Date"
          name="event_date"
          type="date"
          value={form.event_date}
          onChange={handleChange}
          error={errors.event_date}
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <FormInput
            label="Start Time"
            name="start_time"
            type="time"
            value={form.start_time}
            onChange={handleChange}
            error={errors.start_time}
            required
          />
          <FormInput
            label="End Time"
            name="end_time"
            type="time"
            value={form.end_time}
            onChange={handleChange}
            error={errors.end_time}
            required
          />
        </div>

        <FormInput
          label="Registration Deadline"
          name="registration_deadline"
          type="datetime-local"
          value={form.registration_deadline}
          onChange={handleChange}
          error={errors.registration_deadline}
          required
        />

        <FormInput
          label="Max Participants"
          name="max_participants"
          type="number"
          min={1}
          max={5000}
          value={form.max_participants}
          onChange={handleChange}
          error={errors.max_participants}
          required
        />

        <div className="md:col-span-2">
          <FormInput
            label="Description"
            name="description"
            as="textarea"
            rows={4}
            value={form.description}
            onChange={handleChange}
            placeholder="Describe the event, schedule, and eligibility..."
            error={errors.description}
            required
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
        {isEdit ? (
          <button
            type="button"
            disabled={submitting}
            onClick={handleAction(null)}
            className="px-5 py-2.5 text-sm font-medium rounded-lg bg-primary hover:bg-primary-hover text-white disabled:opacity-50 min-h-[44px]"
          >
            {submitting ? 'Saving...' : 'Save Changes'}
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={submitting}
              onClick={handleAction('draft')}
              className="px-5 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 min-h-[44px]"
            >
              {submitting ? 'Saving...' : 'Save as Draft'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleAction('published')}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-primary hover:bg-primary-hover text-white disabled:opacity-50 min-h-[44px]"
            >
              {submitting ? 'Publishing...' : 'Publish Event'}
            </button>
          </>
        )}
      </div>
    </form>
  );
}
