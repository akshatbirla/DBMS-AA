import SearchBar from '../common/SearchBar';
import FilterDropdown from '../common/FilterDropdown';

const STATUS_OPTIONS = [
  { value: 'published', label: 'Published' },
  { value: 'registration_open', label: 'Registration Open' },
  { value: 'registration_closed', label: 'Registration Closed' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'completed', label: 'Completed' },
];

const SORT_OPTIONS = [
  { value: 'date_asc', label: 'Date (Earliest)' },
  { value: 'date_desc', label: 'Date (Latest)' },
  { value: 'title', label: 'Title (A–Z)' },
];

export default function EventFilters({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  status,
  onStatusChange,
  sort,
  onSortChange,
  categories = [],
  includeAllStatuses = false,
}) {
  const statusOptions = includeAllStatuses
    ? [
        { value: 'draft', label: 'Draft' },
        ...STATUS_OPTIONS,
        { value: 'cancelled', label: 'Cancelled' },
      ]
    : STATUS_OPTIONS;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
      <SearchBar
        value={search}
        onChange={onSearchChange}
        placeholder="Search events or venues..."
      />
      <FilterDropdown
        value={category}
        onChange={onCategoryChange}
        allLabel="All Categories"
        options={categories.map((c) => ({ value: c.id, label: c.category_name }))}
      />
      <FilterDropdown
        value={status}
        onChange={onStatusChange}
        allLabel="All Statuses"
        options={statusOptions}
      />
      <FilterDropdown
        value={sort}
        onChange={onSortChange}
        allLabel="Sort: Earliest"
        options={SORT_OPTIONS}
      />
    </div>
  );
}
