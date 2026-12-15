'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Search, UploadCloud, X } from 'lucide-react';
import { Button, Input } from '@clinsight/ui';
import type { MedicalCase } from '@/lib/patient-api';
import { InsightCard } from './InsightCard';
import { LabUploadPicker } from './upload/LabUploadPicker';

export function InsightsList({
  cases,
  referenceTime,
  maxSizeMb,
}: {
  cases: MedicalCase[];
  referenceTime: number;
  maxSizeMb: number;
}) {
  const [query, setQuery] = useState('');
  const [now, setNow] = useState(referenceTime);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const term = query.trim().toLowerCase();
  const filtered = [...cases]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .filter((report) => (report.title || 'Lab report').toLowerCase().includes(term));
  return (
    <div className="min-w-0 space-y-4">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#767676]"
        />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search insights"
          aria-label="Search insights"
          className="min-h-12 rounded-xl border-[#f0f0f0] bg-[#fafafa] pr-12 pl-12 text-base"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-[#767676]"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
      {term && (
        <p role="status" aria-live="polite" className="text-sm text-[#374151]">
          {filtered.length
            ? `${filtered.length} insight${filtered.length === 1 ? '' : 's'} found`
            : `No insights found for ${query.trim()}`}
        </p>
      )}
      {!cases.length ? (
        <div className="flex flex-col items-center py-8 text-center sm:py-12">
          <Image src="/assets/insights/folder.png" width={220} height={220} alt="" />
          <p className="mt-2 mb-6 max-w-xs text-base leading-6 text-[#374151]">
            Upload your first lab report to get started
          </p>
          <LabUploadPicker
            mode="patient"
            origin="insights"
            maxSizeMb={maxSizeMb}
            trigger={
              <Button
                variant="brand"
                className="min-h-12 w-full max-w-90 gap-2 rounded-xl text-base font-semibold"
              >
                <UploadCloud aria-hidden="true" className="size-5" />
                Upload Result
              </Button>
            }
          />
          <p className="mt-4 text-sm text-[#374151]">
            JPEG, PDF and PNG formats up to {maxSizeMb}MB
          </p>
        </div>
      ) : !filtered.length ? (
        <div className="flex flex-col items-center py-8 text-center sm:py-12">
          <Image src="/assets/insights/folder.png" width={200} height={200} alt="" />
          <h2 className="mt-4 text-xl font-semibold">No matching insights</h2>
          <p className="mt-2 text-sm text-[#374151]">Try another keyword or upload a new result.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {filtered.map((report) => (
            <InsightCard key={report.id} report={report} origin="insights" now={now} />
          ))}
        </ul>
      )}
    </div>
  );
}
