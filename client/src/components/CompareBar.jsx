import { Link } from 'react-router-dom';
import { FiBarChart2, FiX } from 'react-icons/fi';
import { useCompareStore } from '../store/compareStore.js';

export default function CompareBar() {
  const { items, removeCompare, clearCompare } = useCompareStore();

  if (items.length === 0) return null;

  return (
    <div className="fixed bottom-14 right-3 z-30 flex items-center gap-2 rounded border border-gray-300 bg-white px-3 py-2 shadow-md md:bottom-4 md:right-4">
      <div className="flex items-center gap-1.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="relative h-9 w-9 overflow-hidden rounded border border-gray-200 bg-gray-50"
            title={item.name}
          >
            <img
              src={item.primary_image || 'https://placehold.co/100x100?text=T'}
              alt={item.name}
              className="h-full w-full object-contain p-0.5"
            />
            <button
              type="button"
              onClick={() => removeCompare(item.id)}
              aria-label={`Remove ${item.name} from compare`}
              className="absolute -right-1 -top-1 rounded-full bg-gray-800 p-0.5 text-white"
            >
              <FiX className="h-2.5 w-2.5" />
            </button>
          </div>
        ))}
      </div>

      <Link
        to="/compare"
        className="flex items-center gap-1 rounded bg-navy px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-navy-light"
      >
        <FiBarChart2 className="h-3.5 w-3.5 text-accent" />
        Compare ({items.length}/4)
      </Link>

      <button
        type="button"
        onClick={clearCompare}
        className="text-[11px] font-medium text-gray-500 hover:text-red-600"
      >
        Clear
      </button>
    </div>
  );
}
