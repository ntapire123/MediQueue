import mongoose from 'mongoose';

export function isValidObjectId(id) {
  if (id == null || id === '') return false;
  const str = String(id);
  if (!mongoose.Types.ObjectId.isValid(str)) return false;
  return String(new mongoose.Types.ObjectId(str)) === str;
}
