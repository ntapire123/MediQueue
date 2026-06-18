function publicUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    dateOfBirth: user.dateOfBirth,
  };
}

export { publicUser };
