export type UploadMode = 'patient' | 'guest';
export type UploadOrigin = 'home' | 'insights';
export type ChatOrigin = UploadOrigin | 'notifications';
export type UploadFailure = 'file-type' | 'file-size' | 'network' | 'upload' | 'limit' | 'session';

export function uploadOrigin(value: unknown): UploadOrigin {
  return value === 'insights' ? 'insights' : 'home';
}

export function uploadHome(mode: UploadMode, origin: UploadOrigin = 'home') {
  return mode === 'guest' ? '/guest' : origin === 'insights' ? '/insights' : '/dashboard';
}

export function uploadPreviewPath(
  mode: UploadMode,
  origin: UploadOrigin,
  caseId?: string,
  draftId?: string,
) {
  const base = mode === 'guest' ? '/guest/upload' : '/upload';
  return `${base}?from=${origin}${caseId ? `&caseId=${encodeURIComponent(caseId)}` : ''}${draftId ? `&draft=${encodeURIComponent(draftId)}` : ''}`;
}

export function labReviewPath(mode: UploadMode, caseId: string, origin: UploadOrigin) {
  const base = mode === 'guest' ? '/guest/upload' : '/upload';
  return `${base}/${encodeURIComponent(caseId)}/review?from=${origin}`;
}

export function labChatPath(mode: UploadMode, caseId: string, origin: ChatOrigin) {
  const base =
    mode === 'guest'
      ? `/guest/${encodeURIComponent(caseId)}/chat`
      : `/chat/${encodeURIComponent(caseId)}`;
  return `${base}?from=${origin}`;
}
