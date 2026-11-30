import { useQuery } from "@tanstack/react-query";
import { supabase, sb } from "./db";

export const SUPER_ADMIN_EMAIL = "blaisevexe0@gmail.com";

export function useUser() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      return data.user ?? null;
    },
    staleTime: 60_000,
  });
}

export function useIsAdmin() {
  const user = useUser();
  return useQuery({
    queryKey: ["isAdmin", user.data?.id],
    enabled: !!user.data,
    queryFn: async () => {
      const { data, error } = await sb.rpc("is_admin");
      if (error) throw error;
      return data === true;
    },
  });
}
