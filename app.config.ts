export default defineAppConfig({
  ui: {
    colors: {
      primary: 'blue',
      neutral: 'zinc',
    },

    breadcrumb: {
      slots: {
        root: 'mb-4',
        list: 'flex items-center gap-1 min-w-0',
        item: 'shrink-0 last:flex-1 last:min-w-0',
        link: 'text-xs md:text-sm hover:text-primary aria-[current=page]:pointer-events-none',
        linkLabel: 'block whitespace-nowrap overflow-hidden text-ellipsis truncate aria-[current=page]:font-medium',
        separator: 'mx-1 text-dimmed',
      },

      defaultVariants: {
        color: 'neutral',
      },
    },

    // пустые состояния без рамки: текст по центру на фоне страницы
    empty: {
      slots: {
        root: 'gap-3 py-10 sm:py-14',
        avatar: 'mb-1',
        description: 'text-pretty',
      },

      defaultVariants: {
        variant: 'naked',
      },
    },
  },
});
