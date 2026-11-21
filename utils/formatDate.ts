const LOCALES = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  pt: ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'],
};

/** Сегодня - только время, в этом году - день, месяц и время, раньше - день, месяц и год. */
function formatLocalizedDate(timestamp: Date | string | number, locale = 'en') {
  const date = new Date(timestamp);
  const today = new Date();
  const monthNames = LOCALES[locale as keyof typeof LOCALES] || LOCALES.en;

  const isSameDay = date.toDateString() === today.toDateString();
  const isThisYear = date.getFullYear() === today.getFullYear();

  const day = date.getDate();
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear();
  const time = date.toTimeString().slice(0, 5);

  if (isSameDay) {
    return time;
  }

  if (isThisYear) {
    return `${day} ${month} ${time}`;
  }

  return `${day} ${month} ${year}`;
}

function formatFullDate(timestamp: Date | string | number, locale = 'en') {
  const date = new Date(timestamp);
  const monthNames = LOCALES[locale as keyof typeof LOCALES] || LOCALES.en;

  const day = date.getDate();
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear();

  return `${day} ${month} ${year}`;
}

export { formatLocalizedDate, formatFullDate };
