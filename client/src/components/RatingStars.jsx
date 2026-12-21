import { FaRegStar, FaStar, FaStarHalfAlt } from 'react-icons/fa';

export default function RatingStars({ rating = 0, count, size = 'sm' }) {
  const num = Number(rating) || 0;
  const iconClass = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center text-accent" aria-label={`Rated ${num} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => {
          if (num >= star) return <FaStar key={star} className={iconClass} />;
          if (num >= star - 0.5) return <FaStarHalfAlt key={star} className={iconClass} />;
          return <FaRegStar key={star} className={`${iconClass} text-gray-300`} />;
        })}
      </div>
      {count !== undefined && (
        <span className="text-xs text-gray-500">({count})</span>
      )}
    </div>
  );
}
