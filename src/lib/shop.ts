import { queryOptions, useQuery } from '@tanstack/react-query';
import { useUser } from './auth';
import { getShop, getShopAccount, getProductReviews } from './shop.functions';

export const shopQuery = queryOptions({ queryKey: ['shop'], queryFn: () => getShop() });
export const reviewsQuery = (id: string) => queryOptions({ queryKey: ['product-reviews', id], queryFn: () => getProductReviews({ data: { id } }) });
export function useShopAccount() {
  const user = useUser();
  const fn = getShopAccount;
  return useQuery({ queryKey: ['shop-account', user.data?.id], queryFn: () => fn(), enabled: !!user.data });
}