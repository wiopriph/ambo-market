/** Первая буква имени для аватара-заглушки; без имени - "U" (Utilizador). */
export function getNameInitial(name: string | null | undefined): string {
  return (name || 'U').charAt(0).toUpperCase();
}
