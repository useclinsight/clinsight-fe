'use client';

import { useEffect, useState } from 'react';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { DEFAULT_CASE_FILTERS, type CaseFilters, type CasePriority } from '@/lib/cases-utils';

const PRIORITY_OPTIONS: Array<CasePriority | 'All'> = ['All', 'High', 'Medium', 'Low'];

function CasesFilterDialog({
  filters,
  onClose,
  onApply,
  onClear,
}: {
  filters: CaseFilters;
  onClose: () => void;
  onApply: (filters: CaseFilters) => void;
  onClear: () => void;
}) {
  const [draftFilters, setDraftFilters] = useState<CaseFilters>(filters);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <>
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 z-40 bg-slate-950/20" />
      <div
        role="dialog"
        aria-label="Filter Cases"
        className="absolute right-0 top-full mt-2 z-50 w-72 bg-white border border-[#E5E7EB] rounded-2xl shadow-lg p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-[#111827]">Filter Cases</h4>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#F3F4F6] transition-colors"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
              Priority
            </span>
            <select
              value={draftFilters.priority}
              onChange={(event) =>
                setDraftFilters((prev) => ({
                  ...prev,
                  priority: event.target.value as CaseFilters['priority'],
                }))
              }
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-sm text-[#111827] bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/20"
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option === 'All' ? 'All priorities' : option}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
              Condition
            </span>
            <input
              type="text"
              value={draftFilters.condition}
              placeholder="e.g. Hormonal Imbalance"
              onChange={(event) =>
                setDraftFilters((prev) => ({ ...prev, condition: event.target.value }))
              }
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-primary-blue/20"
            />
          </label>
        </div>

        <div className="flex items-center gap-2 mt-5 pt-4 border-t border-[#F3F4F6]">
          <button
            type="button"
            onClick={() => {
              setDraftFilters(DEFAULT_CASE_FILTERS);
              onClear();
            }}
            className="flex-1 py-2.5 rounded-xl border border-[#E5E7EB] text-sm font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draftFilters);
              onClose();
            }}
            className="flex-1 py-2.5 rounded-xl bg-primary-blue text-white text-sm font-semibold hover:bg-[#1255A8] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </>
  );
}

export default function CasesFilterPanel({
  filters,
  isOpen,
  onClose,
  onApply,
  onClear,
}: {
  filters: CaseFilters;
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: CaseFilters) => void;
  onClear: () => void;
}) {
  if (!isOpen) return null;

  return (
    <CasesFilterDialog filters={filters} onClose={onClose} onApply={onApply} onClear={onClear} />
  );
}
