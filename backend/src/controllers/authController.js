import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { publicUser } from '../utils/userHelpers.js';

export async function register(req, res) {
  const { email, password, fullName, dateOfBirth } = req.body;

  if (!email || !password || !fullName) {
    return res.status(400).json({ error: 'Email, password, and full name are required' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    email: email.toLowerCase(),
    passwordHash,
    fullName: fullName.trim(),
    role: 'patient',
    dateOfBirth: dateOfBirth || null,
  });

  const token = signToken(user);
  res.status(201).json({ token, user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (role && user.role !== role) {
    return res.status(403).json({
      error: `This account is registered as a ${user.role}, not a ${role}`,
    });
  }

  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
}

export async function getMe(req, res) {
  const user = await User.findById(req.user.id).catch(() => null);
  if (!user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  res.json({ user: publicUser(user) });
}
