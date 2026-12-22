export { ArchitectureView } from './ArchitectureView';

export const ArchitectureModule = {
  name: 'ArchitectureModule',
  standalone: false,
  services: [],
  exports: ['ArchitectureView'],
} as const;
