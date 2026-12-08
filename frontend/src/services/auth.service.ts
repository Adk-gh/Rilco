import supabase from './supabase';

export const authService = {
  async register({ email, password, ...userData }: { email: string; password: string; [key: string]: unknown }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: userData },
    });
    if (error) throw error;
    return data;
  },

  async login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    // Store token for API calls
    if (data.session?.access_token) {
      localStorage.setItem('supabase.auth.token', data.session.access_token);
    }
    return data;
  },

  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    localStorage.removeItem('supabase.auth.token');
  },

  async getSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session?.access_token) {
      localStorage.setItem('supabase.auth.token', data.session.access_token);
    }
    return data.session;
  },

  async getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return data.user;
  },

  async refreshSession() {
    const { data, error } = await supabase.auth.refreshSession();
    if (error) throw error;
    if (data.session?.access_token) {
      localStorage.setItem('supabase.auth.token', data.session.access_token);
    }
    return data.session;
  },

  async updateProfile(updates: Record<string, unknown>) {
    const { data, error } = await supabase.auth.updateUser({ data: updates });
    if (error) throw error;
    return data.user;
  },

  async resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
  },

  onAuthChange(callback: Parameters<typeof supabase.auth.onAuthStateChange>[0]) {
    return supabase.auth.onAuthStateChange((event, session) => {
      if (session?.access_token) {
        localStorage.setItem('supabase.auth.token', session.access_token);
      } else if (event === 'SIGNED_OUT') {
        localStorage.removeItem('supabase.auth.token');
      }
      callback(event, session);
    });
  },
};

export default authService;
