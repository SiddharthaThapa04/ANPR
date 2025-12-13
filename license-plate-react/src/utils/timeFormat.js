// Time formatting utility with timezone and format support

const timezones = [
  { value: 'Asia/Kathmandu', label: 'Kathmandu (GMT+5:45)' },
  { value: 'Asia/Kolkata', label: 'India (GMT+5:30)' },
  { value: 'Asia/Dubai', label: 'Dubai (GMT+4)' },
  { value: 'Asia/Singapore', label: 'Singapore (GMT+8)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (GMT+9)' },
  { value: 'Europe/London', label: 'London (GMT+0)' },
  { value: 'Europe/Paris', label: 'Paris (GMT+1)' },
  { value: 'America/New_York', label: 'New York (GMT-5)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (GMT-8)' },
  { value: 'UTC', label: 'UTC' },
];

function getTimeSettings() {
  const timeFormat = localStorage.getItem('lp_time_format') || '24h';
  const timezone = localStorage.getItem('lp_timezone') || 'Asia/Kathmandu';
  return { timeFormat, timezone };
}

function formatTime(timestamp) {
  if (!timestamp) return '-';

  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return String(timestamp);

  const { timeFormat, timezone } = getTimeSettings();

  try {
    return d.toLocaleString('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: timeFormat === '12h',
    });
  } catch (err) {
    // Fallback if timezone is invalid
    return d.toLocaleString();
  }
}

function formatTimeShort(timestamp) {
  if (!timestamp) return '-';

  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return String(timestamp);

  const { timeFormat, timezone } = getTimeSettings();

  try {
    return d.toLocaleString('en-US', {
      timeZone: timezone,
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: timeFormat === '12h',
    });
  } catch (err) {
    return d.toLocaleString();
  }
}

export { formatTime, formatTimeShort, timezones, getTimeSettings };
