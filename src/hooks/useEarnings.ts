import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';

export function useUserEarnings() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['user-earnings', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      if (!user?.id) return { totalCents: 0, balanceCents: 0 };

      const { data: wallet } = await supabase
        .from('user_wallets')
        .select('balance_cents')
        .eq('user_id', user.id)
        .maybeSingle();

      const { data: log } = await supabase
        .from('earnings_log')
        .select('amount_cents')
        .eq('user_id', user.id);

      const totalCents = (log ?? []).reduce(
        (sum, row) => sum + (row.amount_cents ?? 0),
        0,
      );

      return {
        totalCents,
        balanceCents: wallet?.balance_cents ?? 0,
      };
    },
  });
}
