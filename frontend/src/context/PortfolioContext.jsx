import { useState, useCallback, useEffect } from 'react';
import {
  SAMPLE_RESUME_FILE,
  SAMPLE_PORTFOLIO,
  formatFileSize,
  mapBackendPortfolioToView,
  mapBackendThemeToFrontend,
  mapFrontendThemeToBackend,
} from '../data/sampleResume';
import {
  getAnyAuthToken,
  getMeApi,
  getPortfolioById,
  getStoredAuthToken,
  guestSessionApi,
  listMyPortfolios,
  loginApi,
  logoutApi,
  patchPortfolioById,
  publishPortfolioById,
  setGuestAuthToken,
  setStoredAuthToken,
  signupApi,
  unpublishPortfolioById,
} from '../lib/api';
import { PortfolioContext } from './usePortfolio';

const DEFAULT_VISIBLE_SECTIONS = {
  skills: true,
  experience: true,
  achievements: true,
};

export function PortfolioProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isGuestSession, setIsGuestSession] = useState(false);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredAuthToken()));

  const [rawFile, setRawFile] = useState(null);
  const [resumeId, setResumeId] = useState('');
  const [portfolioId, setPortfolioId] = useState('');
  const [portfoliosList, setPortfoliosList] = useState([]);
  const [resumeFile, setResumeFile] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [isSampleMode, setIsSampleMode] = useState(false);
  const [selectedTemplate, setSelectedTemplateState] = useState('linear');
  const [visibleSections, setVisibleSections] = useState(DEFAULT_VISIBLE_SECTIONS);

  const applyBackendPortfolioRow = useCallback((row) => {
    if (!row) return;
    setPortfolioId(row.id);
    setPortfolio(mapBackendPortfolioToView(row));
    setSelectedTemplateState(mapBackendThemeToFrontend(row.theme));
    setIsSampleMode(false);

    const hidden = new Set(row.hidden_sections || []);
    setVisibleSections({
      skills: !hidden.has('skills'),
      experience: !hidden.has('experience'),
      achievements: !hidden.has('achievements'),
    });
  }, []);

  const refreshUserPortfolios = useCallback(async () => {
    try {
      const list = await listMyPortfolios();
      setPortfoliosList(list);
      if (list.length > 0) {
        applyBackendPortfolioRow(list[0]);
      } else {
        setPortfolioId('');
        setPortfolio(null);
      }
      return list;
    } catch {
      return [];
    }
  }, [applyBackendPortfolioRow]);

  // Restore authenticated user & their portfolios on page load if a JWT exists
  useEffect(() => {
    const token = getStoredAuthToken();
    if (!token) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const me = await getMeApi();
        if (cancelled) return;
        setUser(me);
        const list = await listMyPortfolios();
        if (cancelled) return;
        setPortfoliosList(list);
        if (list.length > 0) {
          applyBackendPortfolioRow(list[0]);
        }
      } catch {
        if (!cancelled) {
          setStoredAuthToken('');
          setUser(null);
        }
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyBackendPortfolioRow]);

  const signup = useCallback(
    async ({ name, email, password }) => {
      const { user: nextUser, token } = await signupApi({ name, email, password });
      setGuestAuthToken('');
      setIsGuestSession(false);
      setStoredAuthToken(token);
      setUser(nextUser);
      const list = await listMyPortfolios().catch(() => []);
      setPortfoliosList(list);
      if (list.length > 0) {
        applyBackendPortfolioRow(list[0]);
      } else {
        setPortfolioId('');
        setPortfolio(null);
      }
      return nextUser;
    },
    [applyBackendPortfolioRow]
  );

  const login = useCallback(
    async ({ email, password }) => {
      const { user: nextUser, token } = await loginApi({ email, password });
      setGuestAuthToken('');
      setIsGuestSession(false);
      setStoredAuthToken(token);
      setUser(nextUser);
      const list = await listMyPortfolios().catch(() => []);
      setPortfoliosList(list);
      if (list.length > 0) {
        applyBackendPortfolioRow(list[0]);
      } else {
        setPortfolioId('');
        setPortfolio(null);
      }
      return nextUser;
    },
    [applyBackendPortfolioRow]
  );

  const ensureGuestSession = useCallback(async () => {
    if (getAnyAuthToken()) return;
    const { token } = await guestSessionApi();
    setGuestAuthToken(token);
    setIsGuestSession(true);
  }, []);

  const logout = useCallback(async () => {
    await logoutApi();
    setStoredAuthToken('');
    setGuestAuthToken('');
    setIsGuestSession(false);
    setUser(null);
    setRawFile(null);
    setResumeId('');
    setPortfolioId('');
    setPortfoliosList([]);
    setResumeFile(null);
    setPortfolio(null);
    setIsSampleMode(false);
    setSelectedTemplateState('linear');
    setVisibleSections(DEFAULT_VISIBLE_SECTIONS);
  }, []);

  const loadPortfolioFromBackend = useCallback(
    async (id) => {
      if (!id) return null;
      const row = await getPortfolioById(id);
      applyBackendPortfolioRow(row);
      const list = await listMyPortfolios().catch(() => []);
      if (list.length > 0) setPortfoliosList(list);
      return row;
    },
    [applyBackendPortfolioRow]
  );

  const selectResumeFile = useCallback((file) => {
    const sizeLabel = formatFileSize(file.size);
    setRawFile(file);
    setResumeId('');
    setPortfolioId('');
    setPortfolio(null);
    setIsSampleMode(false);
    setResumeFile({
      name: file.name,
      sizeBytes: file.size,
      sizeLabel,
    });
  }, []);

  const loadSampleFile = useCallback(() => {
    setRawFile(null);
    setResumeId('');
    setPortfolioId('');
    setIsSampleMode(true);
    setResumeFile(SAMPLE_RESUME_FILE);
    setPortfolio(SAMPLE_PORTFOLIO);
    setVisibleSections(DEFAULT_VISIBLE_SECTIONS);
  }, []);

  const clearResumeFile = useCallback(() => {
    setRawFile(null);
    setResumeId('');
    setPortfolioId('');
    setResumeFile(null);
    setPortfolio(null);
    setIsSampleMode(false);
  }, []);

  const setSelectedTemplate = useCallback(
    (templateId) => {
      setSelectedTemplateState(templateId);
      if (portfolioId) {
        patchPortfolioById(portfolioId, {
          theme: mapFrontendThemeToBackend(templateId),
        }).catch(() => {});
      }
    },
    [portfolioId]
  );

  const updateSlug = useCallback((rawSlug) => {
    const sanitized = rawSlug
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-');
    setPortfolio((prev) =>
      prev
        ? {
            ...prev,
            slug: sanitized,
          }
        : prev
    );
  }, []);

  const toggleSection = useCallback(
    (sectionKey) => {
      setVisibleSections((prev) => {
        const next = { ...prev, [sectionKey]: !prev[sectionKey] };
        if (portfolioId) {
          const hiddenSections = Object.entries(next)
            .filter(([, visible]) => !visible)
            .map(([k]) => k);
          patchPortfolioById(portfolioId, { hidden_sections: hiddenSections }).catch(() => {});
        }
        return next;
      });
    },
    [portfolioId]
  );

  const publishPortfolio = useCallback(
    async (slug) => {
      if (!portfolioId) {
        setPortfolio((prev) => (prev ? { ...prev, slug, isPublished: true } : prev));
        return { slug, is_published: true };
      }
      const updated = await publishPortfolioById(portfolioId, slug);
      setPortfolio((prev) =>
        prev
          ? {
              ...prev,
              slug: updated.slug,
              isPublished: true,
            }
          : prev
      );
      return updated;
    },
    [portfolioId]
  );

  const unpublishPortfolio = useCallback(async () => {
    if (!portfolioId) {
      setPortfolio((prev) => (prev ? { ...prev, isPublished: false } : prev));
      return { is_published: false };
    }
    const updated = await unpublishPortfolioById(portfolioId);
    setPortfolio((prev) => (prev ? { ...prev, isPublished: false } : prev));
    return updated;
  }, [portfolioId]);

  const value = {
    user,
    isGuestSession,
    authLoading,
    rawFile,
    resumeId,
    portfolioId,
    portfoliosList,
    resumeFile,
    portfolio,
    isSampleMode,
    selectedTemplate,
    visibleSections,
    signup,
    login,
    ensureGuestSession,
    logout,
    refreshUserPortfolios,
    applyBackendPortfolioRow,
    setResumeId,
    setPortfolioId,
    loadPortfolioFromBackend,
    selectResumeFile,
    loadSampleFile,
    clearResumeFile,
    setSelectedTemplate,
    updateSlug,
    toggleSection,
    publishPortfolio,
    unpublishPortfolio,
  };

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}
