import supabase from './supabase';
import type { Procedure } from '../types/procedure.types';

export const procedureService = {
  async getAll(): Promise<Procedure[]> {
    const { data, error } = await supabase.from('procedures').select('*').order('title');
    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<Procedure> {
    const { data, error } = await supabase.from('procedures').select('*').eq('id', id).single();
    if (error) throw error;
    return data;
  },

  async create(procedure: Omit<Procedure, 'id' | 'created_at' | 'updated_at'>): Promise<Procedure> {
    const { data, error } = await supabase.from('procedures').insert(procedure).select().single();
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Procedure>): Promise<Procedure> {
    const { data, error } = await supabase.from('procedures').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('procedures').delete().eq('id', id);
    if (error) throw error;
  },
};

export default procedureService;
