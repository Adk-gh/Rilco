import supabase from './supabase';
import type { Trip, TripFormData } from '../types/trip.types';

export const tripService = {
  async getAll(): Promise<Trip[]> {
    const { data, error } = await supabase.from('driver_trips').select('*').order('departure_date', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getByDriver(driverId: string): Promise<Trip[]> {
    const { data, error } = await supabase.from('driver_trips').select('*').eq('driver_id', driverId).order('departure_date', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async create(trip: TripFormData & { driver_id: string }): Promise<Trip> {
    const { data, error } = await supabase.from('driver_trips').insert({ ...trip, status: 'scheduled' }).select().single();
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Trip>): Promise<Trip> {
    const { data, error } = await supabase.from('driver_trips').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('driver_trips').delete().eq('id', id);
    if (error) throw error;
  },
};

export default tripService;
