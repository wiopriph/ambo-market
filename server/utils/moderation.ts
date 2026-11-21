import type { SupabaseClient } from '@supabase/supabase-js';
import { digitsOnly } from '~~/server/utils/blocklist';


// фактически навсегда; снять бан: Dashboard -> Authentication -> Users -> Unban
const BAN_FOREVER = '876000h';

/** Штатный бан Supabase Auth: вход блокируется. */
export async function banUser(client: SupabaseClient, userId: string) {
  const { error } = await client.auth.admin.updateUserById(userId, { 'ban_duration': BAN_FOREVER });

  return { error };
}

/** Номер в блоклист: перерегистрация с ним не пройдёт. */
export async function blockPhone(client: SupabaseClient, phone: string | null | undefined, note: string) {
  if (!phone) {
    return;
  }

  await client
    .from('blocklist')
    .upsert({ kind: 'phone', value: digitsOnly(phone), note }, { onConflict: 'kind,value' });
}
