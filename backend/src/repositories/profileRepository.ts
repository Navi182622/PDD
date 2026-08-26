import { supabase } from '../config/supabase';
import { Profile } from '../types';

export class ProfileRepository {
  async findById(userId: string): Promise<Profile | null> {
    const { data: profileData, error: profileErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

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

    const { data: profileData, error: profileErr } = await supabase
      .from('profiles')
      .upsert({ id: userId, ...payload }, { onConflict: 'id' })
      .select()
      .single();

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
