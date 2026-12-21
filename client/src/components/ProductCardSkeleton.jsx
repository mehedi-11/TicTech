export default function ProductCardSkeleton() {
  return (
    <div className="animate-pulse rounded border border-gray-200 bg-white p-3">
      <div className="aspect-square w-full rounded bg-gray-200" />
      <div className="mt-3 h-3 w-16 rounded bg-gray-200" />
      <div className="mt-2 h-4 w-full rounded bg-gray-200" />
      <div className="mt-1 h-4 w-2/3 rounded bg-gray-200" />
      <div className="mt-3 h-3 w-24 rounded bg-gray-200" />
      <div className="mt-3 h-5 w-20 rounded bg-gray-200" />
      <div className="mt-2.5 h-8 w-full rounded bg-gray-200" />
    </div>
  );
}
