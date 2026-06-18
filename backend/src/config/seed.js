import bcrypt from 'bcryptjs';
import User from '../models/User.js';

export async function seedProvider() {
  const existing = await User.findOne({
    email: 'provider@mediqueue.com',
    role: 'provider',
  });

  if (existing) return;

  const passwordHash = await bcrypt.hash('Provider123!', 12);
  await User.create({
    email: 'provider@mediqueue.com',
    passwordHash,
    fullName: 'Dr. Sarah Miller',
    role: 'provider',
  });

  console.log('Seeded demo provider account');
}
