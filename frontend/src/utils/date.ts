const MONTH_ABBREVIATIONS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatDisplayDate(value: string): string {
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!dateOnlyMatch) {
    return value;
  }

  const [, year, month, day] = dateOnlyMatch;
  const monthIndex = Number(month) - 1;
  if (monthIndex < 0 || monthIndex >= MONTH_ABBREVIATIONS.length) {
    return value;
  }

  return `${day} ${MONTH_ABBREVIATIONS[monthIndex]}, ${year}`;
}
