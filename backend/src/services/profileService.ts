import { ProfileRepository } from '../repositories/profileRepository';

const repository = new ProfileRepository();

export class ProfileService {
  async getProfile(userId: string) {
    return await repository.findById(userId);
  }

  async updateProfile(userId: string, updates: any) {
    return await repository.update(userId, updates);
  }
}
