const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export default function OrderTimeline({ status }) {
  if (status === 'cancelled' || status === 'returned') {
    return (
      <div className="inline-block rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold capitalize text-red-700">
        Order {status}
      </div>
    );
  }

  const currentIdx = Math.max(0, STEPS.indexOf(status));

  return (
    <div className="flex items-center gap-1 overflow-x-auto py-1">
      {STEPS.map((step, idx) => {
        const completed = idx <= currentIdx;
        return (
          <div key={step} className="flex flex-1 items-center">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                  completed
                    ? 'bg-emerald-600 text-white'
                    : 'border border-gray-300 bg-white text-gray-400'
                }`}
              >
                {idx + 1}
              </div>
              <span
                className={`text-[10px] capitalize ${
                  completed ? 'font-semibold text-gray-900' : 'text-gray-400'
                }`}
              >
                {step}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`mx-1 mb-4 h-0.5 flex-1 ${
                  idx < currentIdx ? 'bg-emerald-600' : 'bg-gray-200'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
