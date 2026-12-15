export default function CaseDetailLoading() {
  return (
    <div
      className="flex flex-col gap-5 pt-2.5 pb-10 px-2.5 max-w-6xl animate-pulse"
      role="status"
      aria-label="Loading case details"
    >
      <div className="flex flex-col gap-4">
        <div className="h-5 w-16 rounded bg-[#E5E7EB]" />
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="h-7 w-40 rounded-lg bg-[#E5E7EB]" />
            <div className="h-4 w-56 rounded bg-[#F3F4F6]" />
          </div>
          <div className="h-11 w-48 rounded-xl bg-[#E5E7EB]" />
        </div>
      </div>

      <div className="bg-primary-blue/90 rounded-2xl px-5 md:px-8 py-5">
        <div className="h-4 w-36 rounded bg-white/30 mb-4" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 md:gap-6">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="space-y-1.5">
              <div className="h-3 w-16 rounded bg-white/25" />
              <div className="h-4 w-24 rounded bg-white/40" />
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-2xs overflow-hidden">
        <div className="flex gap-6 border-b border-[#F3F4F6] px-6 py-4">
          <div className="h-4 w-24 rounded bg-[#E5E7EB]" />
          <div className="h-4 w-24 rounded bg-[#F3F4F6]" />
          <div className="h-4 w-28 rounded bg-[#F3F4F6]" />
        </div>
        <div className="p-6 space-y-4 min-h-[320px]">
          <div className="h-5 w-48 rounded bg-[#E5E7EB]" />
          <div className="h-4 w-full rounded bg-[#F3F4F6]" />
          <div className="h-4 w-5/6 rounded bg-[#F3F4F6]" />
          <div className="h-4 w-2/3 rounded bg-[#F3F4F6]" />
        </div>
      </div>
    </div>
  );
}
