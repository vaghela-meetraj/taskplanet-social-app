/**
 * Formats an ISO date string into a relative timestamp (e.g. "3 minutes ago", "1 day ago").
 */
export function formatTimeAgo(dateString) {
  if (!dateString) return 'just now';
  const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);

  if (seconds < 45) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? 'day' : 'days'} ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months} ${months === 1 ? 'month' : 'months'} ago`;

  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? 'year' : 'years'} ago`;
}

const AVATAR_TONES = [
  '#2563eb',
  '#0f766e',
  '#b45309',
  '#be123c',
  '#0369a1',
  '#15803d',
  '#334155',
  '#0e7490',
];

/**
 * Returns a consistent solid accent background style for a given username.
 */
export function getAvatarStyle(seed) {
  const str = String(seed || 'taskplanet');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_TONES.length;
  return { backgroundColor: AVATAR_TONES[index] };
}

/**
 * Computes consistent 1-2 letter initials from a display name or username.
 */
export function getInitials(name, username) {
  const source = (name || username || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}
