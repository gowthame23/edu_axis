import { useEffect, useRef, useState } from 'react';
import { X, Mail, Lock, User, Building2 } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../context/AuthContext';
import { loginUser } from '../store/slices/authSlice';
import { selectAuth } from '../store/store';

// Public demo logins for the online demo (same as the README).
// Set VITE_SHOW_DEMO_LOGINS=false to hide them on a real school's site.
const SHOW_DEMO_LOGINS = import.meta.env.VITE_SHOW_DEMO_LOGINS !== 'false';
const DEMO_ACCOUNTS = [
  { role: 'student', label: 'Student', email: 'student@greenwood.edu' },
  { role: 'teacher', label: 'Teacher', email: 'teacher@greenwood.edu' },
  { role: 'admin', label: 'Admin', email: 'admin@greenwood.edu' },
];
const DEMO_PASSWORD = 'password123';
const DEMO_SCHOOL_CODE = 'SCH001';

export default function Login({ onClose, onSwitchToRegister }) {
  const { login } = useAuth();
  const dispatch = useDispatch();
  const { loading: authLoading, error: authError } = useSelector(selectAuth);
  const dialogRef = useRef(null);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'student',
    schoolCode: '',
  });
  const [error, setError] = useState('');
  const loading = authLoading;

  // Sync Redux error to local error
  useEffect(() => {
    if (authError) {
      setError(authError);
    }
  }, [authError]);

  // Auto-dismiss error after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Client-side validation
    if (!formData.email || !formData.password) {
      setError('Please enter both email and password');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    try {
      const result = await dispatch(loginUser(formData)).unwrap();

      if (result.success && result.user) {
        // Call the context login to handle navigation
        const loginSuccess = login(result.user);
        if (loginSuccess !== false) {
          onClose();
        }
      }
    } catch (err) {
      console.error('Login error:', err);
      setError(err || 'Login failed. Please try again.');
    }
  };

  // Close on Escape key
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative max-h-[calc(100vh-2rem)] overflow-y-auto"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-violet-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-8 h-8 text-violet-600" />
            </div>
            <h2 className="text-3xl font-bold text-slate-900">Welcome Back</h2>
            <p className="text-slate-600 mt-2">
              Sign in to your EduAxis account
            </p>
          </div>

          {SHOW_DEMO_LOGINS && (
            <div className="mb-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-700">
                Try a demo account
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Click one to fill in the form, then press Sign In. Password:{' '}
                <span className="font-mono">{DEMO_PASSWORD}</span>, school code{' '}
                <span className="font-mono">{DEMO_SCHOOL_CODE}</span>.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.role}
                    type="button"
                    onClick={() => {
                      setError('');
                      setFormData({
                        ...formData,
                        role: account.role,
                        email: account.email,
                        password: DEMO_PASSWORD,
                        schoolCode: DEMO_SCHOOL_CODE,
                      });
                    }}
                    className="rounded-lg border border-slate-300 bg-white py-2 text-sm font-medium text-slate-700 hover:border-violet-500 hover:text-violet-700 transition-colors"
                  >
                    {account.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2 animate-shake">
                <div className="shrink-0">
                  <svg
                    className="w-5 h-5 text-red-600"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="font-medium">{error}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setError('')}
                  className="shrink-0 text-red-400 hover:text-red-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Login As
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['student', 'teacher', 'admin'].map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setFormData({ ...formData, role })}
                    className={`py-2 px-4 rounded-lg font-medium transition-all ${
                      formData.role === role
                        ? 'bg-violet-600 text-white shadow-md'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {role === 'admin'
                      ? 'Administrator'
                      : role.charAt(0).toUpperCase() + role.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all"
                  placeholder="your.email@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                School Code (Optional)
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={formData.schoolCode}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      schoolCode: e.target.value.toUpperCase(),
                    })
                  }
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all uppercase"
                  placeholder="SCH001"
                  maxLength="10"
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Leave blank if using school email domain
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all"
                  placeholder="Enter your password"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  className="w-4 h-4 text-violet-600 border-slate-300 rounded focus:ring-violet-500"
                />
                <span className="ml-2 text-sm text-slate-600">Remember me</span>
              </label>
              <button
                type="button"
                className="text-sm text-violet-600 hover:text-violet-700 font-medium"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-violet-600 text-white py-3 rounded-lg hover:bg-violet-700 font-semibold transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-slate-600">
              Don't have an account?{' '}
              <button
                onClick={onSwitchToRegister}
                className="text-violet-600 hover:text-violet-700 font-semibold"
              >
                Register here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
