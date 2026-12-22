import App from './App';
import { SharedModule } from './modules/shared/shared.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { CartModule } from './modules/cart/cart.module';
import { ConciergeModule } from './modules/concierge/concierge.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { ArchitectureModule } from './modules/architecture/architecture.module';

export const AppModule = {
  name: 'AppModule',
  standalone: false,
  imports: [
    SharedModule,
    CatalogModule,
    CartModule,
    ConciergeModule,
    MetricsModule,
    ArchitectureModule,
  ],
  bootstrap: App,
} as const;

export default App;
