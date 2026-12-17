import { useState, useRef, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  LayoutDashboard,
  Eye,
  Palette,
  Settings,
  Upload,
  Monitor,
  Tablet,
  Smartphone,
  Link as LinkIcon,
  Download,
  CheckCircle2,
  X,
  ExternalLink,
  AlertTriangle,
  LogOut,
  FileUp,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { usePortfolio } from '../context/usePortfolio';
import { TEMPLATE_OPTIONS } from '../data/sampleResume';
import { buildStandalonePortfolioHtml, triggerHtmlDownload } from '../utils/exportHtml';
import {
  checkSlugAvailable,
  downloadPortfolioZip,
  getPublicPortfolioPageUrl,
  uploadResumePdf,
} from '../lib/api';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'preview', label: 'Portfolio Preview', icon: Eye },
  { id: 'templates', label: 'Templates', icon: Palette },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const VIEWPORTS = [
  { id: 'desktop', label: 'Desktop', icon: Monitor, caption: 'Desktop Preview · 100% width', frameClass: 'w-full' },
  { id: 'tablet', label: 'Tablet', icon: Tablet, caption: 'Tablet Preview · 768px', frameClass: 'max-w-3xl w-full' },
  { id: 'mobile', label: 'Mobile', icon: Smartphone, caption: 'Mobile Preview · 390px', frameClass: 'max-w-sm w-full' },
];

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

function AvatarOrInitials({ portfolio, sizeClass = 'w-9 h-9 text-label-sm' }) {
  if (portfolio.avatarUrl) {
    return (
      <img
        src={portfolio.avatarUrl}
        alt={portfolio.name}
        className={`${sizeClass} rounded-full object-cover border border-light-outline-variant/60 shrink-0`}
      />
    );
  }
  const initials = (portfolio.name || 'P')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  return (
    <span
      className={`${sizeClass} rounded-full bg-light-surface-container-low border border-light-outline-variant/60 text-light-primary font-headline font-semibold flex items-center justify-center shrink-0`}
    >
      {initials}
    </span>
  );
}

