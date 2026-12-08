export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidPhone = (phone: string): boolean => {
  const phoneRegex = /^[+]?[0-9]{10,13}$/;
  return phoneRegex.test(phone.replace(/[\s-]/g, ''));
};

export const isValidPassword = (password: string): { valid: boolean; message: string } => {
  if (password.length < 6) {
    return { valid: false, message: 'Password must be at least 6 characters' };
  }
  return { valid: true, message: '' };
};

export const isRequired = (value: string): boolean => {
  return value.trim().length > 0;
};

export const isValidDate = (date: string): boolean => {
  const parsed = new Date(date);
  return !isNaN(parsed.getTime());
};

export const isDateInFuture = (date: string): boolean => {
  return new Date(date) > new Date();
};

export const isDateInPast = (date: string): boolean => {
  return new Date(date) < new Date();
};
