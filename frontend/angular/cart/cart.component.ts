import { Component, OnInit } from '@angular/core';
import { CartyApiService, type CartState } from '../services/carty-api.service';

@Component({
  selector: 'app-cart',
  standalone: false,
  template: `
    <aside class="cart-panel" *ngIf="cart">
      <h3>Live Cart ({{ cart.totals.itemCount }})</h3>
      <div *ngFor="let item of cart.items" class="line">
        <span>{{ item.name }} × {{ item.quantity }}</span>
        <span>₹{{ item.unitPrice * item.quantity | number:'1.0-0':'en-IN' }}</span>
      </div>
      <p class="total">Total: ₹{{ cart.totals.total | number:'1.0-0':'en-IN' }}</p>
    </aside>
  `,
})
export class CartComponent implements OnInit {
  cart: CartState | null = null;

  constructor(private readonly api: CartyApiService) {}

  ngOnInit(): void {
    this.api.getCart().subscribe((state) => (this.cart = state));
  }
}