export default function PortfolioDashboard() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const {
    user,
    isGuestSession,
    authLoading,
    portfolioId,
    portfoliosList,
    resumeFile,
    portfolio,
    isSampleMode,
    selectedTemplate,
    visibleSections,
    logout,
    selectResumeFile,
    setResumeId,
    loadPortfolioFromBackend,
    applyBackendPortfolioRow,
    setSelectedTemplate,
    updateSlug,
    toggleSection,
    publishPortfolio,
    unpublishPortfolio,
  } = usePortfolio();

  const [activePanel, setActivePanel] = useState('preview');
  const [viewport, setViewport] = useState('desktop');
  const [toastMessage, setToastMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [dashUploadError, setDashUploadError] = useState('');
  const [dashUploading, setDashUploading] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface text-light-on-surface">
        <div className="flex items-center gap-3 text-light-on-surface-variant">
          <Loader2 className="w-5 h-5 animate-spin text-light-primary" strokeWidth={1.75} />
          <span className="font-label text-label-lg">Loading your dashboard...</span>
        </div>
      </div>
    );
  }

  if (!user && !isGuestSession && !isSampleMode && !portfolio) {
    return <Navigate to="/auth?mode=login" replace />;
  }

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  async function handleDashboardFileSelect(files) {
    if (!files || !files.length || dashUploading) return;
    const file = files[0];
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setDashUploadError('Only PDF files are supported. Please choose a .pdf resume.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setDashUploadError('File exceeds the 10 MB limit. Please upload a smaller PDF.');
      return;
    }

    setDashUploadError('');
    selectResumeFile(file);
    setDashUploading(true);
    try {
      const res = await uploadResumePdf(file);
      setResumeId(res.resumeId);
      if (res.status === 'ready' && res.portfolioId) {
        await loadPortfolioFromBackend(res.portfolioId);
        return;
      }
      navigate('/processing');
    } catch (err) {
      setDashUploadError(err?.message || 'Upload failed. Please try again.');
    } finally {
      setDashUploading(false);
    }
  }

  if (!portfolio) {
    return (
      <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
        <header className="border-b border-light-outline-variant/50 bg-light-surface-container-lowest">
          <div className="max-w-5xl mx-auto px-page-margin h-16 flex items-center justify-between gap-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-DEFAULT bg-gradient-to-br from-light-primary to-accent-blue flex items-center justify-center text-light-on-primary">
                <Sparkles className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="font-headline text-title-lg text-light-on-surface">Portfolify</span>
            </Link>

            <div className="flex items-center gap-3">
              {user && (
                <span className="hidden sm:inline font-body text-body-sm text-light-on-surface-variant">
                  {user.name || user.email}
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.75} />
                <span className="font-label text-label-md">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-page-margin py-12">
          <div className="max-w-lg w-full bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-xl p-8 shadow-sm text-center flex flex-col items-center gap-5">
            <span className="w-12 h-12 rounded-xl bg-light-surface-container-low text-light-primary flex items-center justify-center">
              <FileUp className="w-6 h-6" strokeWidth={1.75} />
            </span>
            <div className="flex flex-col gap-1.5">
              <h1 className="font-headline text-headline-md text-light-on-surface">
                Welcome{user?.name ? `, ${user.name}` : ''}! Upload your PDF resume
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Drop your resume PDF below to extract your experience, projects, and skills into your portfolio dashboard.
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="sr-only"
              onChange={(e) => handleDashboardFileSelect(e.target.files)}
            />

            {dashUploadError && (
              <div
                role="alert"
                className="w-full flex items-center gap-2 px-3 py-2 rounded-DEFAULT bg-light-error-container text-light-on-error-container text-left"
              >
                <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span className="font-body text-body-sm">{dashUploadError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={dashUploading}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleDashboardFileSelect(e.dataTransfer.files);
              }}
              className="w-full border-2 border-dashed border-light-outline-variant hover:border-light-primary bg-light-surface-container-low/50 hover:bg-light-surface-container-low rounded-lg p-8 flex flex-col items-center gap-2 transition-colors duration-state-change cursor-pointer disabled:opacity-60"
            >
              {dashUploading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin text-light-primary" strokeWidth={1.75} />
                  <span className="font-label text-label-lg text-light-on-surface">
                    Uploading PDF...
                  </span>
                </>
              ) : (
                <>
                  <Upload className="w-6 h-6 text-light-primary" strokeWidth={1.75} />
                  <span className="font-title text-title-md text-light-on-surface">
                    Click to select or drop your PDF here
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    PDF format · Up to 6 pages
                  </span>
                </>
              )}
            </button>
          </div>
        </main>
      </div>
    );
  }

  const displayFile = resumeFile || { name: 'Uploaded Resume.pdf', sizeLabel: '' };
  const activeTplObj =
    TEMPLATE_OPTIONS.find((t) => t.id === selectedTemplate) || TEMPLATE_OPTIONS[0];
  const activeVpObj = VIEWPORTS.find((v) => v.id === viewport) || VIEWPORTS[0];
  const publicSlug = portfolio.slug || 'my-portfolio';
  const publicUrl =
    portfolio.isPublished && portfolioId
      ? getPublicPortfolioPageUrl(publicSlug)
      : `https://portfolify.dev/${publicSlug}`;

  function showToast(msg) {
    setToastMessage(msg);
  }

  function handleTemplateSelectChange(e) {
    const val = e.target.value;
    setSelectedTemplate(val);
    const tpl = TEMPLATE_OPTIONS.find((t) => t.id === val);
    showToast(`Switched portfolio template to ${tpl?.name || 'Linear Minimal'}.`);
  }

  function handleTemplateCardPick(tpl) {
    setSelectedTemplate(tpl.id);
    setActivePanel('preview');
    showToast(`Applied ${tpl.name} template.`);
  }

  function handleCopyLink() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(publicUrl).catch(() => {});
    }
    setCopied(true);
    showToast(`Portfolio link copied: ${publicUrl}`);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  }

  async function handleDownloadHtml() {
    if (portfolioId) {
      try {
        await downloadPortfolioZip(portfolioId, `portfolio-${publicSlug}.zip`);
        showToast(`Downloaded portfolio-${publicSlug}.zip (${activeTplObj.name}).`);
        return;
      } catch (err) {
        showToast(err?.message || 'ZIP export failed; exporting standalone HTML.');
      }
    }
    const html = buildStandalonePortfolioHtml({
      portfolio,
      template: selectedTemplate,
      visibleSections,
    });
    triggerHtmlDownload(`${publicSlug}-portfolio.html`, html);
    showToast(`Downloaded ${publicSlug}-portfolio.html (${activeTplObj.name}).`);
  }

  async function handlePublishToggle() {
    if (isPublishing) return;
    setIsPublishing(true);
    try {
      if (portfolio.isPublished) {
        await unpublishPortfolio();
        showToast('Portfolio unpublished.');
      } else {
        if (portfolioId) {
          const check = await checkSlugAvailable(publicSlug, portfolioId);
          if (!check.available) {
            showToast(check.reason || 'Slug is not available.');
            return;
          }
        }
        await publishPortfolio(publicSlug);
        showToast(`Published at /p/${publicSlug}`);
      }
    } catch (err) {
      showToast(err?.message || 'Publish action failed.');
    } finally {
      setIsPublishing(false);
    }
  }

  const isEditorial = selectedTemplate === 'editorial';
  const isBento = selectedTemplate === 'bento';
  const parserUsedFallback = portfolio.meta?.parser === 'fallback';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface">
      {/* Persistent Sidebar */}
      <aside className="w-full lg:w-64 lg:h-screen lg:sticky lg:top-0 lg:overflow-y-auto shrink-0 bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant/60 flex flex-col justify-between p-4 lg:p-5">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-DEFAULT bg-gradient-to-br from-light-primary to-accent-blue flex items-center justify-center text-light-on-primary">
                <Sparkles className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="font-headline text-title-lg text-light-on-surface">
                Portfolify
              </span>
            </Link>
            <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
              {portfolio.isPublished ? 'Published' : 'Draft'}
            </span>
          </div>

          <nav
            aria-label="Dashboard sections"
            className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePanel === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setActivePanel(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-DEFAULT transition-colors duration-state-change text-left ${
                    isActive
                      ? 'bg-light-surface-container-low text-light-primary'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-label text-label-lg">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Saved Portfolios Switcher (when user has multiple portfolios) */}
          {portfoliosList.length > 1 && (
            <div className="hidden lg:flex flex-col gap-1.5 pt-2 border-t border-light-outline-variant/50">
              <label
                htmlFor="portfolio-switcher"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                Saved Portfolios ({portfoliosList.length})
              </label>
              <select
                id="portfolio-switcher"
                value={portfolioId}
                onChange={(e) => {
                  const chosen = portfoliosList.find((p) => p.id === e.target.value);
                  if (chosen) applyBackendPortfolioRow(chosen);
                }}
                className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm py-1.5 px-2.5"
              >
                {portfoliosList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.data?.name || 'Untitled'}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Bottom Account, Upload Link & Logout */}
        <div className="hidden lg:flex flex-col gap-3 pt-6 border-t border-light-outline-variant/50">
          <div className="flex items-center gap-3">
            <AvatarOrInitials portfolio={portfolio} sizeClass="w-9 h-9 text-label-md" />
            <div className="min-w-0">
              <p className="font-label text-label-md text-light-on-surface truncate">
                {user?.name || (isGuestSession ? 'Guest Session' : portfolio.name)}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                {user?.email || displayFile.name}
              </p>
            </div>
          </div>
          {!user && isGuestSession && (
            <Link
              to="/auth?mode=signup"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-DEFAULT bg-light-surface-container-low text-light-primary hover:bg-light-surface-container transition-colors duration-state-change font-label text-label-md"
            >
              Sign up to save work
            </Link>
          )}
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-DEFAULT border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-label text-label-md">Upload New PDF</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-DEFAULT border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error transition-colors duration-state-change"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-label text-label-md">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Dashboard Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Action & Preview Control Bar */}
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant/60 px-4 md:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div>
              <h1 className="font-headline text-title-lg text-light-on-surface">
                {portfolio.name}
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {portfolio.role ? `${portfolio.role} · ` : ''}Generated Portfolio
              </p>
            </div>
          </div>

          {/* Viewport Switcher + Template Quick Select + Export Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Desktop / Tablet / Mobile Controls */}
            <div
              role="tablist"
              aria-label="Viewport preview"
              className="inline-flex items-center p-1 rounded-DEFAULT bg-light-surface-container border border-light-outline-variant/50 gap-1"
            >
              {VIEWPORTS.map((vp) => {
                const VpIcon = vp.icon;
                const isSelected = viewport === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setViewport(vp.id);
                      if (activePanel !== 'preview') setActivePanel('preview');
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm transition-all duration-state-change ${
                      isSelected
                        ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <VpIcon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span className="font-label text-label-sm hidden sm:inline">
                      {vp.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Template Switcher */}
            <div className="inline-flex items-center gap-1.5">
              <label htmlFor="template-select" className="sr-only">
                Template
              </label>
              <select
                id="template-select"
                value={selectedTemplate}
                onChange={handleTemplateSelectChange}
                className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md py-1.5 pl-3 pr-8 focus:border-light-primary focus:ring-light-primary"
              >
                {TEMPLATE_OPTIONS.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    Template: {tpl.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Copy Portfolio Link */}
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-DEFAULT bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change"
            >
              <LinkIcon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-label text-label-md">
                {copied ? 'Link Copied!' : 'Copy Portfolio Link'}
              </span>
            </button>

            {/* Download HTML / ZIP */}
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-DEFAULT bg-gradient-to-r from-light-primary to-accent-blue text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-label text-label-md">Download HTML</span>
            </button>

            {/* Mobile Logout button */}
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:text-light-error"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="font-label text-label-md">Logout</span>
            </button>
          </div>
        </header>

        {/* Fallback parser notice */}
        {parserUsedFallback && (
          <div className="mx-4 md:mx-6 mt-4 px-4 py-2.5 rounded-DEFAULT bg-warning-container text-on-warning-container flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span className="font-label text-label-md">
              Parsed with heuristic fallback parser. Please review extracted details.
            </span>
          </div>
        )}

        {/* Toast Feedback Banner */}
        {toastMessage && (
          <div
            role="status"
            className="mx-4 md:mx-6 mt-4 px-4 py-2.5 rounded-DEFAULT bg-success-container text-on-success-container flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-label text-label-md">{toastMessage}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToastMessage('')}
              className="text-on-success-container hover:opacity-75"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* Panel: Portfolio Preview */}
        {activePanel === 'preview' && (
          <main className="flex-1 p-4 md:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                {activeVpObj.caption}
              </span>
              <Link
                to="/portfolio"
                className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
              >
                <span>Open Full-Page Website</span>
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>

            {/* Responsive Preview Canvas */}
            <div className="flex-1 flex justify-center bg-light-surface-container-low border border-light-outline-variant/60 rounded-xl p-4 md:p-6 overflow-x-auto">
              <div
                className={`${activeVpObj.frameClass} bg-light-surface-container-lowest border border-light-outline-variant/80 rounded-lg shadow-md overflow-hidden transition-all duration-surface-enter`}
              >
                {/* Browser Chrome */}
                <div className="px-4 py-2.5 bg-light-surface-container-low border-b border-light-outline-variant/60 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant" />
                    <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant" />
                    <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant" />
                  </div>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                    {publicUrl}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/60 font-label text-label-sm text-light-primary shrink-0">
                    {activeTplObj.name}
                  </span>
                </div>

                {/* Live Generated Portfolio Snapshot */}
                <div
                  className={`p-6 md:p-10 flex flex-col gap-10 ${
                    isBento ? 'bg-light-surface-container-low/50' : 'bg-light-surface-container-lowest'
                  }`}
                >
                  {/* Portfolio Hero */}
                  <div
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-6 ${
                      isBento
                        ? 'p-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60'
                        : 'pb-8 border-b border-light-outline-variant/50'
                    }`}
                  >
                    <div className="flex flex-col gap-3">
                      {isEditorial && (
                        <span className="font-mono text-mono-sm text-light-primary uppercase tracking-wider">
                          00 / DEVELOPER PROFILE
                        </span>
                      )}
                      <div className="flex items-center gap-3">
                        <AvatarOrInitials portfolio={portfolio} sizeClass="w-14 h-14 text-title-lg" />
                        <div>
                          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                            {portfolio.name}
                          </h2>
                          {portfolio.role && (
                            <p
                              className={`text-light-primary ${
                                isEditorial ? 'font-mono text-mono-md' : 'font-title text-title-md'
                              }`}
                            >
                              {portfolio.role}
                            </p>
                          )}
                        </div>
                      </div>
                      {portfolio.tagline && (
                        <p className="font-body text-body-lg text-light-on-surface-variant max-w-xl">
                          {portfolio.tagline}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {portfolio.projects.length > 0 && (
                          <Link
                            to="/portfolio#projects"
                            className="px-4 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change"
                          >
                            View Projects
                          </Link>
                        )}
                        <Link
                          to="/portfolio#contact"
                          className="px-4 py-2 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change"
                        >
                          Contact Me
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Skills & Recent Experience Snapshot */}
                  {((visibleSections.skills && portfolio.coreSkills.length > 0) ||
                    (visibleSections.experience && portfolio.experience.length > 0)) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {visibleSections.skills && portfolio.coreSkills.length > 0 && (
                        <div
                          className={`flex flex-col gap-3 ${
                            isBento
                              ? 'p-5 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60'
                              : ''
                          }`}
                        >
                          <h3 className="font-title text-title-lg text-light-on-surface">
                            {isEditorial ? '01 / Technical Skills' : 'Technical Skills'}
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {portfolio.coreSkills.map((skill) => (
                              <span
                                key={skill}
                                className={`px-3 py-1 rounded-full font-mono text-mono-sm text-light-on-surface border ${
                                  isEditorial
                                    ? 'bg-light-surface-container-lowest border-light-outline-variant'
                                    : 'bg-light-surface-container-low border-light-outline-variant/60'
                                }`}
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {visibleSections.experience && portfolio.experience.length > 0 && (
                        <div
                          className={`flex flex-col gap-3 ${
                            isBento
                              ? 'p-5 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60'
                              : ''
                          }`}
                        >
                          <h3 className="font-title text-title-lg text-light-on-surface">
                            {isEditorial ? '02 / Recent Experience' : 'Recent Experience'}
                          </h3>
                          <div className="p-4 rounded-lg bg-light-surface border border-light-outline-variant/60">
                            <p className="font-title text-title-md text-light-on-surface">
                              {portfolio.experience[0].title}
                              {portfolio.experience[0].company
                                ? ` · ${portfolio.experience[0].company}`
                                : ''}
                            </p>
                            <p className="font-mono text-mono-sm text-light-on-surface-variant">
                              {[portfolio.experience[0].period, portfolio.experience[0].location]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Featured Projects Snapshot */}
                  {portfolio.projects.length > 0 && (
                    <div className="flex flex-col gap-4">
                      <h3 className="font-title text-title-lg text-light-on-surface">
                        {isEditorial ? '03 / Featured Projects' : 'Featured Projects'}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {portfolio.projects.map((proj) => (
                          <div
                            key={proj.id}
                            className={`rounded-lg border border-light-outline-variant/60 overflow-hidden ${
                              isBento ? 'bg-light-surface-container-lowest' : 'bg-light-surface'
                            }`}
                          >
                            {proj.image && (
                              <img
                                src={proj.image}
                                alt={proj.title}
                                className="w-full aspect-video object-cover border-b border-light-outline-variant/40"
                              />
                            )}
                            <div className="p-4 flex flex-col gap-2">
                              <h4 className="font-title text-title-md text-light-on-surface">
                                {proj.title}
                              </h4>
                              {proj.shortDescription && (
                                <p className="font-body text-body-sm text-light-on-surface-variant text-balance">
                                  {proj.shortDescription}
                                </p>
                              )}
                              {!proj.image && proj.stack?.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {proj.stack.map((tech) => (
                                    <span
                                      key={tech}
                                      className="px-2 py-0.5 rounded-full bg-light-surface-container-low font-mono text-mono-sm text-light-on-surface"
                                    >
                                      {tech}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </main>
        )}

        {/* Panel: Overview */}
        {activePanel === 'overview' && (
          <main className="flex-1 p-4 md:p-6 flex flex-col gap-6">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Extracted Resume Overview
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Structured entities parsed from {displayFile.name}.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Technical Skills
                </span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface tabular-nums">
                  {portfolio.coreSkills.length} Core
                </span>
              </div>
              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Work Experience
                </span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface tabular-nums">
                  {portfolio.experience.length} Roles
                </span>
              </div>
              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Featured Projects
                </span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface tabular-nums">
                  {portfolio.projects.length} Live
                </span>
              </div>
              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Certifications &amp; Awards
                </span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface tabular-nums">
                  {portfolio.achievements.length} Items
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-6 flex flex-col gap-4">
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Detected Experience
                </h3>
                {portfolio.experience.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    No experience entries detected in this resume.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {portfolio.experience.map((exp, idx) => (
                      <div
                        key={`${exp.title}-${exp.company}-${idx}`}
                        className="p-3.5 rounded-DEFAULT bg-light-surface border border-light-outline-variant/50 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-title text-title-md text-light-on-surface">
                            {exp.title}
                          </p>
                          <p className="font-body text-body-sm text-light-primary">{exp.company}</p>
                        </div>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant shrink-0">
                          {exp.period}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-6 flex flex-col gap-4">
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Education &amp; Stack
                </h3>
                {(portfolio.educations?.length > 0 || portfolio.education) ? (
                  <div className="flex flex-col gap-2.5">
                    {(portfolio.educations?.length ? portfolio.educations : [portfolio.education]).map(
                      (edu, idx) => (
                        <div
                          key={`${edu.institution}-${idx}`}
                          className="p-3.5 rounded-DEFAULT bg-light-surface border border-light-outline-variant/50"
                        >
                          <p className="font-title text-title-md text-light-on-surface">
                            {edu.degree}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {edu.institution}
                            {edu.period ? ` · ${edu.period}` : ''}
                          </p>
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    No education section detected.
                  </p>
                )}
                {portfolio.skillGroups.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {portfolio.skillGroups.flatMap((g) => g.skills).map((skill, idx) => (
                      <span
                        key={`${skill}-${idx}`}
                        className="px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant/50 font-mono text-mono-sm text-light-on-surface"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </main>
        )}

        {/* Panel: Templates */}
        {activePanel === 'templates' && (
          <main className="flex-1 p-4 md:p-6 flex flex-col gap-6">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Choose a Portfolio Template
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Switch your visual layout without re-uploading your resume.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TEMPLATE_OPTIONS.map((tpl) => {
                const isSelected = selectedTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleTemplateCardPick(tpl)}
                    className={`text-left bg-light-surface-container-lowest rounded-lg p-6 flex flex-col gap-2 transition-colors duration-state-change ${
                      isSelected
                        ? 'border-2 border-light-primary'
                        : 'border border-light-outline-variant/70 hover:border-light-primary'
                    }`}
                  >
                    <span
                      className={`self-start px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                        isSelected
                          ? 'bg-light-surface-container-low text-light-primary'
                          : 'bg-light-surface-container text-light-on-surface-variant'
                      }`}
                    >
                      {isSelected ? 'Active' : tpl.dashTag}
                    </span>
                    <h3 className="font-title text-title-lg text-light-on-surface">
                      {tpl.name}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {tpl.dashDescription}
                    </p>
                  </button>
                );
              })}
            </div>
          </main>
        )}

        {/* Panel: Settings */}
        {activePanel === 'settings' && (
          <main className="flex-1 p-4 md:p-6 flex flex-col gap-6">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Portfolio Settings
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Configure your public URL slug and visible resume sections.
              </p>
            </div>
            <div className="max-w-xl bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-6 flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="slug-input"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Portfolio URL Slug
                </label>
                <div className="flex items-center rounded-DEFAULT border border-light-outline-variant overflow-hidden">
                  <span className="px-3 py-2 bg-light-surface-container-low border-r border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant">
                    portfolify.dev/
                  </span>
                  <input
                    id="slug-input"
                    type="text"
                    value={portfolio.slug}
                    onChange={(e) => updateSlug(e.target.value)}
                    className="flex-1 border-0 bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-sm text-light-on-surface focus:ring-0"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isPublishing}
                    onClick={handlePublishToggle}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-60"
                  >
                    {isPublishing
                      ? 'Saving...'
                      : portfolio.isPublished
                      ? 'Unpublish Portfolio'
                      : `Publish to /p/${publicSlug}`}
                  </button>
                  {portfolio.isPublished && portfolioId && (
                    <a
                      href={getPublicPortfolioPageUrl(publicSlug)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline"
                    >
                      <span>Open /p/{publicSlug}</span>
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </a>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <p className="font-label text-label-md text-light-on-surface">
                  Visible Sections (Auto-detected)
                </p>
                <label className="flex items-center justify-between py-1 cursor-pointer">
                  <span className="font-body text-body-md text-light-on-surface">
                    Technical Skills &amp; Stack
                  </span>
                  <input
                    type="checkbox"
                    checked={visibleSections.skills}
                    onChange={() => toggleSection('skills')}
                    className="rounded-sm text-light-primary focus:ring-light-primary"
                  />
                </label>
                <label className="flex items-center justify-between py-1 cursor-pointer">
                  <span className="font-body text-body-md text-light-on-surface">
                    Experience Timeline
                  </span>
                  <input
                    type="checkbox"
                    checked={visibleSections.experience}
                    onChange={() => toggleSection('experience')}
                    className="rounded-sm text-light-primary focus:ring-light-primary"
                  />
                </label>
                <label className="flex items-center justify-between py-1 cursor-pointer">
                  <span className="font-body text-body-md text-light-on-surface">
                    Achievements &amp; Certifications
                  </span>
                  <input
                    type="checkbox"
                    checked={visibleSections.achievements}
                    onChange={() => toggleSection('achievements')}
                    className="rounded-sm text-light-primary focus:ring-light-primary"
                  />
                </label>
              </div>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
