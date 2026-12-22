export { CatalogView } from './CatalogView';
export { ProductDetailModal } from './ProductDetailModal';
export { ProductVisual } from './ProductVisual';

export const CatalogModule = {
  name: 'CatalogModule',
  standalone: false,
  services: ['catalogService'],
  exports: ['CatalogView', 'ProductDetailModal', 'ProductVisual'],
} as const;
