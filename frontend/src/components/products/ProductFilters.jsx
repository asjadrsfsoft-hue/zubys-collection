import { X } from 'lucide-react';
import { useStore } from '../../contexts/StoreContext';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Unstitched', 'Custom'];

export default function ProductFilters({ filters, onChange, onReset, hideCategory = false, hideBrand = false }) {
  const { categories, brands } = useStore();
  const topCategories = categories.filter((c) => !c.parentId);

  const update = (key, value) => onChange({ ...filters, [key]: value, page: 1 });

  return (
    <div className="space-y-6 text-sm">
      <div className="flex items-center justify-between pb-3 border-b border-softgray">
        <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-charcoal">Filter By</h3>
        <button
          type="button"
          onClick={onReset}
          className="text-xs text-burgundy hover:underline inline-flex items-center gap-1"
        >
          <X className="w-3 h-3" /> Reset
        </button>
      </div>

      {!hideCategory && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal mb-2.5">Category</p>
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer text-neutral-600 hover:text-charcoal">
              <input
                type="radio"
                name="filter-cat"
                checked={!filters.category}
                onChange={() => update('category', '')}
                className="accent-burgundy"
              />
              <span>All Categories</span>
            </label>
            {topCategories.map((cat) => (
              <div key={cat.id} className="space-y-1">
                <label className="flex items-center gap-2 cursor-pointer text-neutral-700 hover:text-charcoal font-medium">
                  <input
                    type="radio"
                    name="filter-cat"
                    checked={filters.category === cat.slug}
                    onChange={() => update('category', cat.slug)}
                    className="accent-burgundy"
                  />
                  <span>{cat.name}</span>
                </label>
                {cat.children?.map((sub) => (
                  <label
                    key={sub.id}
                    className="flex items-center gap-2 pl-5 cursor-pointer text-neutral-500 hover:text-charcoal text-xs"
                  >
                    <input
                      type="radio"
                      name="filter-cat"
                      checked={filters.category === sub.slug}
                      onChange={() => update('category', sub.slug)}
                      className="accent-burgundy"
                    />
                    <span>{sub.name}</span>
                  </label>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {!hideBrand && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal mb-2.5">Brand / Line</p>
          <select
            value={filters.brand || ''}
            onChange={(e) => update('brand', e.target.value)}
            className="input-luxury py-2 text-xs"
          >
            <option value="">All Brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-charcoal mb-2.5">Size</p>
        <div className="flex flex-wrap gap-1.5">
          {SIZES.map((s) => {
            const active = filters.size === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => update('size', active ? '' : s)}
                className={`px-2.5 py-1.5 text-xs border transition-colors ${
                  active
                    ? 'bg-charcoal text-white border-charcoal'
                    : 'bg-white text-charcoal border-softgray hover:border-charcoal'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-charcoal mb-2.5">Price Range (PKR)</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={filters.minPrice || ''}
            onChange={(e) => update('minPrice', e.target.value)}
            className="input-luxury py-2 text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={filters.maxPrice || ''}
            onChange={(e) => update('maxPrice', e.target.value)}
            className="input-luxury py-2 text-xs"
          />
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <label className="flex items-center gap-2 cursor-pointer text-neutral-700">
          <input
            type="checkbox"
            checked={filters.onSale === 'true'}
            onChange={(e) => update('onSale', e.target.checked ? 'true' : '')}
            className="accent-burgundy w-4 h-4"
          />
          <span>On Sale Only</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-neutral-700">
          <input
            type="checkbox"
            checked={filters.inStock === 'true'}
            onChange={(e) => update('inStock', e.target.checked ? 'true' : '')}
            className="accent-burgundy w-4 h-4"
          />
          <span>In Stock Only</span>
        </label>
      </div>
    </div>
  );
}
