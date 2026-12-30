import React, { lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Inbox, Kanban, MessageSquareText, Sparkles } from 'lucide-react';
import PanelSkeleton from '../../shared/PanelSkeleton';
import haptic from '../../../../lib/haptics';

const InboxCrmPanel = lazy(() => import('../../panels/InboxCrmPanel'));
const AiChatsPanel = lazy(() => import('../../panels/AiChatsPanel'));
const AiCopilotPanel = lazy(() => import('../../panels/AiCopilotPanel'));

const INBOX_TABS = [
  { key: 'messages', label: 'Inbox', Icon: Inbox },
  { key: 'crm', label: 'CRM', Icon: Kanban },
  { key: 'chats', label: 'AI Chats', Icon: MessageSquareText },
  { key: 'copilot', label: 'Co-Pilot', Icon: Sparkles },
];

export default function InboxView({ activeSubTab = 'messages', onSelectSubTab, unreadMessagesCount = 0 }) {
  return (
    <div className="am-view">
      <div className="amx-subbar" role="tablist" aria-label="Inbox sections">
        {INBOX_TABS.map(({ key, label, Icon }) => {
          const isActive = activeSubTab === key;
          return (
            <button
              key={key}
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
                  layoutId="inboxSubTabPill"
                  className="amx-subtab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  aria-hidden="true"
                />
              )}
              <span className="amx-subtab-inner">
                <Icon size={13} aria-hidden="true" />
                <span>{label}</span>
                {key === 'messages' && unreadMessagesCount > 0 && (
                  <span className="am-badge-count">{unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="am-scroll">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeSubTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            style={{ width: '100%' }}
          >
            <Suspense fallback={<PanelSkeleton />}>
              {activeSubTab === 'messages' && <InboxCrmPanel initialView="list" />}
              {activeSubTab === 'crm' && <InboxCrmPanel initialView="pipeline" />}
              {activeSubTab === 'chats' && <AiChatsPanel />}
              {activeSubTab === 'copilot' && <AiCopilotPanel />}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
