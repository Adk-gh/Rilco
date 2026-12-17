import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../services/supabase";
import { useEffect, useState } from "react";

interface WorkerTimeEntry {
  id: string;
  employee_id: string;
  full_name: string;
  employee_id_code: string;
  clock_in_time?: string;
  clock_out_time?: string;
  break_start?: string;
  break_end?: string;
  total_hours?: number;
  status?: string;
}

interface UseSafetyOfficerDTRReturn {
  workers: WorkerTimeEntry[];
  loading: boolean;
  punchIn: (employeeId: string) => Promise<void>;
  punchOut: (employeeId: string) => Promise<void>;
}

export function useSafetyOfficerDTR(): UseSafetyOfficerDTRReturn {
  const { user } = useAuth();
  const [workers, setWorkers] = useState<WorkerTimeEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch only workers assigned to this safety officer (via the
  // worker_safety_officers join table — a worker may have several officers)
  const fetchWorkers = async () => {
    if (!user) {
      setWorkers([]);
      setLoading(false);
      return;
    }
    try {
      // 1. Which workers are assigned to me?
      const { data: assignments, error: assignError } = await supabase
        .from('worker_safety_officers')
        .select('worker_id')
        .eq('safety_officer_id', user.id);
      if (assignError) throw assignError;

      const workerIds = (assignments || []).map((a) => a.worker_id);
      if (workerIds.length === 0) {
        setWorkers([]);
        return;
      }

      // 2. Their profiles + time entries
      const { data, error } = await supabase
        .from('employee_profiles')
        .select(`
          *,
          time_entries!employee_profiles_id_fkey (
            id,
            clock_in_time,
            clock_out_time,
            break_start,
            break_end,
            total_hours,
            status
          )
        `)
        .in('id', workerIds);

      if (error) throw error;
      setWorkers(data || []);
    } catch (err) {
      console.error('Error fetching workers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const punchIn = async (employeeId: string) => {
    try {
      const now = new Date();
      await supabase
        .from('time_entries')
        .insert({
          employee_id: employeeId,
          date: now.toISOString().split('T')[0],
          clock_in_time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'present'
        });
      await fetchWorkers();
    } catch (err) {
      console.error('Error punching in:', err);
    }
  };

  const punchOut = async (employeeId: string) => {
    try {
      const now = new Date();
      // Get current time entry for today
      const { data: existing } = await supabase
        .from('time_entries')
        .select('*')
        .eq('employee_id', employeeId)
        .eq('date', new Date().toISOString().split('T')[0])
        .single();

      if (existing && !existing.clock_out_time) {
        await supabase
          .from('time_entries')
          .update({
            clock_out_time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            total_hours: null, // Calculate later if needed
            status: 'present'
          })
          .eq('id', existing.id);
      }
      await fetchWorkers();
    } catch (err) {
      console.error('Error punching out:', err);
    }
  };

  return { workers, loading, punchIn, punchOut };
}