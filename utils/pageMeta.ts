type PageMetaOptions = {
  // служебные страницы (вход, форма публикации) в индекс не идут
  isNoindex?: boolean;
};

/** Description и пары title/description для Open Graph и Twitter: одинаковый набор на каждой странице. */
export function buildPageMeta(title: string, description: string, { isNoindex = false }: PageMetaOptions = {}) {
  return [
    { key: 'description', name: 'description', content: description },
    { key: 'og:title', property: 'og:title', content: title },
    { key: 'og:description', property: 'og:description', content: description },
    { key: 'twitter:title', property: 'twitter:title', content: title },
    { key: 'twitter:description', property: 'twitter:description', content: description },
    ...(isNoindex ? [{ key: 'robots', name: 'robots', content: 'noindex, nofollow' }] : []),
  ];
}
