import React, { useRef, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase, Zap, Star, BadgeCheck, GraduationCap,
  Award, Images, Palette, Eye
} from 'lucide-react';
import PanelSkeleton from '../../shared/PanelSkeleton';
import haptic from '../../../../lib/haptics';

const ProjectsPanel = lazy(() => import('../../panels/ProjectsPanel'));
const UpdatesPanel = lazy(() => import('../../panels/UpdatesPanel'));
const SkillsPanel = lazy(() => import('../../panels/SkillsPanel'));
const ExperiencePanel = lazy(() => import('../../panels/ExperiencePanel'));
const EducationPanel = lazy(() => import('../../panels/EducationPanel'));
const CertificationsPanel = lazy(() => import('../../panels/CertificationsPanel'));
const MomentsPanel = lazy(() => import('../../panels/MomentsPanel'));
const ThemeStudioPanel = lazy(() => import('../../panels/ThemeStudioPanel'));
const PortfolioPreviewPanel = lazy(() => import('../../panels/PortfolioPreviewPanel'));

const CONTENT_TABS = [
  { key: 'projects', label: 'Projects', Icon: Briefcase },
  { key: 'updates', label: 'Updates', Icon: Zap },
  { key: 'skills', label: 'Skills', Icon: Star },
  { key: 'experience', label: 'Experience', Icon: BadgeCheck },
  { key: 'education', label: 'Education', Icon: GraduationCap },
  { key: 'certifications', label: 'Certs', Icon: Award },
  { key: 'moments', label: 'Moments', Icon: Images },
  { key: 'theme_studio', label: 'Theme', Icon: Palette },
  { key: 'preview', label: 'Preview', Icon: Eye },
];

export default function ContentView({ activeSubTab = 'projects', onSelectSubTab }) {
  const touchStartXRef = useRef(0);
  const touchStartYRef = useRef(0);
  const tabRefs = useRef({});
  const currentIndex = Math.max(0, CONTENT_TABS.findIndex((t) => t.key === activeSubTab));

  useEffect(() => {
    const el = tabRefs.current[activeSubTab];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeSubTab]);

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if (!touchStartXRef.current || activeSubTab === 'preview') return;
    const diffX = e.changedTouches[0].clientX - touchStartXRef.current;
    const diffY = e.changedTouches[0].clientY - touchStartYRef.current;
    if (Math.abs(diffX) > 65 && Math.abs(diffX) > Math.abs(diffY) * 1.6) {
      if (diffX < 0 && currentIndex < CONTENT_TABS.length - 1) {
        haptic.light();
        onSelectSubTab?.(CONTENT_TABS[currentIndex + 1].key);
      } else if (diffX > 0 && currentIndex > 0) {
        haptic.light();
        onSelectSubTab?.(CONTENT_TABS[currentIndex - 1].key);
      }
    }
    touchStartXRef.current = 0;
    touchStartYRef.current = 0;
  };

  return (
    <div className="am-view">
      <div className="amx-subbar" role="tablist" aria-label="Content sections">
        {CONTENT_TABS.map(({ key, label, Icon }) => {
          const isActive = activeSubTab === key;
          return (
            <button
              key={key}
              ref={(node) => { tabRefs.current[key] = node; }}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                haptic.light();
                onSelectSubTab?.(key);
              }}
              className={`amx-subtab${isActive ? ' is-active' : ''}`}
            >
              {isActive && (
                <motion.span
                  layoutId="contentSubTabPill"
                  className="amx-subtab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  aria-hidden="true"
                />
              )}
              <span className="amx-subtab-inner">
                <Icon size={13} aria-hidden="true" />
                <span>{label}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`am-scroll${activeSubTab === 'preview' ? ' is-flush' : ''}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeSubTab}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            style={{ width: '100%', flex: activeSubTab === 'preview' ? 1 : 'none', minHeight: activeSubTab === 'preview' ? 520 : 0 }}
          >
            <Suspense fallback={<PanelSkeleton />}>
              {activeSubTab === 'projects' && <ProjectsPanel />}
              {activeSubTab === 'updates' && <UpdatesPanel />}
              {activeSubTab === 'skills' && <SkillsPanel />}
              {activeSubTab === 'experience' && <ExperiencePanel />}
              {activeSubTab === 'education' && <EducationPanel />}
              {activeSubTab === 'certifications' && <CertificationsPanel />}
              {activeSubTab === 'moments' && <MomentsPanel />}
              {activeSubTab === 'theme_studio' && <ThemeStudioPanel />}
              {activeSubTab === 'preview' && <PortfolioPreviewPanel />}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
