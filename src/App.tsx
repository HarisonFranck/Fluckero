import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FluckeroLogo } from './components/UI';
import { AppProvider, useApp } from './context/AppContext';
import { AdminScreen } from './screens/AdminScreen';
import { ArchiveScreen } from './screens/ArchiveScreen';
import { CercleScreen } from './screens/CercleScreen';
import { HomeScreen } from './screens/HomeScreen';
import {
  ConversationScreen,
  DemandeDiscussionScreen,
  MessagerieScreen,
} from './screens/MessagerieScreen';
import { MonCompteScreen } from './screens/MonCompteScreen';
import {
  ConceptScreen,
  ConfirmationScreen,
  InscriptionScreen,
  IntentionsScreen,
  LoginScreen,
  PersonnalisationScreen,
  PseudonymeScreen,
  WelcomeScreen,
} from './screens/OnboardingFlow';
import { ProfilAnonymeScreen } from './screens/ProfilAnonymeScreen';

const RouterView: React.FC = () => {
  const { route, authLoading, lang, toastMessage } = useApp();
  const shouldReduceMotion = useReducedMotion();

  if (authLoading && route === 'welcome') {
    return (
      <div className="min-h-screen w-full bg-background flex flex-col items-center justify-center px-6">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center gap-4 text-center"
        >
          <div className="w-16 h-16 rounded-[18px] bg-surface border border-border shadow-sm flex items-center justify-center">
            <FluckeroLogo size="md" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-headline text-[20px] font-semibold text-on-surface tracking-tight">
              Fluckero
            </span>
            <span className="font-label text-[12px] text-on-surface-variant">
              {lang === 'fr' ? 'Restauration sécurisée de la session...' : 'Restoring secure session...'}
            </span>
          </div>
        </motion.div>
      </div>
    );
  }

  const renderScreen = () => {
    switch (route) {
      case 'welcome':
        return <WelcomeScreen />;
      case 'concept':
        return <ConceptScreen />;
      case 'inscription':
        return <InscriptionScreen />;
      case 'login':
        return <LoginScreen />;
      case 'pseudonyme':
        return <PseudonymeScreen />;
      case 'personnalisation':
        return <PersonnalisationScreen />;
      case 'intentions':
        return <IntentionsScreen />;
      case 'confirmation':
        return <ConfirmationScreen />;
      case 'home':
        return <HomeScreen />;
      case 'archive':
        return <ArchiveScreen />;
      case 'cercle':
        return <CercleScreen />;
      case 'profil':
        return <ProfilAnonymeScreen />;
      case 'messagerie':
        return <MessagerieScreen />;
      case 'demande-discussion':
        return <DemandeDiscussionScreen />;
      case 'conversation':
        return <ConversationScreen />;
      case 'mon-compte':
        return <MonCompteScreen />;
      case 'admin':
        return <AdminScreen />;
      default:
        return <WelcomeScreen />;
    }
  };

  return (
    <>
      {renderScreen()}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="fixed bottom-24 lg:bottom-6 left-1/2 lg:left-auto lg:right-6 -translate-x-1/2 lg:translate-x-0 z-50 bg-on-surface/95 backdrop-blur-md text-surface px-4 py-2.5 rounded-full font-label text-[12px] font-semibold shadow-lg whitespace-nowrap"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <RouterView />
    </AppProvider>
  );
}
