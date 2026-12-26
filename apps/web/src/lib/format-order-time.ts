export function formatOrderDateTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  const day = date.toLocaleDateString('fa-IR', { timeZone: 'Asia/Tehran' });
  const time = date.toLocaleTimeString('fa-IR', {
    timeZone: 'Asia/Tehran',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${day} · ساعت ${time}`;
}
