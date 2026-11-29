import { Component, input } from '@angular/core';

const paths = {
  plus: 'M12 5v14m-7-7h14',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  back: 'M20 12H5m6 6-6-6 6-6',
  chevron: 'm9 18 6-6-6-6',
  truck: 'M1 7h13v10H1zM14 10h4l4 4v3h-8m-6 1a2 2 0 1 1-4 0m15 0a2 2 0 1 1-4 0',
  check: 'm5 12 4 4L19 6',
  logout: 'M11 5H4v14h7m3-3 4-4-4-4m-6 4h13',
  box: 'M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9ZM3 7.5l9 4.5 9-4.5M12 12v9',
  close: 'm6 6 12 12m0-12L6 18',
  eye: 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  eyeOff:
    'm3 3 18 18M10 10a3 3 0 0 0 4 4M6 6.8C3.5 8.4 2 12 2 12s3.6 6 10 6a11 11 0 0 0 5-1.2M10 6.2c.6-.1 1.3-.2 2-.2 6.4 0 10 6 10 6a13 13 0 0 1-2.2 2.5',
} as const;

export type IconName = keyof typeof paths;

@Component({
  selector: 'rc-icon',
  template: `<svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path [attr.d]="paths[name()]" />
  </svg>`,
  styles:
    ':host { display: inline-flex; align-items: center; flex: none; width: 20px; height: 20px; } svg { width: 100%; height: 100%; }',
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly paths = paths;
}
