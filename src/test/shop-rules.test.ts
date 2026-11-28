import { describe, expect, it } from 'vitest';
import { shopOrderSchema, validateShopItems } from '@/lib/shop-rules';

const id = '123e4567-e89b-42d3-a456-426614174000';
const product = { id, name: 'Test product', stock: 3, published: true, currency: 'PHP', variants: ['Small', 'Large'] };
describe('Shop order validation', () => {
  it('rejects a zero quantity', () => {
    expect(shopOrderSchema.safeParse({ items: [{ productId: id, quantity: 0 }], shipping: { name: 'Fan', address: 'Manila', country: 'Philippines', phone: '123' } }).success).toBe(false);
  });
  it('counts all variants against existing product inventory', () => {
    expect(() => validateShopItems([{ productId: id, quantity: 2, variant: 'Small' }, { productId: id, quantity: 2, variant: 'Large' }], [product])).toThrow('Only 3 left');
  });
  it('rejects an unavailable variant', () => {
    expect(() => validateShopItems([{ productId: id, quantity: 1, variant: 'Unknown' }], [product])).toThrow('available variant');
  });
  it('rejects unpublished products', () => {
    expect(() => validateShopItems([{ productId: id, quantity: 1, variant: 'Small' }], [{ ...product, published: false }])).toThrow('no longer available');
  });
  it('accepts an in-stock published product with its real variant', () => {
    expect(() => validateShopItems([{ productId: id, quantity: 3, variant: 'Small' }], [product])).not.toThrow();
  });
});