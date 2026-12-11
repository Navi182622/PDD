import { supabase } from '../config/supabase';
import { Profile } from '../types';

export class ProfileRepository {
  private async selectFromTable(table: 'profiles' | 'users', userId: string) {
    return supabase.from(table).select('*').eq('id', userId).single();
  }

  async findById(userId: string): Promise<Profile | null> {
    let { data: profileData, error: profileErr } = await this.selectFromTable('profiles', userId);

    // Fallback to legacy `users` table if `profiles` migration hasn't been applied yet
    if (profileErr) {
      const fallback = await this.selectFromTable('users', userId);
      if (!fallback.error && fallback.data) {
        profileData = fallback.data;
        profileErr = null;
      }
    }

    if (!profileErr && profileData) {
      return {
        ...profileData,
        phone: profileData.phone || profileData.phone_number,
        currency: profileData.currency || 'INR',
      };
    }

    // Return a safe default if profile not yet created (trigger may be delayed)
    return {
      id: userId,
      email: 'user@example.com',
      full_name: 'Expense Tracker User',
      phone: '',
      currency: 'INR',
      avatar_url: undefined,
    };
  }

  async update(userId: string, updates: Partial<Profile>): Promise<Profile> {
    const payload: any = { ...updates };
    // Map phone → phone_number (DB column name)
    if (payload.phone) {
      payload.phone_number = payload.phone;
    }
    delete payload.id;
    delete payload.created_at;
    delete payload.phone; // not a DB column

    let { data: profileData, error: profileErr } = await supabase
      .from('profiles')
      .upsert({ id: userId, ...payload }, { onConflict: 'id' })
      .select()
      .single();

    if (profileErr) {
      const fallback = await supabase
        .from('users')
        .upsert({ id: userId, ...payload }, { onConflict: 'id' })
        .select()
        .single();
      if (!fallback.error && fallback.data) {
        profileData = fallback.data;
        profileErr = null;
      }
    }

    if (!profileErr && profileData) {
      return {
        ...profileData,
        phone: profileData.phone_number || profileData.phone,
        currency: profileData.currency || 'INR',
      };
    }

    // Throw so caller knows something went wrong
    throw new Error(profileErr?.message || 'Failed to update profile');
  }
}
