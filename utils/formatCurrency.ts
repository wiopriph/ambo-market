/**
 * Форматирование денежной суммы под локаль и валюту
 *
 * @param {number | string | null} value - число для форматирования; для null вернётся пустая строка
 * @param {number} fractionDigits - количество знаков после запятой
 * @param {'currency' | 'decimal'} style - decimal - без валютного знака
 * @param {string} locale - локаль ('en-US', 'pt-PT', и т.д.)
 * @returns {string | number} отформатированное значение или оригинал
 */
export default function(
  value: string | number | null | undefined,
  fractionDigits = 0,
  style: 'currency' | 'decimal' = 'currency',
  locale = 'pt-PT',
): string | number {
  if (value === null || value === undefined) {
    return '';
  }

  const fraction: number = Number.isInteger(fractionDigits) && fractionDigits >= 0 ? fractionDigits : 2;

  const options: Intl.NumberFormatOptions = {
    minimumFractionDigits: fraction,
    maximumFractionDigits: fraction,
    style: style === 'currency' ? 'decimal' : style,
  };

  const numericValue = typeof value === 'string' ? parseFloat(value) : value;

  if (isNaN(numericValue)) {
    return value;
  }

  const numberFormat = new Intl.NumberFormat(locale, options);
  const formattedValue = numberFormat.format(numericValue);

  return style === 'currency' ? `${formattedValue} kz` : formattedValue;
}
