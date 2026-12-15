'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { connectFloChat, loadFloChat, sendFloChat, type ChatMode } from '@/actions/patient-chat';
import type { ChatMessage } from '@/lib/flo/chat-types';
import type { AiReviewResult } from '@/lib/flo/review-types';
import {
  getChatSocketUrl,
  getSocketText,
  mergeResponseText,
  normalizeSocketPayload,
  parseSocketPayload,
} from '@/lib/flo/socket';

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'session_expired';
type Payload = Record<string, unknown>;

function mergeMessage(messages: ChatMessage[], incoming: ChatMessage) {
  const index = messages.findIndex(
    (item) =>
      item.id === incoming.id ||
      (item.id.startsWith('optimistic-') &&
        item.senderType === incoming.senderType &&
        item.text === incoming.text),
  );
  if (index < 0) return [...messages, incoming];
  return messages.map((message, i) => (i === index ? incoming : message));
}

export function usePatientChat(caseId: string, mode: ChatMode) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reviews, setReviews] = useState<AiReviewResult[]>([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [failedText, setFailedText] = useState('');
  const sentText = useRef('');
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [analysing, setAnalysing] = useState(false);
  const [awaiting, setAwaiting] = useState(false);
  const [streaming, setStreaming] = useState('');
  const [limitReached, setLimitReached] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  const credentialRef = useRef<Record<string, string>>({});
  const sendingRef = useRef(false);
  const generation = useRef(0);
  const streamRef = useRef('');
  const optimisticRef = useRef<string | null>(null);
  const knownAiIds = useRef(new Set<string>());
  const responseTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const uploadBaseline = useRef<{
    identities: Set<string>;
    startedAt: number;
    checkedAt: number;
  } | null>(null);
  const [run, setRun] = useState(0);

  const reload = useCallback(async () => {
    const current = generation.current;
    try {
      const result = await loadFloChat(caseId, mode);
      if (current !== generation.current) return;
      if (!result.ok) {
        setLoadError(result.message);
        if ([401, 403].includes(result.status)) setStatus('session_expired');
        return;
      }
      setLoadError('');
      setTitle(result.data.title ?? '');
      setReviews(result.data.reviews);
      const upload = uploadBaseline.current;
      if (upload) {
        const next = result.data.reviews.find(
          (review) =>
            !upload.identities.has(
              `${review.id ?? ''}:${review.status}:${review.generatedAt ?? ''}`,
            ) &&
            (!review.generatedAt || Date.parse(review.generatedAt) >= upload.startedAt - 5000) &&
            ['complete', 'completed', 'failed'].includes(review.status),
        );
        const timedOut = Date.now() - upload.checkedAt > 120000;
        if (next || timedOut) {
          // Keep the original baseline on timeout so Check again can resume
          // polling for this upload without treating an older review as new.
          if (next) uploadBaseline.current = null;
          setAnalysing(false);
          if (next?.status === 'failed')
            setError('We could not interpret the uploaded lab result. Please try a clearer file.');
          else if (!next && timedOut)
            setError(
              'Interpreting the uploaded lab result is taking longer than expected. You can keep chatting or try again later.',
            );
          else setError('');
        } else setAnalysing(true);
      } else setAnalysing(['pending', 'processing'].includes(result.data.status));
      setMessages((existing) => {
        let merged = result.data.messages;
        // A history request may finish after a newer socket message arrives.
        // Keep those messages until the server history catches up.
        for (const message of existing) {
          const temporary =
            message.id.startsWith('optimistic-') || message.id.startsWith('streaming-ai-');
          if (
            !merged.some(
              (item) =>
                item.id === message.id ||
                (temporary && item.senderType === message.senderType && item.text === message.text),
            )
          )
            merged = [...merged, message];
        }
        return merged;
      });
    } catch {
      if (current === generation.current)
        setLoadError('We could not load your chat. Please check your connection and try again.');
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [caseId, mode]);

  const finishResponse = useCallback(() => {
    clearTimeout(responseTimer.current);
    clearTimeout(settleTimer.current);
    const text = streamRef.current.trim();
    streamRef.current = '';
    if (text)
      setMessages((current) => [
        ...current,
        {
          id: 'streaming-ai-' + crypto.randomUUID(),
          senderType: 'ai',
          content: { message: text },
          text,
          medicalCaseId: caseId,
          userId: null,
          sentAt: new Date().toISOString(),
        },
      ]);
    setStreaming('');
    setAwaiting(false);
    sendingRef.current = false;
    void reload();
  }, [caseId, reload]);

  useEffect(() => {
    const current = ++generation.current;
    let disposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout>;
    let attempts = 0;
    const active = () => !disposed && generation.current === current;
    const initialLoad = setTimeout(() => {
      void reload();
      void connect();
    }, 0);

    function reconnect() {
      if (!active()) return;
      socketRef.current = null;
      if (attempts >= 6) {
        setStatus('disconnected');
        return;
      }
      setStatus('connecting');
      reconnectTimer = setTimeout(connect, Math.min(1000 * 2 ** attempts++, 30000));
    }

    async function connect() {
      if (!active()) return;
      setStatus('connecting');
      try {
        const auth = await connectFloChat(caseId, mode);
        if (!active()) return;
        if (!auth.ok) {
          if ([401, 403].includes(auth.status)) setStatus('session_expired');
          else reconnect();
          return;
        }
        credentialRef.current = auth.data.guest_session_id
          ? { guest_session_id: auth.data.guest_session_id }
          : { token: auth.data.token! };
        const socket = new WebSocket(getChatSocketUrl());
        socketRef.current = socket;
        const ownsSocket = () => active() && socketRef.current === socket;
        socket.onopen = () => {
          if (!ownsSocket()) {
            socket.close();
            return;
          }
          attempts = 0;
          socket.send(JSON.stringify({ type: 'init', case_id: caseId, ...credentialRef.current }));
          setStatus('connected');
        };
        socket.onmessage = (event) => {
          if (!ownsSocket()) return;
          const parsed = parseSocketPayload(event.data);
          for (const value of Array.isArray(parsed) ? parsed : [parsed]) {
            if (!value || typeof value !== 'object') continue;
            const payload = value as Payload;
            const type = String(payload.type ?? '').toLowerCase();
            if (type === 'error') {
              const reason = String(
                payload.detail ?? payload.message ?? 'Message failed. Please try again.',
              );
              if (/limit|create.*account/i.test(reason) && mode === 'guest') setLimitReached(true);
              setError(reason);
              setFailedText(sentText.current);
              setAwaiting(false);
              sendingRef.current = false;
              setStreaming('');
              streamRef.current = '';
              clearTimeout(responseTimer.current);
              clearTimeout(settleTimer.current);
              if (optimisticRef.current) {
                const id = optimisticRef.current;
                setMessages((items) => items.filter((item) => item.id !== id));
                optimisticRef.current = null;
              }
              continue;
            }
            if (type === 'history') {
              const history = payload.messages ?? payload.data ?? [];
              const mapped = normalizeSocketPayload(history, caseId).filter(
                (message) => message.medicalCaseId === caseId,
              );
              setMessages((items) => mapped.reduce(mergeMessage, items));
              continue;
            }
            if (['token', 'delta', 'chunk', 'stream_chunk'].includes(type)) {
              const text = getSocketText(payload);
              streamRef.current =
                type === 'token'
                  ? streamRef.current + text
                  : mergeResponseText(streamRef.current, text);
              setStreaming(streamRef.current);
              setAwaiting(true);
              clearTimeout(settleTimer.current);
              settleTimer.current = setTimeout(finishResponse, 1500);
              continue;
            }
            if (['done', 'stream_end', 'message_complete'].includes(type)) {
              const text = getSocketText(payload);
              if (text) streamRef.current = mergeResponseText(streamRef.current, text);
              finishResponse();
              continue;
            }
            if (type === 'queued') {
              setAwaiting(true);
              continue;
            }
            const incoming = normalizeSocketPayload(payload, caseId).filter(
              (message) => message.medicalCaseId === caseId,
            );
            for (const message of incoming) {
              setMessages((items) => mergeMessage(items, message));
              if (message.senderType === 'ai') {
                streamRef.current = '';
                setStreaming('');
                setAwaiting(false);
                sendingRef.current = false;
                clearTimeout(responseTimer.current);
                clearTimeout(settleTimer.current);
              }
            }
          }
        };
        socket.onclose = (event) => {
          if (!ownsSocket()) return;
          if ([1008, 4001, 4401, 4403].includes(event.code) && mode === 'patient') {
            // connectFloChat refreshes the patient session before reconnecting.
            reconnect();
          } else reconnect();
        };
        socket.onerror = () => {
          if (ownsSocket()) socket.close();
        };
      } catch {
        if (active()) reconnect();
      }
    }
    return () => {
      clearTimeout(initialLoad);
      disposed = true;
      generation.current = current + 1;
      clearTimeout(reconnectTimer);
      clearTimeout(responseTimer.current);
      clearTimeout(settleTimer.current);
      const socket = socketRef.current;
      socketRef.current = null;
      socket?.close();
    };
  }, [caseId, mode, run, reload, finishResponse]);

  useEffect(() => {
    if (!awaiting && !analysing) return;
    const timer = setInterval(() => {
      void reload();
    }, 4000);
    return () => clearInterval(timer);
  }, [awaiting, analysing, reload]);

  useEffect(() => {
    if (
      awaiting &&
      messages.some((message) => message.senderType === 'ai' && !knownAiIds.current.has(message.id))
    ) {
      clearTimeout(responseTimer.current);
      setAwaiting(false);
      sendingRef.current = false;
    }
  }, [awaiting, messages]);

  async function send(text: string) {
    if (sendingRef.current || !text.trim() || status === 'session_expired') return false;
    const guestCount = messages.filter((message) => message.senderType === 'patient').length;
    if (mode === 'guest' && (guestCount >= 3 || limitReached)) {
      setLimitReached(true);
      return false;
    }
    sendingRef.current = true;
    knownAiIds.current = new Set(
      messages.filter((message) => message.senderType === 'ai').map((message) => message.id),
    );
    setError('');
    setFailedText('');
    sentText.current = text;
    setAwaiting(true);
    const message: ChatMessage = {
      id: 'optimistic-' + crypto.randomUUID(),
      medicalCaseId: caseId,
      senderType: 'patient',
      userId: null,
      sentAt: new Date().toISOString(),
      content: { message: text.trim() },
      text: text.trim(),
    };
    optimisticRef.current = message.id;
    setMessages((items) => [...items, message]);
    streamRef.current = '';
    setStreaming('');
    try {
      const socket = socketRef.current;
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            type: 'message',
            case_id: caseId,
            content: text.trim(),
            ...credentialRef.current,
          }),
        );
      } else {
        const result = await sendFloChat(caseId, mode, text.trim());
        if (!result.ok) {
          if (mode === 'guest' && result.status === 429) setLimitReached(true);
          if ([401, 403].includes(result.status)) setStatus('session_expired');
          throw new Error(result.message);
        }
        if (result.data) setMessages((items) => mergeMessage(items, result.data!));
        void reload();
      }
      responseTimer.current = setTimeout(() => {
        setAwaiting(false);
        sendingRef.current = false;
        setError(
          'Flo is taking longer to reply. You can check again without sending the message twice.',
        );
        void reload();
      }, 120000);
      if (mode === 'guest' && guestCount + 1 >= 3) setLimitReached(true);
      return true;
    } catch (cause) {
      setMessages((items) => items.filter((item) => item.id !== message.id));
      setAwaiting(false);
      sendingRef.current = false;
      setError(cause instanceof Error ? cause.message : 'Message failed. Please try again.');
      return false;
    }
  }

  return {
    messages,
    reviews,
    title,
    loading,
    loadError,
    error,
    failedText,
    status,
    awaiting,
    streaming,
    limitReached,
    analysing,
    send,
    reload,
    checkAgain: () => {
      setError('');
      if (uploadBaseline.current) {
        uploadBaseline.current.checkedAt = Date.now();
        setAnalysing(true);
      }
      return reload();
    },
    reconnect: () => setRun((value) => value + 1),
    clearError: () => {
      setError('');
      setFailedText('');
    },
    beginUpload: () => {
      uploadBaseline.current = {
        identities: new Set(
          reviews.map(
            (review) => `${review.id ?? ''}:${review.status}:${review.generatedAt ?? ''}`,
          ),
        ),
        startedAt: Date.now(),
        checkedAt: Date.now(),
      };
      setAnalysing(true);
    },
    cancelUpload: () => {
      uploadBaseline.current = null;
      setAnalysing(false);
    },
  };
}
