export function insightAge(createdAt: string, now: number) {
  const created = Date.parse(createdAt);
  if (!Number.isFinite(created)) return 'Unknown time';
  const seconds = Math.floor(Math.max(0, now - created) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}
