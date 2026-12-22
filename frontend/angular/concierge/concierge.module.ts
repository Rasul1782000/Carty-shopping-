import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConciergeComponent } from './concierge.component';

@NgModule({
  declarations: [ConciergeComponent],
  imports: [CommonModule, FormsModule],
  exports: [ConciergeComponent],
})
export class ConciergeModule {}
