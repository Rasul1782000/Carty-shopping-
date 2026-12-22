import { NgModule, Component } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { registerLocaleData } from '@angular/common';
import localeIn from '@angular/common/locales/en-IN';
import { provideHttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ConciergeModule } from './concierge/concierge.module';
import { CartModule } from './cart/cart.module';
import { CartyApiService } from './services/carty-api.service';

registerLocaleData(localeIn);

@Component({
  selector: 'app-root',
  standalone: false,
  template: `
    <main class="carty-shell">
      <app-concierge></app-concierge>
      <app-cart></app-cart>
    </main>
  `,
})
export class AppComponent {}

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, FormsModule, ConciergeModule, CartModule],
  providers: [provideHttpClient(), CartyApiService],
  bootstrap: [AppComponent],
})
export class AppModule {}
