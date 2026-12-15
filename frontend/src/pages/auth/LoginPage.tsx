import { useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getUserRole, getDefaultRouteForRole } from '../../utils/roleUtils';
import {
  faBuilding,
  faUserShield,
  faTruck,
  faUserTie,
  faHardHat,
  faWarehouse,
  faEye,
  faEyeSlash,
} from '@fortawesome/free-solid-svg-icons';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@rilco.com', icon: faUserShield },
  { label: 'Driver', email: 'driver@rilco.com', icon: faTruck },
  { label: 'Office Staff', email: 'employee@rilco.com', icon: faUserTie },
  { label: 'Safety Officer', email: 'safety@rilco.com', icon: faHardHat },
  { label: 'Warehouse Staff', email: 'dekbermas@gmail.com', icon: faWarehouse },
];

export default function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const history = useHistory();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      const role = getUserRole(user);
      const redirectPath = getDefaultRouteForRole(role);
      history.replace(redirectPath);
    }
  }, [isAuthenticated, user, history]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { user: loggedInUser } = await login(email, password);
      const role = getUserRole(loggedInUser);
      const redirectPath = getDefaultRouteForRole(role);
      history.replace(redirectPath);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
      <div className="w-full max-w-[400px]">
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="w-14 h-14 bg-zinc-900 rounded-[16px] flex items-center justify-center shadow-lg shadow-zinc-900/20 mb-5">
            <FontAwesomeIcon icon={faBuilding} className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 leading-tight">RILCO Builder</h1>
          <p className="text-[13px] font-medium text-zinc-500 mt-1 uppercase tracking-widest">Attendance System</p>
        </div>

        <div className="bg-white rounded-[24px] shadow-xl border border-zinc-100 p-8">
          <h2 className="text-lg font-bold text-zinc-900 mb-6 tracking-tight">Sign In to your account</h2>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="employee@rilco.com"
                className="w-full px-4 py-3.5 bg-zinc-50 border border-zinc-200 rounded-xl text-[13px] font-medium text-zinc-900 focus:ring-2 focus:ring-zinc-900 focus:border-zinc-900 outline-none transition-all placeholder:text-zinc-400"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3.5 pr-12 bg-zinc-50 border border-zinc-200 rounded-xl text-[13px] font-medium text-zinc-900 focus:ring-2 focus:ring-zinc-900 focus:border-zinc-900 outline-none transition-all placeholder:text-zinc-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} className="w-4 h-4" />
                </button>
              </div>
            </div>

            {error && (
              <p className="text-[12px] font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-zinc-900 text-white font-semibold py-3.5 rounded-xl shadow-md shadow-zinc-900/10 hover:bg-zinc-800 active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <FontAwesomeIcon icon={faBuilding} className="w-4 h-4" />
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-zinc-100 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-3">Quick Demo Login</p>
            <div className="flex flex-wrap justify-center gap-3 text-[12px] font-medium text-zinc-600">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('demo123');
                  }}
                  className="bg-zinc-50 px-3 py-2 rounded-lg border border-zinc-200 hover:bg-zinc-100 hover:text-zinc-900 transition-colors shadow-sm"
                >
                  <FontAwesomeIcon icon={acc.icon} className="mr-1 opacity-50" /> {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-8 text-center text-zinc-400 text-[11px] font-bold uppercase tracking-widest">
          © 2026 RILCO Builder System
        </p>
      </div>
    </div>
  );
}