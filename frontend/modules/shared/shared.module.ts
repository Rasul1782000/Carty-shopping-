export { Header, type AppView } from './Header';

export const SharedModule = {
  name: 'SharedModule',
  standalone: false,
  exports: ['Header'],
} as const;
