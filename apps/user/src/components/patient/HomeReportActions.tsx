'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertDialog, Dialog, DropdownMenu } from 'radix-ui';
import { ChevronRight, Download, LoaderCircle, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { Button, Input } from '@clinsight/ui';
import { toast } from 'sonner';
import { deleteCaseAction, renameCaseAction } from '@/actions/patient-data';

type Operation = 'rename' | 'delete' | 'download';

export function HomeReportActions({
  caseId,
  title,
  canDownload,
  viewHref,
}: {
  caseId: string;
  title: string;
  canDownload: boolean;
  viewHref?: string;
}) {
  const router = useRouter();
  const fieldId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialogTarget = useRef<'rename' | 'delete' | null>(null);
  const lock = useRef(false);
  const [dialog, setDialog] = useState<'rename' | 'delete' | null>(null);
  const [draft, setDraft] = useState(title);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<Operation | null>(null);
  const menuItem =
    'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm outline-none data-[highlighted]:bg-slate-50 data-[disabled]:pointer-events-none data-[disabled]:opacity-40';

  function openDialog(next: 'rename' | 'delete') {
    dialogTarget.current = next;
    setError('');
    setDraft(title);
    setDialog(next);
  }

  function closeDialog() {
    if (lock.current) return;
    dialogTarget.current = null;
    setDialog(null);
    setError('');
  }

  async function mutate(operation: 'rename' | 'delete') {
    if (lock.current || (operation === 'rename' && (!draft.trim() || draft.trim().length > 50)))
      return;
    lock.current = true;
    setBusy(operation);
    setError('');
    try {
      const result =
        operation === 'rename'
          ? await renameCaseAction(caseId, draft.trim())
          : await deleteCaseAction(caseId);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      dialogTarget.current = null;
      setDialog(null);
      toast.success(operation === 'rename' ? 'Insight renamed.' : 'Insight deleted.');
      router.refresh();
    } catch {
      setError('We couldn’t save that change. Please try again.');
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  async function download() {
    if (lock.current || !canDownload) return;
    lock.current = true;
    setBusy('download');
    try {
      const response = await fetch(`/api/cases/${encodeURIComponent(caseId)}/export`, {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!response.ok) {
        if (response.status === 401)
          throw new Error(
            'Your session has expired. Please sign in again to download this report.',
          );
        throw new Error('We couldn’t download this report. Please try again.');
      }
      if (!response.headers.get('Content-Type')?.includes('application/pdf'))
        throw new Error('We couldn’t prepare a PDF for this report. Please try again.');
      const blob = await response.blob();
      if (!blob.size) throw new Error('This report is not ready to download yet.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `clinsight-report-${caseId}.pdf`;
      link.hidden = true;
      document.body.appendChild(link);
      link.click();
      link.remove();
      // Keep the object URL alive long enough for Safari to start the download.
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : 'We couldn’t download this report. Please try again.',
      );
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void mutate('rename');
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button
            ref={trigger}
            type="button"
            variant="ghost"
            size="icon"
            disabled={Boolean(busy)}
            aria-label={`Actions for ${title}`}
            aria-busy={Boolean(busy)}
            className="size-11 shrink-0 rounded-full text-slate-500 hover:text-primary-blue"
          >
            {busy ? (
              <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
            ) : (
              <MoreVertical aria-hidden="true" className="size-5" />
            )}
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={4}
            collisionPadding={12}
            onCloseAutoFocus={(event) => {
              if (dialogTarget.current) event.preventDefault();
            }}
            className="z-50 min-w-48 max-w-[calc(100vw-1.5rem)] rounded-xl border border-[#f0f0f0] bg-white p-1.5 text-[#1b1b1b] shadow-lg"
          >
            <DropdownMenu.Item onSelect={() => openDialog('rename')} className={menuItem}>
              <Pencil aria-hidden="true" className="size-4" />
              Rename
            </DropdownMenu.Item>
            {viewHref && (
              <DropdownMenu.Item asChild className={menuItem}>
                <Link href={viewHref}>
                  <ChevronRight aria-hidden="true" className="size-4" />
                  View
                </Link>
              </DropdownMenu.Item>
            )}
            <DropdownMenu.Item
              disabled={!canDownload || Boolean(busy)}
              onSelect={() => void download()}
              className={menuItem}
            >
              <Download aria-hidden="true" className="size-4" />
              Download PDF
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="my-1 h-px bg-slate-100" />
            <DropdownMenu.Item
              onSelect={() => openDialog('delete')}
              className={menuItem + ' text-red-600 data-[highlighted]:bg-red-50'}
            >
              <Trash2 aria-hidden="true" className="size-4" />
              Delete
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <Dialog.Root
        open={dialog === 'rename'}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/35" />
          <Dialog.Content
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              trigger.current?.focus();
            }}
            className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[20px] bg-white p-6 shadow-xl outline-none"
          >
            <Dialog.Title className="text-xl font-bold text-[#111827]">Rename Insight</Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-5 text-[#374151]">
              Choose a name that helps you find this report.
            </Dialog.Description>
            <form onSubmit={rename} aria-busy={busy === 'rename'} className="mt-5 space-y-4">
              <div className="space-y-2">
                <label htmlFor={fieldId} className="block text-sm font-medium text-[#111827]">
                  New insight title
                </label>
                <Input
                  id={fieldId}
                  value={draft}
                  maxLength={50}
                  required
                  disabled={Boolean(busy)}
                  onChange={(event) => {
                    setDraft(event.target.value);
                    setError('');
                  }}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${fieldId}-error` : `${fieldId}-count`}
                  className="min-h-12 text-base"
                />
                <p id={`${fieldId}-count`} className="text-right text-xs text-[#374151]">
                  {draft.length}/50 characters
                </p>
              </div>
              {error && (
                <p id={`${fieldId}-error`} role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={Boolean(busy)}
                  onClick={closeDialog}
                  className="min-h-12 rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="brand"
                  disabled={Boolean(busy) || !draft.trim()}
                  className="min-h-12 gap-2 rounded-xl"
                >
                  {busy === 'rename' && (
                    <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
                  )}
                  {busy === 'rename' ? 'Renaming…' : 'Rename'}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <AlertDialog.Root
        open={dialog === 'delete'}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/35" />
          <AlertDialog.Content
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              trigger.current?.focus();
            }}
            className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[20px] bg-white p-6 shadow-xl outline-none"
          >
            <AlertDialog.Title className="text-xl font-bold text-[#111827]">
              Delete this insight?
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm leading-6 text-[#374151]">
              This removes the report and its conversation from your insights. This action cannot be
              undone.
            </AlertDialog.Description>
            {error && (
              <p role="alert" className="mt-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <AlertDialog.Cancel asChild>
                <Button
                  type="button"
                  variant="outline"
                  disabled={Boolean(busy)}
                  className="min-h-12 rounded-xl"
                >
                  Cancel
                </Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={Boolean(busy)}
                  onClick={(event) => {
                    event.preventDefault();
                    void mutate('delete');
                  }}
                  className="min-h-12 gap-2 rounded-xl"
                >
                  {busy === 'delete' && (
                    <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
                  )}
                  {busy === 'delete' ? 'Deleting…' : 'Delete'}
                </Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
