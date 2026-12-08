export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  avatar_url?: string;
  phone?: string;
  department?: string;
  position?: string;
  created_at: string;
  updated_at: string;
}

export interface UserProfile extends User {
  address?: string;
  emergency_contact?: string;
  emergency_phone?: string;
  date_of_birth?: string;
  date_hired?: string;
}
