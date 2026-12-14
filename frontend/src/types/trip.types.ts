export type TripStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

export interface Trip {
  id: string;
  driver_id: string;
  driver_name: string;
  vehicle_id: string | null;
  vehicle_plate?: string;
  origin: string;
  destination: string;
  purpose: string;
  departure_date: string;
  departure_time: string;
  arrival_date?: string;
  arrival_time?: string;
  distance_km?: number;
  fuel_consumed?: number;
  status: TripStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface TripFormData {
  project_id?: string | null;
  vehicle_id: string | null;
  origin: string;
  destination: string;
  purpose: string;
  departure_date: string;
  departure_time: string;
  status?: TripStatus;
}
