import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Keep custom type sizes distinct from text colors when consumers override classes.
const merge = extendTailwindMerge({
  extend: {
    classGroups: {
      shadow: [
        {
          shadow: [
            {
              inspectr: ['input', 'card', 'dropdown'],
              'dark-inspectr': ['input', 'card', 'dropdown']
            }
          ]
        }
      ],
      rounded: [
        {
          rounded: [
            {
              inspectr: ['small', 'default', 'full'],
              'dark-inspectr': ['small', 'default', 'full']
            }
          ]
        }
      ],
      'font-size': [
        {
          text: [
            'ui',
            'caption',
            'section',
            {
              inspectr: ['label', 'default', 'title', 'metric'],
              'dark-inspectr': ['default', 'title', 'metric']
            }
          ]
        }
      ]
    }
  }
});

export function cn(...inputs) {
  return merge(clsx(inputs));
}
