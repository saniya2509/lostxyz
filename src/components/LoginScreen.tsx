import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck, UserRound } from 'lucide-react';
import { ApiError, adminFetchItems, loginStudent } from '../lib/api';
import { normalizeBtId } from '../lib/utils';
import type { Item } from '../types';
import { Wordmark } from './Wordmark';

interface LoginScreenProps {
  initialAdminMode: boolean;
  hasPendingItem: boolean;
  onStudentLogin: (studentId: string) => void;
  onAdminLogin: (adminKey: string, items: Item[]) => void;
  onExitAdminMode: () => void;
}

export function LoginScreen({
  initialAdminMode,
  hasPendingItem,
  onStudentLogin,
  onAdminLogin,
  onExitAdminMode,
}: LoginScreenProps) {
  const [mode, setMode] = useState<'student' | 'admin-password'>(
    initialAdminMode ? 'admin-password' : 'student'
  );
  const [btInput, setBtInput] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveMode = initialAdminMode ? 'admin-password' : mode;

  async function handleStudentSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setError('');

    const normalized = normalizeBtId(btInput);
    if (!normalized) {
      setError('Enter a valid BT ID like 24BT0076 (24BT, 25BT, or 26BT followed by 3–4 digits, not all zeros).');
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginStudent(normalized);
      if (result.isAdmin) {
        setMode('admin-password');
        setAdminPassword('');
        setError('');
      } else {
        onStudentLogin(normalized);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminShortcut() {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await loginStudent('ADMIN');
      if (result.isAdmin) {
        setMode('admin-password');
        setAdminPassword('');
      } else {
        setError('Admin sign-in is not available right now.');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reach admin sign-in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setError('');

    const key = adminPassword;
    if (!key.trim()) {
      setError('Enter the admin password.');
      return;
    }

    setSubmitting(true);
    try {
      const items = await adminFetchItems(key);
      onAdminLogin(key, items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Wrong password or server error.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleBackToStudent() {
    setError('');
    setAdminPassword('');
    setMode('student');
    onExitAdminMode();
  }

  return (
    <main className="min-h-[100svh] flex flex-col lg:flex-row bg-[#F4F6F9]">
      {/* Brand showcase panel */}
      <section className="hero-blue relative overflow-hidden px-6 pt-10 pb-12 lg:w-[48%] lg:min-h-[100svh] lg:px-14 lg:py-16 flex flex-col justify-between text-white rounded-b-[32px] lg:rounded-b-none lg:rounded-r-[40px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#E07A5F]/20"
        />

        <div className="relative z-10">
          <Wordmark tone="light" size="lg" />
        </div>

        <div className="relative z-10 mt-8 lg:mt-0 max-w-md">
          <h1 className="text-2xl sm:text-3xl lg:text-[40px] font-bold leading-[1.14] tracking-[-0.025em] [text-wrap:balance]">
            Campus Lost &amp; Found, made simple.
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/85 leading-relaxed">
            Report misplaced items, browse recent finds across campus, and reconnect belongings with their owners.
          </p>
        </div>

        <p className="relative z-10 hidden lg:block text-xs text-white/75">
          Sign in with your BT ID to browse or post. No campus code needed to sign in.
        </p>
      </section>

      {/* Form panel */}
      <section className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8 lg:px-16">
        <div className="soft-card w-full max-w-md p-6 sm:p-8 animate-modal-rise">
          {effectiveMode === 'student' ? (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EBF1F6] text-[#4A6B8A]">
                  <UserRound className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-[#1B2733] leading-tight">Student sign in</h2>
                  <p className="text-xs text-[#506273] mt-0.5">
                    {hasPendingItem
                      ? 'Sign in to view the shared item'
                      : 'Enter your campus BT ID to continue'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleStudentSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="bt-id-input" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                    BT ID
                  </label>
                  <input
                    id="bt-id-input"
                    type="text"
                    inputMode="text"
                    autoComplete="username"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder="e.g. 24BT0076"
                    value={btInput}
                    onChange={(e) => {
                      setBtInput(e.target.value);
                      if (error) setError('');
                    }}
                    disabled={submitting}
                    className="w-full min-h-[48px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-4 text-base text-[#1B2733] placeholder:text-[#7A8C9E] focus:bg-white focus:border-[#4A6B8A] transition-colors disabled:opacity-60"
                  />
                  <p className="mt-1.5 text-xs text-[#506273]">
                    Format: 24BT, 25BT, or 26BT followed by 3 or 4 digits. Spaces and case are ignored.
                  </p>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-2xl bg-[#FDF0EC] px-4 py-3 text-sm font-medium text-[#9E3524]"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-2xl bg-[#4A6B8A] hover:bg-[#3B5873] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-65"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#E6ECF2] flex items-center justify-center">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleAdminShortcut}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#4A6B8A] hover:bg-[#EBF1F6] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Signing in as admin?</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FDF0EC] text-[#C45B41]">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-[#1B2733] leading-tight">Admin access</h2>
                  <p className="text-xs text-[#506273] mt-0.5">
                    Enter the admin password to open moderation
                  </p>
                </div>
              </div>

              <form onSubmit={handleAdminSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="admin-password-input" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                    Admin password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password-input"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      autoFocus
                      placeholder="Enter admin password"
                      value={adminPassword}
                      onChange={(e) => {
                        setAdminPassword(e.target.value);
                        if (error) setError('');
                      }}
                      disabled={submitting}
                      className="w-full min-h-[48px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] pl-4 pr-12 text-base text-[#1B2733] placeholder:text-[#7A8C9E] focus:bg-white focus:border-[#4A6B8A] transition-colors disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#506273] hover:text-[#1B2733] cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-[#506273]">
                    Your password stays in memory only and is cleared when you close or reload the tab.
                  </p>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-2xl bg-[#FDF0EC] px-4 py-3 text-sm font-medium text-[#9E3524]"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-2xl bg-[#C45B41] hover:bg-[#AA4D36] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-65"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <span>Open admin panel</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#E6ECF2] flex items-center justify-center">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleBackToStudent}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#506273] hover:bg-[#EEF2F6] hover:text-[#1B2733] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to student sign in</span>
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
