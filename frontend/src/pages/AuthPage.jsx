import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, ArrowLeft, AlertCircle, Loader2, User, Mail, Lock } from 'lucide-react';
import { usePortfolio } from '../context/usePortfolio';
import { uploadResumePdf } from '../lib/api';

export default function AuthPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const nextAction = searchParams.get('next') || '';

  const { user, rawFile, signup, login, setResumeId, loadPortfolioFromBackend } = usePortfolio();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // If already logged in and not handling a pending upload, go straight to dashboard
  useEffect(() => {
    if (user && !submitting && nextAction !== 'upload') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, submitting, nextAction, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        await signup({ name, email, password });
      } else {
        await login({ email, password });
      }

      if (rawFile && nextAction === 'upload') {
        const res = await uploadResumePdf(rawFile);
        setResumeId(res.resumeId);
        if (res.status === 'ready' && res.portfolioId) {
          await loadPortfolioFromBackend(res.portfolioId);
          navigate('/dashboard', { replace: true });
          return;
        }
        navigate('/processing', { replace: true });
        return;
      }

      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <header className="border-b border-light-outline-variant/50 bg-light-surface-container-lowest">
        <div className="max-w-5xl mx-auto px-page-margin h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-label text-label-md">Back to Home</span>
          </Link>

          <Link to="/" className="inline-flex items-center gap-2">
            <span className="w-7 h-7 rounded-DEFAULT bg-gradient-to-br from-light-primary to-accent-blue flex items-center justify-center text-light-on-primary">
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="font-headline text-title-md text-light-on-surface">Portfolify</span>
          </Link>

          <div className="w-24" />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-page-margin py-12">
        <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-xl p-6 md:p-8 shadow-sm flex flex-col gap-6">
          <div className="flex flex-col gap-1.5 text-center">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-md text-light-on-surface">
              {mode === 'signup' ? 'Create your Portfolify account' : 'Welcome back'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {rawFile && nextAction === 'upload'
                ? `Sign ${mode === 'signup' ? 'up' : 'in'} to process ${rawFile.name} and save your portfolio.`
                : mode === 'signup'
                ? 'Sign up to upload your resume and manage your portfolio dashboard.'
                : 'Log in to view your dashboard, edit portfolios, and publish.'}
            </p>
          </div>

          {/* Mode Toggle Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-DEFAULT bg-light-surface-container border border-light-outline-variant/50 gap-1">
            <button
              type="button"
              onClick={() => {
                setSearchParams(nextAction ? { mode: 'login', next: nextAction } : { mode: 'login' });
                setError('');
              }}
              className={`py-2 rounded-sm font-label text-label-md transition-all duration-state-change ${
                mode === 'login'
                  ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchParams(nextAction ? { mode: 'signup', next: nextAction } : { mode: 'signup' });
                setError('');
              }}
              className={`py-2 rounded-sm font-label text-label-md transition-all duration-state-change ${
                mode === 'signup'
                  ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3 py-2.5 rounded-DEFAULT bg-light-error-container text-light-on-error-container"
            >
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-body text-body-sm">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === 'signup' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-name" className="font-label text-label-md text-light-on-surface">
                  Full Name
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                    strokeWidth={1.75}
                  />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Sharma"
                    className="w-full pl-9 pr-3 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-email" className="font-label text-label-md text-light-on-surface">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-password" className="font-label text-label-md text-light-on-surface">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === 'signup' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                  className="w-full pl-9 pr-3 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-DEFAULT bg-gradient-to-r from-light-primary to-accent-blue text-light-on-primary shadow-sm hover:opacity-95 transition-all duration-state-change disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                  <span className="font-label text-label-lg">
                    {mode === 'signup' ? 'Creating Account...' : 'Logging In...'}
                  </span>
                </>
              ) : (
                <span className="font-label text-label-lg">
                  {mode === 'signup' ? 'Create Account & Continue' : 'Log In to Dashboard'}
                </span>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
