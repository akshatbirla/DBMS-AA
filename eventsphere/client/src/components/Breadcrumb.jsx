import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Breadcrumb({ items = [] }) {
  return (
    <nav className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
      {items.map((item, idx) => (
        <span key={idx} className="flex items-center gap-1.5">
          {idx > 0 && <ChevronRight className="w-3.5 h-3.5" />}
          {item.to ? (
            <Link to={item.to} className="hover:text-[#4F46E5] font-medium">
              {item.label}
            </Link>
          ) : (
            <span className="text-[#0F172A] dark:text-[#F1F5F9] font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
