import { Component, OnInit } from '@angular/core';
import { CartyApiService } from '../services/carty-api.service';

@Component({
  selector: 'app-concierge',
  standalone: false,
  template: `
    <section class="concierge-shell">
      <div class="messages">
        <article *ngFor="let msg of messages" class="msg">
          <strong>{{ msg.role }}:</strong> {{ msg.content }}
        </article>
      </div>
      <form (ngSubmit)="send()">
        <input [(ngModel)]="draft" name="draft" placeholder="Ask for Christmas gifts in INR..." />
        <button type="submit">Send</button>
      </form>
    </section>
  `,
})
export class ConciergeComponent implements OnInit {
  draft = '';
  messages: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  constructor(private readonly api: CartyApiService) {}

  ngOnInit(): void {
    this.api.getCart().subscribe();
  }

  send(): void {
    const prompt = this.draft.trim();
    if (!prompt) return;
    this.draft = '';
    this.messages.push({ role: 'user', content: prompt });
    this.api.streamConcierge(prompt, (delta) => {
      const last = this.messages[this.messages.length - 1];
      if (!last || last.role !== 'assistant') {
        this.messages.push({ role: 'assistant', content: delta });
      } else {
        last.content += delta;
      }
    });
  }
}
