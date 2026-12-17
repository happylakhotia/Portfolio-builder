import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleDashed,
  FileText,
  LayoutTemplate,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { usePortfolio } from '../context/usePortfolio';
import { isSupabaseEnabled, supabase } from '../lib/supabase';
import { getResumeStatus, retryResume } from '../lib/api';

const STEP_NAMES = [
  'Uploading Resume',
  'Extracting Information',
  'Analyzing Skills & Experience',
  'Building Your Portfolio',
];

function mapBackendStatusToStep(status) {
  switch (status) {
    case 'queued':
    case 'extracting':
      return 0;
    case 'parsing':
      return 1;
    case 'verifying':
      return 2;
    case 'building':
      return 3;
    case 'ready':
      return 4;
    default:
      return 0;
  }
}

export default function ProcessingScreen() {
  const { resumeId, resumeFile, portfolio, isSampleMode, loadPortfolioFromBackend } =
    usePortfolio();
  const [activeStep, setActiveStep] = useState(0);
  const [runId, setRunId] = useState(0);
  const [failedError, setFailedError] = useState('');
  const [timings, setTimings] = useState(null);

  const isLiveBackend = Boolean(resumeId);
  const displayFile = resumeFile || { name: 'No resume selected', sizeLabel: '—' };

  // Sample mode simulation ONLY when user explicitly chose "Use Sample PDF"
  useEffect(() => {
    if (isLiveBackend || !isSampleMode) return undefined;

    const interval = setInterval(() => {
      setActiveStep((prev) => {
        if (prev >= 4) {
          clearInterval(interval);
          return 4;
        }
        return prev + 1;
      });
    }, 900);

    return () => clearInterval(interval);
  }, [isLiveBackend, isSampleMode, runId]);

  // Live backend mode: poll GET /api/v1/resumes/:id + Supabase Realtime when configured
  useEffect(() => {
    if (!isLiveBackend) return undefined;
    let active = true;
    let pollTimer = null;

    async function handleStatusPayload(payload) {
      if (!active || !payload) return;
      if (payload.status === 'failed') {
        setFailedError(payload.error_message || 'Processing failed. Please retry.');
        if (pollTimer) clearInterval(pollTimer);
        return;
      }

      setFailedError('');

      if (payload.timings) setTimings(payload.timings);

      if (payload.status === 'ready') {
        if (pollTimer) clearInterval(pollTimer);
        let pid = payload.portfolioId;
        if (!pid) {
          const full = await getResumeStatus(resumeId).catch(() => null);
          pid = full?.portfolioId;
        }
        if (pid) {
          await loadPortfolioFromBackend(pid).catch(() => {});
        }
        if (active) setActiveStep(4);
      } else {
        setActiveStep(mapBackendStatusToStep(payload.status));
      }
    }

    async function pollStatus() {
      try {
        const res = await getResumeStatus(resumeId);
        await handleStatusPayload(res);
      } catch {
        // Ignore transient poll error while worker runs
      }
    }

    void pollStatus();
    pollTimer = setInterval(pollStatus, 2000);

    let channel = null;
    if (isSupabaseEnabled && supabase) {
      channel = supabase
        .channel(`resume-status-${resumeId}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'resumes',
            filter: `id=eq.${resumeId}`,
          },
          (event) => {
            void handleStatusPayload(event.new);
          }
        )
        .subscribe();
    }

    return () => {
      active = false;
      if (pollTimer) clearInterval(pollTimer);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [isLiveBackend, resumeId, runId, loadPortfolioFromBackend]);

  const isComplete = !failedError && activeStep >= 4 && Boolean(portfolio);
  const pct = failedError ? 100 : Math.min(100, Math.round(((activeStep + 1) / 4) * 100));

  const stepDescriptions = [
    'PDF verified and queued for extraction',
    portfolio
      ? `Identified ${portfolio.name} · ${portfolio.experience.length} roles · ${portfolio.projects.length} projects`
      : `Reading text & hyperlinks from ${displayFile.name}`,
    'Verifying entities, contact links & technical skills',
    'Composing responsive sections and live preview',
  ];

  async function handleReplay() {
    setFailedError('');
    setActiveStep(0);
    if (isLiveBackend && failedError) {
      try {
        await retryResume(resumeId);
      } catch (err) {
        setFailedError(err?.message || 'Could not retry processing.');
      }
    }
    setRunId((id) => id + 1);
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Minimal Task Flow Header */}
      <header className="border-b border-light-outline-variant/50 bg-light-surface-container-lowest">
        <div className="max-w-5xl mx-auto px-page-margin h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-label text-label-md">Back to Upload</span>
          </Link>

          <div className="inline-flex items-center gap-2">
            <span className="w-7 h-7 rounded-DEFAULT bg-gradient-to-br from-light-primary to-accent-blue flex items-center justify-center text-light-on-primary">
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="font-headline text-title-md text-light-on-surface">Portfolify</span>
          </div>

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
          >
            <span>Skip to Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Centered Processing Workspace */}
      <main className="flex-1 flex items-center justify-center px-page-margin py-12">
        {!isLiveBackend && !isSampleMode ? (
          <div className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-xl p-8 shadow-sm flex flex-col items-center text-center gap-4">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              No resume uploaded yet
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Upload a PDF resume on the home page to extract your portfolio.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-DEFAULT bg-gradient-to-r from-light-primary to-accent-blue text-light-on-primary font-label text-label-lg"
            >
              <span>Upload Resume PDF</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Link>
          </div>
        ) : (
          <div className="w-full max-w-2xl bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-xl p-6 md:p-8 shadow-sm flex flex-col gap-6">
            {/* Animated Header & File Pill */}
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-light-surface-container-low border border-light-outline-variant/60 flex items-center justify-center text-light-primary">
                {failedError ? (
                  <AlertCircle className="w-7 h-7 text-light-error" strokeWidth={1.75} aria-hidden="true" />
                ) : isComplete ? (
                  <CheckCircle2 className="w-7 h-7 text-success" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Loader2 className="w-7 h-7 animate-spin text-light-primary" strokeWidth={1.75} aria-hidden="true" />
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                  {failedError
                    ? 'Processing failed'
                    : isComplete
                    ? 'Your portfolio is ready!'
                    : 'Generating your portfolio...'}
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {failedError
                    ? failedError
                    : isComplete
                    ? `${portfolio.name}${portfolio.role ? ` — ${portfolio.role}` : ''} has been generated.`
                    : 'Parsing structure, technical stack, and project highlights from your resume.'}
                </p>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant/50">
                <FileText className="w-3.5 h-3.5 text-light-primary" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-mono text-mono-sm text-light-on-surface">
                  {displayFile.name} · {displayFile.sizeLabel}
                </span>
              </div>
            </div>

            {/* Overall Progress Bar */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface">
                  {failedError
                    ? 'Pipeline halted — review error above'
                    : isComplete
                    ? `All 4 steps complete · Portfolio ready${
                        timings?.total ? ` (${(timings.total / 1000).toFixed(1)}s)` : ''
                      }`
                    : `Step ${activeStep + 1} of 4 · ${STEP_NAMES[activeStep]}`}
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  {pct}%
                </span>
              </div>
              <div
                className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
              >
                <div
                  className={`h-full rounded-full transition-all duration-surface-enter ease-surface-enter ${
                    failedError
                      ? 'bg-light-error'
                      : 'bg-gradient-to-r from-light-primary to-accent-blue'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {/* Four Processing Step Cards */}
            <div className="grid grid-cols-1 gap-3">
              {STEP_NAMES.map((stepTitle, idx) => {
                const isDone = !failedError && idx < activeStep;
                const isActive = !failedError && idx === activeStep;

                return (
                  <div
                    key={stepTitle}
                    className={`flex items-center justify-between gap-4 p-4 rounded-lg border transition-colors duration-state-change ${
                      isDone
                        ? 'border-light-outline-variant/50 bg-light-surface-container-low/40'
                        : isActive
                        ? 'border-light-primary bg-light-surface-container-low'
                        : 'border-light-outline-variant/50 bg-light-surface-container-lowest opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-9 h-9 rounded-DEFAULT flex items-center justify-center shrink-0 ${
                          isDone
                            ? 'bg-success-container text-on-success-container'
                            : isActive
                            ? 'bg-light-primary text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface-variant'
                        }`}
                      >
                        {isDone ? (
                          <Check className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        ) : isActive ? (
                          <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                        ) : idx === 3 ? (
                          <LayoutTemplate className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        ) : (
                          <CircleDashed className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        )}
                      </div>
                      <div>
                        <h2 className="font-title text-title-md text-light-on-surface">
                          {stepTitle}
                        </h2>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {stepDescriptions[idx]}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full font-label text-label-sm ${
                        isDone
                          ? 'bg-success-container text-on-success-container'
                          : isActive
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface-variant'
                      }`}
                    >
                      {isDone ? 'Done' : isActive ? 'Active' : 'Queued'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/50">
              <button
                type="button"
                onClick={handleReplay}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-DEFAULT bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-label text-label-md">
                  {failedError ? 'Retry Pipeline' : 'Replay Pipeline'}
                </span>
              </button>

              <Link
                to="/dashboard"
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-DEFAULT bg-gradient-to-r from-light-primary to-accent-blue text-light-on-primary shadow-sm transition-all duration-state-change ${
                  isComplete ? 'hover:opacity-95' : 'opacity-60 pointer-events-none'
                }`}
              >
                <span className="font-label text-label-lg">Open Portfolio Dashboard</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
