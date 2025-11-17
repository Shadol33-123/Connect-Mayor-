import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';

interface AppSetting { key: string; value: string; }

export function useAppSettings() {
  return useQuery<{ monetizationEnabled: boolean }>({
    queryKey: ['app-settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('app_settings').select('key,value').in('key',['monetization_enabled']);
      if (error) throw error;
      const map = new Map((data||[]).map((r: AppSetting) => [r.key, r.value]));
      const raw = (map.get('monetization_enabled') || '').trim().toLowerCase();
      const truthy = ['true','1','on','enabled','yes'];
      return { monetizationEnabled: truthy.includes(raw) };
    }
  });
}