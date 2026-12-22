import { Link } from 'react-router-dom';

export default function EmptyState({ icon: Icon, title, description, actionLabel, actionTo, onAction }) {
  return (
    <div className="bg-white border border-softgray px-6 py-14 text-center max-w-lg mx-auto">
      {Icon && (
        <div className="w-12 h-12 rounded-full bg-ivory flex items-center justify-center mx-auto mb-4 text-burgundy">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-lg font-serif font-semibold text-charcoal mb-2">{title}</h3>
      {description && <p className="text-sm text-neutral-500 mb-6 leading-relaxed">{description}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn-primary">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn-primary">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
