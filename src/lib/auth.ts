import { useQuery } from "@tanstack/react-query";
import { supabase, sb } from "./db";

export const SUPER_ADMIN_EMAIL = "blaisevexe0@gmail.com";

export function useUser() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user ?? null;
    },
    staleTime: 60_000,
  });
}

export function useIsAdmin() {
  const u = useUser();
  return useQuery({
    queryKey: ["isAdmin", u.data?.id],
    enabled: !!u.data,
    queryFn: async () => {
      const { data } = await sb.rpc("is_admin");
      return Boolean(data);
    },
  });
}
