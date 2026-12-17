import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Menu,
  X,
  FileUp,
  FolderOpen,
  Wand2,
  AlertCircle,
  FileText,
  ShieldCheck,
  Zap,
  Code2,
  ArrowUpRight,
  UploadCloud,
  Cpu,
  Globe,
  Layers,
  MonitorSmartphone,
  ChevronRight,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import { usePortfolio } from '../context/usePortfolio';
import { TEMPLATE_OPTIONS } from '../data/sampleResume';
import { uploadResumePdf } from '../lib/api';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export default function LandingPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const {
    user,
    rawFile,
    resumeFile,
    portfolio,
    selectResumeFile,
    loadSampleFile,
    clearResumeFile,
    setSelectedTemplate,
    setResumeId,
    loadPortfolioFromBackend,
    logout,
  } = usePortfolio();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  function handleFiles(files) {
    if (!files || !files.length) return;
    const file = files[0];
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Only PDF files are supported. Please choose a .pdf resume.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError('File exceeds the 10 MB limit. Please upload a smaller PDF.');
      return;
    }
    setUploadError('');
    selectResumeFile(file);
  }

  function handleClearFile() {
    clearResumeFile();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleUseSample(e) {
    e.stopPropagation();
    setUploadError('');
    loadSampleFile();
  }

  function handleBrowseClick(e) {
    e.stopPropagation();
    fileInputRef.current?.click();
  }

  function handleDropzoneKeyDown(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  }

  function handleTemplatePick(templateId) {
    if (!portfolio) {
      loadSampleFile();
    }
    setSelectedTemplate(templateId);
    navigate('/dashboard');
  }

  async function handleGenerateClick() {
    if (!resumeFile || isUploading) return;
    setUploadError('');

    if (rawFile) {
      if (!user) {
        navigate('/auth?mode=signup&next=upload');
        return;
      }
      setIsUploading(true);
      try {
        const res = await uploadResumePdf(rawFile);
        setResumeId(res.resumeId);
        if (res.status === 'ready' && res.portfolioId) {
          await loadPortfolioFromBackend(res.portfolioId);
          navigate('/dashboard');
          return;
        }
        navigate('/processing');
      } catch (err) {
        setUploadError(err?.message || 'Failed to upload resume. Please try again.');
      } finally {
        setIsUploading(false);
      }
      return;
    }

    navigate('/processing');
  }

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Minimal Navbar */}
      <header className="sticky top-0 z-40 bg-light-surface/95 backdrop-blur-sm border-b border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-page-margin h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
          >
            <span className="w-8 h-8 rounded-DEFAULT bg-gradient-to-br from-light-primary to-accent-blue flex items-center justify-center text-light-on-primary shadow-sm">
              <Sparkles className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="font-headline text-title-lg text-light-on-surface tracking-tight">
              Portfolify
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
            <a
              href="#how-it-works"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              Features
            </a>
            <a
              href="#templates"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              Templates
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
                >
                  <LayoutDashboard className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-label text-label-md">Dashboard</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-label text-label-md hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/auth?mode=login"
                  className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change font-label text-label-md"
                >
                  Log in
                </Link>
                <Link
                  to="/auth?mode=signup"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
                >
                  <span className="font-label text-label-md">Sign up</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </>
            )}
            <button
              type="button"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-light-outline-variant/50 bg-light-surface-container-lowest px-page-margin py-4 flex flex-col gap-3">
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="font-label text-label-lg text-light-on-surface py-1.5"
            >
              How It Works
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="font-label text-label-lg text-light-on-surface py-1.5"
            >
              Features
            </a>
            <a
              href="#templates"
              onClick={() => setMobileMenuOpen(false)}
              className="font-label text-label-lg text-light-on-surface py-1.5"
            >
              Templates
            </a>
            {!user && (
              <Link
                to="/auth?mode=login"
                onClick={() => setMobileMenuOpen(false)}
                className="font-label text-label-lg text-light-primary py-1.5"
              >
                Log in
              </Link>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-page-margin pt-10 pb-16 md:pt-16 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Copy + Functional Resume Upload Card */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="flex flex-col gap-4">
                <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant/60">
                  <span className="w-2 h-2 rounded-full bg-accent-blue" />
                  <span className="font-label text-label-sm text-light-primary">
                    AI Resume-to-Portfolio Engine
                  </span>
                </div>

                <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
                  Your Resume Deserves More Than a PDF.
                </h1>

                <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
                  Turn your resume into a stunning personal portfolio website in seconds.
                </p>
              </div>

              {/* Premium Resume Upload Card */}
              <div
                id="upload-zone"
                className="bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-xl p-gutter-lg shadow-sm flex flex-col gap-4"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  className="sr-only"
                  onChange={(e) => handleFiles(e.target.files)}
                />

                {/* Drag & Drop Zone */}
                <div
                  tabIndex={0}
                  role="button"
                  aria-label="Drop your resume PDF here or browse files"
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={handleDropzoneKeyDown}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFiles(e.dataTransfer.files);
                  }}
                  className={`border-2 border-dashed rounded-lg transition-colors duration-state-change p-6 flex flex-col items-center text-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    isDragging
                      ? 'border-light-primary bg-light-surface-container'
                      : 'border-light-outline-variant bg-light-surface-container-low/50 hover:bg-light-surface-container-low hover:border-light-primary'
                  }`}
                >
                  <div className="w-12 h-12 rounded-md bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-sm flex items-center justify-center text-light-primary">
                    <FileUp className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <p className="font-title text-title-md text-light-on-surface">
                      Drop your resume here
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      PDF format · Max 10 MB
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleBrowseClick}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-DEFAULT bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-state-change"
                    >
                      <FolderOpen className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      <span className="font-label text-label-md">or browse files</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleUseSample}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-DEFAULT text-light-primary hover:bg-light-surface-container transition-colors duration-state-change"
                    >
                      <Wand2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span className="font-label text-label-md">Use Sample PDF</span>
                    </button>
                  </div>
                </div>

                {/* Error Message */}
                {uploadError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 px-3 py-2 rounded-DEFAULT bg-light-error-container text-light-on-error-container"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span className="font-body text-body-sm">{uploadError}</span>
                  </div>
                )}

                {/* Uploaded File Preview */}
                {resumeFile && (
                  <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-md bg-light-surface-container-low border border-light-outline-variant/60">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant/60 flex items-center justify-center text-light-primary shrink-0">
                        <FileText className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-label text-label-lg text-light-on-surface truncate">
                          {resumeFile.name}
                        </p>
                        <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {resumeFile.sizeLabel} · Ready to parse
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove uploaded resume"
                      onClick={handleClearFile}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-DEFAULT bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant/70 hover:text-light-error hover:border-light-error transition-colors duration-state-change shrink-0"
                    >
                      <X className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                )}

                {/* Generate CTA */}
                <button
                  type="button"
                  disabled={!resumeFile || isUploading}
                  onClick={handleGenerateClick}
                  className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-DEFAULT bg-gradient-to-r from-light-primary to-accent-blue text-light-on-primary shadow-sm transition-all duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 ${
                    resumeFile && !isUploading
                      ? 'hover:opacity-95 active:scale-[0.99]'
                      : 'opacity-60 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-label text-label-lg">
                    {isUploading ? 'Uploading Resume...' : 'Generate My Portfolio'}
                  </span>
                </button>

                {/* Trust Indicators */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-light-on-surface-variant">
                  <div className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-success" strokeWidth={1.75} aria-hidden="true" />
                    <span className="font-body text-body-sm">Private &amp; encrypted</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-light-primary" strokeWidth={1.75} aria-hidden="true" />
                    <span className="font-body text-body-sm">Ready in under 15s</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-accent-blue" strokeWidth={1.75} aria-hidden="true" />
                    <span className="font-body text-body-sm">Clean HTML export</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Visual Illustration */}
            <div className="lg:col-span-6">
              <div className="relative bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl p-4 shadow-md">
                <div className="flex items-center justify-between px-3 py-2 mb-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant/40">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant" />
                    <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant" />
                    <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant" />
                  </div>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    portfolify.dev/alex-sharma
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container">
                    <span className="w-1.5 h-1.5 rounded-full bg-success" />
                    <span className="font-label text-label-sm">Live</span>
                  </span>
                </div>

                <div className="overflow-hidden rounded-lg border border-light-outline-variant/40">
                  <img
                    src="/images/hero_resume_to_portfolio.jpg"
                    alt="Developer portfolio website emerging from a PDF resume document"
                    className="w-full aspect-[4/3] object-cover"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-2 py-1">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/images/alex_avatar.jpg"
                      alt="Alex Sharma"
                      className="w-8 h-8 rounded-full object-cover border border-light-outline-variant/60"
                    />
                    <div>
                      <p className="font-label text-label-md text-light-on-surface">Alex Sharma</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Full Stack Developer
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/portfolio"
                    onClick={() => {
                      if (!portfolio) loadSampleFile();
                    }}
                    className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
                  >
                    <span>View Live Demo</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-t border-light-outline-variant/50 bg-light-surface-container-lowest py-16 md:py-20"
        >
          <div className="max-w-7xl mx-auto px-page-margin">
            <div className="max-w-2xl mb-12">
              <h2 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface mb-3">
                From static PDF to live site in three steps
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant">
                No drag-and-drop website builders or weekend CSS tweaking required.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              <article className="bg-light-surface border border-light-outline-variant/60 rounded-lg p-gutter-lg flex flex-col gap-3 h-full">
                <div className="w-10 h-10 rounded-DEFAULT bg-light-surface-container-low text-light-primary flex items-center justify-center">
                  <UploadCloud className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  1. Upload your PDF
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Drop any standard single- or multi-column resume PDF up to 10 MB.
                </p>
              </article>

              <article className="bg-light-surface border border-light-outline-variant/60 rounded-lg p-gutter-lg flex flex-col gap-3 h-full">
                <div className="w-10 h-10 rounded-DEFAULT bg-light-surface-container-low text-light-primary flex items-center justify-center">
                  <Cpu className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  2. AI structures your story
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Portfolify extracts roles, measurable impact, skills, and project links into clean sections.
                </p>
              </article>

              <article className="bg-light-surface border border-light-outline-variant/60 rounded-lg p-gutter-lg flex flex-col gap-3 h-full">
                <div className="w-10 h-10 rounded-DEFAULT bg-light-surface-container-low text-light-primary flex items-center justify-center">
                  <Globe className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  3. Customize &amp; export
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Switch templates, preview across devices, share your link, or download clean HTML.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-16 md:py-20 max-w-7xl mx-auto px-page-margin">
          <div className="max-w-2xl mb-12">
            <h2 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface mb-3">
              Built for engineers and product builders
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Every generated portfolio ships with responsive typography, semantic HTML, and zero bloat.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <article className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col gap-3 h-full">
              <header className="flex items-center justify-between gap-3">
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Smart Section Detection
                </h3>
                <span className="w-9 h-9 rounded-DEFAULT bg-light-surface-container-low text-light-primary flex items-center justify-center">
                  <Layers className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Only renders sections where your resume has real data—keeping your portfolio crisp and focused without empty placeholders.
              </p>
            </article>

            <article className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col gap-3 h-full">
              <header className="flex items-center justify-between gap-3">
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Responsive Device Previews
                </h3>
                <span className="w-9 h-9 rounded-DEFAULT bg-light-surface-container-low text-light-primary flex items-center justify-center">
                  <MonitorSmartphone className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Inspect your portfolio on Desktop, Tablet, and Mobile viewports side-by-side before publishing or exporting.
              </p>
            </article>
          </div>
        </section>

        {/* Templates */}
        <section
          id="templates"
          className="border-t border-light-outline-variant/50 bg-light-surface-container-lowest py-16 md:py-20"
        >
          <div className="max-w-7xl mx-auto px-page-margin">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface mb-2">
                  Curated developer templates
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Switch layouts in one click inside the Portfolio Dashboard.
                </p>
              </div>
              <Link
                to="/dashboard"
                onClick={() => {
                  if (!portfolio) loadSampleFile();
                }}
                className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:underline"
              >
                <span>Explore in Dashboard</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {TEMPLATE_OPTIONS.map((tpl, idx) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleTemplatePick(tpl.id)}
                  className="group text-left bg-light-surface border border-light-outline-variant/70 hover:border-light-primary rounded-lg p-gutter-lg transition-colors duration-state-change flex flex-col justify-between gap-4 h-full"
                >
                  <div className="flex flex-col gap-2">
                    <span
                      className={`self-start px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                        idx === 0
                          ? 'bg-light-surface-container-low text-light-primary'
                          : 'bg-light-surface-container text-light-on-surface-variant'
                      }`}
                    >
                      {tpl.tag}
                    </span>
                    <h3 className="font-title text-title-lg text-light-on-surface">
                      {tpl.name}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {tpl.landingDescription}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-label text-label-md text-light-primary">
                    Preview template
                    <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant/50 bg-light-surface py-8">
        <div className="max-w-7xl mx-auto px-page-margin flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-sm bg-light-primary text-light-on-primary flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="font-label text-label-md text-light-on-surface">Portfolify</span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Resume-to-Portfolio Generator · Built for modern developers.
          </p>
        </div>
      </footer>
    </div>
  );
}
