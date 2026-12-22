export { CartDrawer } from './CartDrawer';

export const CartModule = {
  name: 'CartModule',
  standalone: false,
  services: ['cartService'],
  exports: ['CartDrawer'],
} as const;
