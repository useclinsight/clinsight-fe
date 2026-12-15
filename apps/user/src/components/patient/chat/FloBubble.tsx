'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { FileText, LoaderCircle } from 'lucide-react';
import type { ChatMessage } from '@/lib/flo/chat-types';
import { FloFormattedMessage } from './FloFormattedMessage';

export function FloPending() {
  const labels = [
    'Flo is reading...',
    'Flo is checking...',
    'Flo is reviewing...',
    'Flo is preparing...',
  ];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((value) => (value + 1) % 4), 1200);
    return () => clearInterval(timer);
  }, []);
  return (
    <div
      role="status"
      aria-label="Flo is preparing a response"
      className="flex w-fit max-w-full items-center gap-2.5 rounded-xl bg-[#fafafa] px-3 py-2.5 text-[15px] leading-[22px] text-[#494949]"
    >
      <LoaderCircle
        aria-hidden="true"
        className="size-4 text-primary-blue motion-safe:animate-spin"
      />
      <span aria-hidden="true">{labels[index]}</span>
    </div>
  );
}

export function FloBubble({ message }: { message: ChatMessage }) {
  const mine = message.senderType === 'patient' || message.senderType === 'file';
  const file = message.file;
  const name =
    file?.name ??
    (typeof message.content.attachmentName === 'string' ? message.content.attachmentName : '');
  const uri =
    file?.url ??
    (typeof message.content.attachmentUri === 'string' ? message.content.attachmentUri : '');
  const safeUri = /^(https?:|blob:)/i.test(uri) ? uri : undefined;
  const isImage = file?.mime_type?.startsWith('image/') || /\.(jpe?g|png|webp|heic)$/i.test(name);
  return (
    <div className={'flex ' + (mine ? 'justify-end' : 'justify-start')}>
      <div
        className={
          'min-w-0 max-w-[92%] [overflow-wrap:anywhere] rounded-xl sm:max-w-[88%] px-3 py-2.5 ' +
          (mine ? 'bg-[#1565c0] text-white' : 'bg-[#fafafa] text-[#494949]')
        }
      >
        <span className="sr-only">{mine ? 'You' : 'Flo'}. </span>
        {message.text &&
          message.text !== name &&
          (mine ? (
            <p className="whitespace-pre-wrap text-base leading-6">{message.text}</p>
          ) : (
            <FloFormattedMessage text={message.text} />
          ))}
        {name && (
          <a
            href={safeUri}
            target="_blank"
            rel="noreferrer"
            className="mt-1 flex w-55 max-w-full items-center gap-2.5 rounded-[10px] bg-white p-2.5 text-[#1b1b1b]"
          >
            {isImage && safeUri ? (
              <Image
                src={safeUri}
                alt=""
                width={52}
                height={52}
                unoptimized
                className="size-13 shrink-0 rounded-lg object-cover"
              />
            ) : (
              <FileText
                aria-hidden="true"
                className="size-9 shrink-0 rounded-full bg-[#eaf4ff] p-2 text-primary-blue"
              />
            )}
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-medium">{name}</span>
              <span className="block text-xs text-[#767676]">
                {file?.mime_type?.split('/')[1]?.toUpperCase() ?? 'Uploaded file'}
              </span>
            </span>
          </a>
        )}
      </div>
    </div>
  );
}
