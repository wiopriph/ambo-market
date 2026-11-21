/** Сумма в kz; для null и undefined - пустая строка, нечисловое значение возвращается как есть. */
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
