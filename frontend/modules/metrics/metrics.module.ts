export { MetricsView } from './MetricsView';

export const MetricsModule = {
  name: 'MetricsModule',
  standalone: false,
  services: ['metricsService'],
  exports: ['MetricsView'],
} as const;
