'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowUpCircle, LoaderCircle, Send, X } from 'lucide-react';
import { addLabResultAction } from '@/actions/patient-data';
import { guestLabTypes } from '@/lib/guest-lab-file';
import { usePatientChat } from '@/hooks/usePatientChat';
import { buildTimeline, getTimelineReviews } from '@/lib/flo/timeline';
import { FloReviewCard } from './FloReviewCard';
import { FloBubble, FloPending } from './FloBubble';
import { FloFormattedMessage } from './FloFormattedMessage';
import { GuestLimitSheet } from './GuestLimitSheet';
import type { ChatMode } from '@/actions/patient-chat';
import { uploadHome, type ChatOrigin } from '@/lib/lab-upload';

export function FloConversation({
  caseId,
  mode,
  fullPage = true,
  uploadLimitMb = 10,
  returnTo = 'insights',
}: {
  caseId: string;
  mode: ChatMode;
  fullPage?: boolean;
  uploadLimitMb?: number;
  returnTo?: ChatOrigin;
}) {
  const chat = usePatientChat(caseId, mode);
  const router = useRouter();
  const [editedDraft, setDraft] = useState<string | undefined>('');
  const draft = editedDraft ?? chat.failedText;
  const [attachment, setAttachment] = useState<File>();
  const [attachmentPreview, setAttachmentPreview] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [limitDismissed, setLimitDismissed] = useState(false);
  const [showLimit, setShowLimit] = useState(false);
  const lastDraft = useRef('');
  const lastAttachment = useRef<File | undefined>(undefined);
  const sendLock = useRef(false);
  const textInput = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const timeline = useMemo(
    () => buildTimeline(chat.messages, getTimelineReviews(chat.reviews)),
    [chat.messages, chat.reviews],
  );
  const busy = chat.awaiting || uploading || chat.analysing;
  const isGuest = mode === 'guest';
  const count = chat.messages.filter((message) => message.senderType === 'patient').length;

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [timeline.length, chat.streaming, chat.awaiting]);
  useEffect(() => {
    if (attachmentPreview) return () => URL.revokeObjectURL(attachmentPreview);
  }, [attachmentPreview]);
  useLayoutEffect(() => {
    const input = textInput.current;
    if (input) {
      input.style.height = 'auto';
      input.style.height = Math.max(48, Math.min(112, input.scrollHeight)) + 'px';
    }
  }, [draft]);

  async function submit() {
    if (
      busy ||
      sendLock.current ||
      chat.status === 'session_expired' ||
      (!draft.trim() && !attachment)
    )
      return;
    if (isGuest && (count >= 3 || chat.limitReached)) {
      setShowLimit(true);
      return;
    }
    sendLock.current = true;
    lastDraft.current = draft;
    lastAttachment.current = attachment;
    const text = draft.trim();
    setDraft(undefined);
    setUploadError('');
    chat.clearError();
    try {
      if (attachment) {
        setUploading(true);
        chat.beginUpload();
        const form = new FormData();
        form.set('file', attachment);
        if (text) form.set('note', text);
        const result = await addLabResultAction(caseId, form);
        if (!result.ok) throw new Error(result.message);
        setAttachment(undefined);
        setAttachmentPreview(undefined);
        // The next interpretation is loaded into the existing case timeline.
        await chat.reload();
        router.refresh();
      } else if (!(await chat.send(text))) setDraft(text);
    } catch (cause) {
      chat.cancelUpload();
      setDraft(lastDraft.current);
      setAttachment(lastAttachment.current);
      setUploadError(
        cause instanceof Error
          ? cause.message
          : 'Upload failed. Please select a different file or try again.',
      );
    } finally {
      setUploading(false);
      sendLock.current = false;
    }
  }

  function updateDraft(value: string) {
    setDraft(value);
    setUploadError('');
    chat.clearError();
  }
  function question(value: string) {
    updateDraft(value);
    textInput.current?.focus();
  }

  return (
    <section
      aria-label="Chat with Flo"
      className={
        fullPage
          ? 'fixed inset-0 flex h-dvh min-h-0 flex-col overflow-hidden bg-white'
          : 'flex h-[min(80dvh,800px)] min-h-80 min-w-0 flex-col overflow-hidden rounded-xl bg-white'
      }
    >
      <header className="shrink-0 border-b border-[#f0f0f0]">
        <div className="mx-auto flex h-18 w-full max-w-3xl items-center justify-between gap-4 px-4">
          <Link
            href={returnTo === 'notifications' ? '/notifications' : uploadHome(mode, returnTo)}
            aria-label="Go back"
            className="grid size-11 place-items-center rounded-full"
          >
            <ArrowLeft aria-hidden="true" className="size-5 text-[#111827]" />
          </Link>
          <h1 className="min-w-0 truncate text-center text-lg leading-[27px] tracking-[-0.18px] text-[#1b1b1b]">
            {chat.title || 'Chat with Flo'}
          </h1>
          <span aria-hidden="true" className="w-11 shrink-0" />
        </div>
      </header>
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-3xl space-y-3 px-4 pt-6 pb-6">
          {chat.loading ? (
            <p
              role="status"
              className="flex items-center justify-center gap-2 py-7 text-sm text-[#767676]"
            >
              <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />{' '}
              Loading chat...
            </p>
          ) : chat.loadError ? (
            <div role="alert" className="py-7 text-center text-sm text-[#767676]">
              <p>{chat.loadError}</p>
              <button
                type="button"
                onClick={() => void chat.reload()}
                className="mt-3 min-h-11 px-4 font-medium text-primary-blue"
              >
                Retry
              </button>
            </div>
          ) : timeline.length === 0 ? (
            <p className="py-7 text-center text-sm text-[#767676]">
              Ask a question about your{' '}
              <strong className="font-semibold text-primary-blue">Flo</strong> review to start the
              chat.
            </p>
          ) : (
            timeline.map((item) =>
              item.type === 'interpretation' ? (
                <FloReviewCard key={item.id} review={item.review} onQuestionPress={question} />
              ) : (
                <FloBubble key={item.id} message={item.message} />
              ),
            )
          )}
          {chat.awaiting &&
            (chat.streaming ? (
              <div className="min-w-0 max-w-[92%] rounded-xl [overflow-wrap:anywhere] sm:max-w-[88%] bg-[#fafafa] px-3 py-2.5">
                <FloFormattedMessage text={chat.streaming} />
              </div>
            ) : (
              <FloPending />
            ))}
          <div ref={end} />
        </div>
      </div>
      <footer className="shrink-0 bg-white pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full max-w-3xl px-4 pt-3">
          {chat.status === 'session_expired' && (
            <p role="alert" className="mb-2 text-center text-xs text-red-600">
              Your session has expired. Please{' '}
              <Link href="/login" className="underline">
                log in again
              </Link>{' '}
              to continue chatting.
            </p>
          )}
          {(chat.status === 'connecting' || chat.status === 'disconnected') && (
            <p role="status" className="mb-2 text-center text-xs text-[#767676]">
              {chat.status === 'connecting'
                ? 'Reconnecting...'
                : 'Connection lost. Messages may not send in real time.'}{' '}
              <button onClick={chat.reconnect} className="min-h-8 px-1 text-primary-blue underline">
                Reconnect
              </button>
            </p>
          )}
          {(chat.error || uploadError) && (
            <p role="alert" className="mb-2 text-sm text-red-600">
              {uploadError || chat.error}{' '}
              <button
                onClick={() => void chat.checkAgain()}
                className="min-h-8 text-primary-blue underline"
              >
                Check again
              </button>
            </p>
          )}
          {(uploading || chat.analysing) && (
            <p role="status" className="mb-2 flex items-center gap-2 text-sm text-[#767676]">
              <LoaderCircle className="size-4 motion-safe:animate-spin" /> Interpreting uploaded
              result...
            </p>
          )}
          {attachment && (
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-[#fafafa] p-3">
              {attachmentPreview ? (
                <Image
                  src={attachmentPreview}
                  alt=""
                  width={52}
                  height={52}
                  unoptimized
                  className="size-13 rounded-lg object-cover"
                />
              ) : (
                <ArrowUpCircle aria-hidden="true" className="size-6 text-primary-blue" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{attachment.name}</p>
                <p className="text-xs text-[#767676]">
                  {(attachment.size / 1048576).toFixed(2)} MB
                </p>
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  setAttachment(undefined);
                  setAttachmentPreview(undefined);
                }}
                aria-label="Remove attachment"
                className="grid size-11 place-items-center"
              >
                <X className="size-5" />
              </button>
            </div>
          )}
          <input
            ref={fileInput}
            type="file"
            hidden
            accept={guestLabTypes.join(',')}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              if (!guestLabTypes.includes(file.type)) {
                setUploadError('Please upload a PDF, JPG, JPEG, PNG, or WebP file.');
                return;
              }
              if (!file.size || file.size > uploadLimitMb * 1048576) {
                setUploadError(`Choose a file that is ${uploadLimitMb} MB or smaller.`);
                return;
              }
              setUploadError('');
              setAttachment(file);
              setAttachmentPreview(
                file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
              );
            }}
          />
          <form
            className="flex items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <div className="flex min-w-0 flex-1 items-end rounded-3xl bg-[#f5f5f5] px-3">
              {!isGuest && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileInput.current?.click()}
                  aria-label="Upload lab result"
                  className="grid size-12 shrink-0 place-items-center text-[#767676]"
                >
                  <ArrowUpCircle className="size-6" />
                </button>
              )}
              <textarea
                ref={textInput}
                rows={1}
                maxLength={2000}
                value={draft}
                disabled={uploading || chat.status === 'session_expired'}
                onChange={(event) => updateDraft(event.target.value)}
                aria-label="Message"
                placeholder={uploading ? 'Interpreting uploaded result...' : 'Ask about results'}
                className="max-h-28 min-h-12 min-w-0 flex-1 resize-none bg-transparent py-3 text-base leading-6 text-[#1b1b1b] outline-none placeholder:text-[#767676]"
              />
            </div>
            <button
              type="submit"
              aria-label="Send message"
              disabled={
                busy ||
                chat.loading ||
                !!chat.loadError ||
                chat.status === 'session_expired' ||
                (!draft.trim() && !attachment)
              }
              className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-blue text-white disabled:bg-[#f5f5f5] disabled:text-[#767676]"
            >
              {busy ? (
                <LoaderCircle aria-hidden="true" className="size-6 motion-safe:animate-spin" />
              ) : (
                <Send aria-hidden="true" className="size-[26px]" />
              )}
            </button>
          </form>
          <p className="mt-2 text-center text-[11px] leading-4 text-[#767676]">
            Flo provides AI-powered explanations, not medical diagnoses.
          </p>
        </div>
      </footer>
      {isGuest && (
        <GuestLimitSheet
          caseId={caseId}
          origin={returnTo === 'notifications' ? 'home' : returnTo}
          open={showLimit || (chat.limitReached && !limitDismissed)}
          onOpenChange={(open) => {
            setShowLimit(open);
            setLimitDismissed(!open);
          }}
        />
      )}
    </section>
  );
}
