export { ConciergeView } from './ConciergeView';

export const ConciergeModule = {
  name: 'ConciergeModule',
  standalone: false,
  services: ['conciergeService', 'cartService'],
  exports: ['ConciergeView'],
} as const;
