import { z } from 'zod';

export const shopOrderSchema = z.object({
  items: z.array(z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(100), variant: z.string().trim().max(200).optional() })).min(1).max(100),
  shipping: z.object({ name: z.string().trim().min(1).max(200), address: z.string().trim().min(1).max(1000), country: z.string().trim().min(1).max(100), phone: z.string().trim().min(1).max(50) }),
});

export function variantNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    if (typeof item === 'string') return item.trim() ? [item] : [];
    if (item && typeof item === 'object' && 'name' in item && typeof item.name === 'string') return [item.name];
    return [];
  });
}

export function validateShopItems(items: z.infer<typeof shopOrderSchema>['items'], products: { id: string; name: string; stock: number | null; published: boolean; currency: string; variants: unknown }[]) {
  const quantities = new Map<string, number>();
  const currencies = new Set<string>();
  for (const item of items) {
    const product = products.find(p => p.id === item.productId);
    if (!product?.published) throw new Error('A product in your cart is no longer available.');
    const variants = variantNames(product.variants);
    if ((variants.length && !variants.includes(item.variant ?? '')) || (!variants.length && item.variant)) throw new Error(`Choose an available variant for ${product.name}.`);
    quantities.set(product.id, (quantities.get(product.id) ?? 0) + item.quantity);
    if ((quantities.get(product.id) ?? 0) > (product.stock ?? 0)) throw new Error(`Only ${product.stock ?? 0} left of ${product.name}.`);
    currencies.add(product.currency);
  }
  if (currencies.size > 1) throw new Error('Please check out products in the same currency together.');
}