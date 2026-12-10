export default function CaseListLoading() {
  return (
    <div
      className="flex flex-col gap-5 pt-2.5 pb-10 px-2.5 max-w-6xl"
      role="status"
      aria-label="Loading cases"
    >
      <div className="bg-white border border-[#E5E7EB] rounded-2xl md:rounded-[20px] shadow-2xs overflow-hidden flex flex-col min-h-[720px] animate-pulse">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 md:p-6">
          <div className="h-6 w-24 rounded-lg bg-[#E5E7EB]" />
          <div className="flex items-center gap-3">
            <div className="h-10 w-64 rounded-xl bg-[#F3F4F6]" />
            <div className="h-10 w-24 rounded-xl bg-[#F3F4F6]" />
          </div>
        </div>

        <div className="border-y border-[#F3F4F6] py-3.5 px-5 md:px-6 flex gap-6">
          <div className="h-3 w-24 rounded bg-[#E5E7EB]" />
          <div className="h-3 w-20 rounded bg-[#E5E7EB]" />
          <div className="h-3 w-16 rounded bg-[#E5E7EB]" />
          <div className="h-3 w-28 rounded bg-[#E5E7EB]" />
        </div>

        <div className="divide-y divide-[#F3F4F6] flex-1">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between py-4 px-5 md:px-6 gap-4">
              <div className="flex items-center gap-3 w-[30%]">
                <div className="w-9.5 h-9.5 rounded-full bg-[#E5E7EB] shrink-0" />
                <div className="h-4 w-32 rounded bg-[#E5E7EB]" />
              </div>
              <div className="h-4 w-20 rounded bg-[#F3F4F6]" />
              <div className="h-6 w-16 rounded-full bg-[#F3F4F6]" />
              <div className="h-4 w-36 rounded bg-[#F3F4F6]" />
              <div className="h-8 w-16 rounded-xl bg-[#F3F4F6]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
