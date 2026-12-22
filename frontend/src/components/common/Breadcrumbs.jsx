import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function Breadcrumbs({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
      <Link to="/" className="hover:text-burgundy transition-colors">
        Home
      </Link>
      {items.map((item, idx) => (
        <span key={item.label + idx} className="inline-flex items-center gap-1.5">
          <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
          {item.to && idx < items.length - 1 ? (
            <Link to={item.to} className="hover:text-burgundy transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="text-charcoal font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
