import { TestBed } from '@angular/core/testing';
import type { Offer } from '../../services/shipments';
import { OfferCard } from './offer-card';

it('показывает подпись для старого отклика без рейтинга', () => {
  const offer: Offer = {
    id: 'legacy',
    carrier: 'Учебный перевозчик',
    price: 85000,
    receivedAt: 0,
    risk: null,
    level: null,
    factors: [],
  };
  const fixture = TestBed.createComponent(OfferCard);
  fixture.componentRef.setInput('proposal', offer);
  fixture.detectChanges();

  expect(fixture.nativeElement.querySelector('.offer-rating').textContent.trim()).toBe(
    'Рейтинг не указан',
  );
});
