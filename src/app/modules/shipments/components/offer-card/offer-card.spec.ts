import { TestBed } from '@angular/core/testing';
import type { Offer } from '../../services/shipments';
import { OfferCard } from './offer-card';

it('показывает подсказки о сроке и риске для старого отклика', () => {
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

  expect(fixture.nativeElement.querySelector('.offer-delivery').textContent.trim()).toBe(
    'Срок доставки не указан',
  );
  expect(fixture.nativeElement.querySelector('.risk-value').textContent.trim()).toBe(
    'Нет сохранённой оценки',
  );
});
