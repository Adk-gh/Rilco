import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { useAuth } from "../contexts/AuthContext";

export interface UserIdentity {
  /** Display name of the signed-in user. */
  name: string;
  /** Role label (from the roles table via employee_profiles). */
  role: string;
}

/**
 * Resolves the signed-in user's display name and role.
 *
 * The authoritative values live in the `employee_profiles` table
 * (`full_name`, and the role name via the `roles` join), keyed by the auth
 * user id. Seeded accounts may have an empty `user_metadata.full_name`, so
 * we look the profile up directly and only fall back to auth metadata /
 * the given defaults while loading or if no profile row exists.
 */
export function useUserIdentity(
  fallbackName: string,
  fallbackRole: string
): UserIdentity {
  const { user } = useAuth();
  const [identity, setIdentity] = useState<UserIdentity>(() => ({
    name: user?.user_metadata?.full_name || fallbackName,
    role: fallbackRole,
  }));

  useEffect(() => {
    if (!user) return;

    // Prefer what metadata already has while the profile loads.
    setIdentity({
      name: user.user_metadata?.full_name || fallbackName,
      role: fallbackRole,
    });

    let cancelled = false;

    (async () => {
      try {
        const { data, error } = await supabase
          .from("employee_profiles")
          .select("full_name, role:roles(name)")
          .eq("id", user.id)
          .maybeSingle();

        if (cancelled) return;
        if (!error && data) {
          // The roles join is one-to-one at runtime, but supabase-js types
          // it as an array — normalize both shapes.
          const joined = data.role as { name?: string } | { name?: string }[] | null;
          const roleName = Array.isArray(joined) ? joined[0]?.name : joined?.name;
          setIdentity((prev) => ({
            name: data?.full_name || prev.name,
            role: roleName || prev.role,
          }));
        }
      } catch {
        // Non-fatal: keep the metadata/fallback identity.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, fallbackName, fallbackRole]);

  return identity;
}

export default useUserIdentity;
