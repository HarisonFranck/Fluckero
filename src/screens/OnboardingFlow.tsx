import React, { useState } from 'react';
import { AvatarPicker } from '../components/AvatarPicker';
import { Avatar, FluckeroLogo } from '../components/UI';
import { useApp } from '../context/AppContext';
import { WELCOME_HERO_IMAGE } from '../data/assets';
import {
  evaluatePasswordStrength,
  formatAuthError,
  isSignupConflictError,
  localizeGenericError,
  validateEmailAddress,
  validateNewPassword,
  validatePseudonym,
} from '../lib/formErrors';
import { checkPseudonymAvailable } from '../lib/supabaseService';
import { getPreferenceScopeKey, markSharedAvatarSynced } from '../lib/sharedPreferences';

export const WelcomeScreen: React.FC = () => {
  const { lang, setLang, theme, toggleTheme, t, navigate, completeAuth } = useApp();
  const [heroError, setHeroError] = useState(false);

  return (
    <div className="min-h-screen w-full max-w-[680px] mx-auto flex flex-col justify-between px-5 py-6 bg-background">
      {/* Top Bar: Brand + Theme & Language Selectors */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FluckeroLogo size="md" />
          <span className="font-headline text-[18px] leading-[24px] font-semibold text-on-surface tracking-tight">
            {t('brand')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark'
                ? lang === 'fr'
                  ? 'Activer le mode clair'
                  : 'Switch to light mode'
                : lang === 'fr'
                  ? 'Activer le mode sombre'
                  : 'Switch to dark mode'
            }
            aria-pressed={theme === 'dark'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          {/* Language Toggle FR / EN */}
          <div
            role="group"
            aria-label={t('languageLabel')}
            className="inline-flex items-center bg-surface border border-border rounded-full p-1"
          >
            <button
              type="button"
              onClick={() => setLang('fr')}
              aria-pressed={lang === 'fr'}
              className={`min-h-[32px] px-3 rounded-full font-label text-[12px] font-semibold transition-colors ${
                lang === 'fr'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              FR
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`min-h-[32px] px-3 rounded-full font-label text-[12px] font-semibold transition-colors ${
                lang === 'en'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      {/* Editorial Hero & Philosophy */}
      <main className="flex-1 flex flex-col justify-center gap-6 py-6">
        <div className="w-full rounded-[20px] overflow-hidden border border-border bg-surface">
          {!heroError ? (
            <img
              src={WELCOME_HERO_IMAGE}
              alt={
                lang === 'fr'
                  ? 'Illustration éditoriale de deux esprits connectés sous anonymat'
                  : 'Editorial illustration of two minds connected anonymously'
              }
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-56 sm:h-64 object-cover"
            />
          ) : (
            <div className="w-full h-56 bg-primary-tint flex flex-col items-center justify-center gap-2 text-primary">
              <FluckeroLogo size="md" />
              <span className="font-headline text-[18px] font-semibold">Fluckero</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <span className="inline-flex self-start items-center gap-1 px-3 py-1 rounded-full bg-primary-tint text-on-primary-tint font-label text-[12px] font-semibold">
            {t('welcomeBadge')}
          </span>

          <h1 className="font-display text-[28px] leading-[34px] sm:text-[34px] sm:leading-[42px] tracking-[-0.25px] font-semibold text-on-surface text-balance">
            {t('welcomeHeadline')}
          </h1>

          <p className="font-body text-[16px] leading-[25px] text-on-surface-variant text-pretty max-w-prose">
            {t('welcomeDesc')}
          </p>
        </div>
      </main>

      {/* Primary & Secondary Actions */}
      <footer className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => navigate('concept')}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <span>{t('welcomeCta')}</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('login')}
          className="w-full inline-flex items-center justify-center gap-1 min-h-[44px] px-4 py-2 rounded-[12px] text-primary font-label text-[14px] font-semibold transition-colors hover:bg-primary-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span>{t('welcomeLogin')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            completeAuth();
            navigate('home');
          }}
          className="w-full inline-flex items-center justify-center min-h-[36px] font-mono text-[12px] text-on-surface-variant hover:text-primary transition-colors"
        >
          {lang === 'fr' ? 'Accès direct aperçu (Alizé_7)' : 'Quick preview access (Alizé_7)'}
        </button>
      </footer>
    </div>
  );
};

export const ConceptScreen: React.FC = () => {
  const { lang, navigate } = useApp();
  const [stepIdx, setStepIdx] = useState(0);

  const steps =
    lang === 'fr'
      ? [
          {
            counter: '01 / 03',
            title: 'Partager librement sous pseudonyme',
            body: 'Répondez aux questions du jour et exprimez vos convictions sans la pression de votre poste ou de votre réputation publique.',
            cardTitle: 'Partager librement sous pseudonyme',
            cardDesc: "La valeur d'une idée ne dépend pas d'un titre sur un CV.",
            icon: 'forum',
          },
          {
            counter: '02 / 03',
            title: 'Découvrir des personnes par leurs compétences',
            body: "Explorez le Cercle selon les expertises et domaines d'intérêt. Les preuves restent privées, seuls les niveaux validés s'affichent.",
            cardTitle: 'Découvrir par les compétences',
            cardDesc: 'Des expertises vérifiées en toute confidentialité, sans exposer vos justificatifs.',
            icon: 'verified',
          },
          {
            counter: '03 / 03',
            title: 'Discuter sans révéler son identité',
            body: 'Initiez des conversations privées sous pseudonyme. Vous gardez le contrôle total sur un éventuel Reveal mutuel.',
            cardTitle: 'Discuter sans révéler son identité',
            cardDesc: 'Échangez en messagerie privée. Le Reveal reste toujours facultatif et réciproque.',
            icon: 'lock_open',
          },
        ]
      : [
          {
            counter: '01 / 03',
            title: 'Share freely under a pseudonym',
            body: 'Answer daily questions and express your convictions without the pressure of your job title or public reputation.',
            cardTitle: 'Share freely under a pseudonym',
            cardDesc: 'The value of an idea never depends on a title on a resume.',
            icon: 'forum',
          },
          {
            counter: '02 / 03',
            title: 'Discover people through their skills',
            body: 'Explore the Circle by expertise and interests. Documents remain private; only verified levels appear.',
            cardTitle: 'Discover through skills',
            cardDesc: 'Confidentially verified expertise without exposing personal documents.',
            icon: 'verified',
          },
          {
            counter: '03 / 03',
            title: 'Discuss without revealing identity',
            body: 'Start private conversations under your pseudonym. You stay in complete control of any mutual Reveal.',
            cardTitle: 'Chat without revealing identity',
            cardDesc: 'Exchange in private messaging. Reveal always remains optional and mutual.',
            icon: 'lock_open',
          },
        ];

  const activeStep = steps[stepIdx];

  return (
    <div className="min-h-screen w-full max-w-[680px] mx-auto flex flex-col justify-between px-5 py-6 bg-background">
      {/* Top Navigation */}
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('welcome')}
          aria-label={lang === 'fr' ? "Retour à l'accueil" : 'Back to welcome'}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </button>

        {/* Step dots */}
        <div className="flex items-center gap-2" role="tablist" aria-label="Étapes du concept">
          {steps.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={stepIdx === i}
              onClick={() => setStepIdx(i)}
              aria-label={`Étape ${i + 1} sur 3`}
              className={`h-2 rounded-full transition-all ${
                stepIdx === i ? 'w-6 bg-primary' : 'w-2 bg-border hover:bg-outline'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => navigate('inscription')}
          className="min-h-[44px] inline-flex items-center px-2 font-label text-[12px] font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
        >
          {lang === 'fr' ? 'Passer' : 'Skip'}
        </button>
      </header>

      {/* Concept Pillars */}
      <main className="flex-1 flex flex-col justify-center gap-6 py-6">
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[12px] text-primary tabular-nums">{activeStep.counter}</span>
          <h1 className="font-display text-[28px] leading-[34px] font-semibold text-on-surface text-balance">
            {activeStep.title}
          </h1>
          <p className="font-body text-[16px] leading-[25px] text-on-surface-variant text-pretty">
            {activeStep.body}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {steps.map((s, idx) => {
            const selected = idx === stepIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`text-left bg-surface rounded-[16px] p-4 flex items-start gap-3 transition-colors ${
                  selected
                    ? 'border-2 border-primary'
                    : 'border border-border hover:bg-surface-container-low'
                }`}
              >
                <span
                  className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 ${
                    selected
                      ? 'bg-primary-tint text-on-primary-tint'
                      : 'bg-surface-container-low text-on-surface'
                  }`}
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[20px]">{s.icon}</span>
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="font-title text-[14px] font-semibold text-on-surface">
                    {s.cardTitle}
                  </h2>
                  <p className="font-body text-[14px] leading-[22px] text-on-surface-variant">
                    {s.cardDesc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Bottom Action */}
      <footer>
        <button
          type="button"
          onClick={() => navigate('inscription')}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-primary-dark"
        >
          <span>{lang === 'fr' ? 'Créer mon compte' : 'Create my account'}</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </footer>
    </div>
  );
};

export const InscriptionScreen: React.FC = () => {
  const {
    lang,
    navigate,
    resetToRoute,
    user,
    updateUser,
    isSupabaseEnabled,
    signUpWithSupabase,
    resendConfirmationEmail,
    rememberMe,
    setRememberMe,
  } = useApp();
  const [email, setEmail] = useState(user.email || '');
  const [password, setPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [accepted, setAccepted] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<string | null>(null);
  const pwdStrength = evaluatePasswordStrength(password, lang);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmailAddress(email, lang);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    const pwdErr = validateNewPassword(password, lang);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }
    if (password !== confirmPwd) {
      setError(
        lang === 'fr'
          ? 'Les deux mots de passe ne correspondent pas.'
          : 'The two passwords do not match.'
      );
      return;
    }
    if (!accepted) {
      setError(
        lang === 'fr'
          ? "Veuillez accepter la charte d'anonymat bienveillant pour continuer."
          : 'Please accept the respectful anonymity charter to continue.'
      );
      return;
    }

    if (isSupabaseEnabled) {
      setSubmitting(true);
      setError(null);
      try {
        const res = await signUpWithSupabase(email.trim(), password);
        if (res.needsEmailConfirmation) {
          setConfirmationSentTo(email.trim());
          setResendFeedback(null);
          return;
        }
        resetToRoute(res.hasAnonymousProfile ? 'home' : 'pseudonyme');
      } catch (err) {
        // Anti-enumeration: treat existing account conflict identically to confirmation sent
        if (isSignupConflictError(err)) {
          setConfirmationSentTo(email.trim());
          setResendFeedback(null);
          return;
        }
        setError(formatAuthError(err, 'signup', lang));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    updateUser({ email: email.trim() });
    navigate('pseudonyme');
  };

  const handleResend = async () => {
    if (!confirmationSentTo || resending) return;
    setResending(true);
    setResendFeedback(null);
    try {
      await resendConfirmationEmail(confirmationSentTo);
      setResendFeedback(
        lang === 'fr'
          ? 'Si cette adresse est en attente de validation, un nouvel e-mail vient d’être envoyé.'
          : 'If this address is awaiting confirmation, a new email has been sent.'
      );
    } catch (err) {
      setResendFeedback(formatAuthError(err, 'signup', lang));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen w-full max-w-[680px] mx-auto flex flex-col justify-between px-5 py-6 bg-background">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('concept')}
          aria-label={lang === 'fr' ? 'Retour' : 'Back'}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
          {lang === 'fr' ? 'Étape 1 / 4' : 'Step 1 / 4'}
        </span>
        <div className="w-11" />
      </header>

      <main className="flex-1 flex flex-col gap-6 py-6">
        {confirmationSentTo ? (
          <div className="bg-surface border border-border rounded-[20px] p-6 flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary-tint text-on-primary-tint flex items-center justify-center">
              <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                mark_email_read
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-[24px] leading-[30px] font-semibold text-on-surface">
                {lang === 'fr' ? 'Vérifiez votre boîte e-mail' : 'Check your email inbox'}
              </h1>
              <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty">
                {lang === 'fr'
                  ? `Si l’adresse ${confirmationSentTo} est éligible, un lien de confirmation vient d’y être envoyé. Validez ce lien (pensez aux courriers indésirables) ou connectez-vous si vous avez déjà un compte.`
                  : `If ${confirmationSentTo} is eligible, a confirmation link has just been sent there. Click the link (check your spam folder too) or sign in if you already have an account.`}
              </p>
            </div>
            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => navigate('login')}
                className="w-full min-h-[48px] px-6 py-3 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark transition-colors"
              >
                {lang === 'fr' ? 'Aller à la connexion' : 'Go to sign in'}
              </button>
              <button
                type="button"
                disabled={resending}
                onClick={handleResend}
                className="w-full min-h-[44px] px-4 py-2 rounded-[12px] border border-border bg-surface text-on-surface font-label text-[13px] font-semibold hover:bg-surface-container-low transition-colors disabled:opacity-60"
              >
                {resending
                  ? lang === 'fr'
                    ? 'Envoi en cours...'
                    : 'Sending...'
                  : lang === 'fr'
                    ? 'Renvoyer le lien de confirmation'
                    : 'Resend confirmation link'}
              </button>
              {resendFeedback && (
                <p className="font-body text-[12px] leading-[18px] text-on-surface-variant" role="status">
                  {resendFeedback}
                </p>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-[28px] leading-[34px] font-semibold text-on-surface text-balance">
                {lang === 'fr' ? 'Créer votre compte' : 'Create your account'}
              </h1>
              <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty">
                {lang === 'fr'
                  ? 'Votre adresse e-mail reste strictement confidentielle. Elle ne sera jamais affichée sur votre profil public.'
                  : 'Your email address remains strictly confidential. It will never appear on your public profile.'}
              </p>
            </div>

            <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="email" className="font-label text-[12px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Adresse e-mail' : 'Email address'}
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  placeholder={lang === 'fr' ? 'vous@domaine.fr' : 'you@domain.com'}
                  className="w-full min-h-[48px] px-4 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="password" className="font-label text-[12px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Mot de passe' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPwd ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder={lang === 'fr' ? '8 caractères minimum (lettre + chiffre)' : 'At least 8 characters (letter + number)'}
                    className="w-full min-h-[48px] pl-4 pr-12 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={lang === 'fr' ? 'Afficher le mot de passe' : 'Toggle password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-[12px] text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {showPwd ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
                {password.length > 0 && (
                  <div className="flex flex-col gap-1.5 pt-0.5">
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map((step) => (
                        <div
                          key={step}
                          className={`h-1 rounded-full transition-colors ${
                            pwdStrength.score >= step
                              ? pwdStrength.score === 3
                                ? 'bg-success'
                                : pwdStrength.score === 2
                                  ? 'bg-warning'
                                  : 'bg-error'
                              : 'bg-surface-container'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-label text-[11px] text-on-surface-variant">
                      {pwdStrength.label}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="password-confirm" className="font-label text-[12px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Confirmer le mot de passe' : 'Confirm password'}
                </label>
                <input
                  id="password-confirm"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPwd}
                  onChange={(e) => {
                    setConfirmPwd(e.target.value);
                    setError(null);
                  }}
                  placeholder={lang === 'fr' ? 'Répétez votre mot de passe' : 'Repeat your password'}
                  className="w-full min-h-[48px] px-4 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-3 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => {
                    setAccepted(e.target.checked);
                    setError(null);
                  }}
                  className="w-5 h-5 rounded-sm border-border text-primary focus:ring-primary shrink-0 accent-primary"
                />
                <span className="font-body text-[14px] leading-[22px] text-on-surface-variant">
                  {lang === 'fr'
                    ? "J'accepte la charte d'anonymat bienveillant et les conditions d'utilisation de Fluckero."
                    : 'I accept the respectful anonymity charter and terms of Fluckero.'}
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-5 h-5 rounded-sm border-border text-primary focus:ring-primary shrink-0 accent-primary"
                />
                <span className="font-body text-[13px] leading-[20px] text-on-surface-variant">
                  {lang === 'fr'
                    ? 'Se souvenir de moi sur cet appareil (connexion automatique au démarrage)'
                    : 'Remember me on this device (stay signed in across launches)'}
                </span>
              </label>

              {error && (
                <p className="rounded-[12px] bg-error-tint text-on-error-tint px-4 py-3 font-label text-[13px] flex items-start gap-2" role="alert">
                  <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                    error_outline
                  </span>
                  <span>{error}</span>
                </p>
              )}

              <div className="pt-2 flex flex-col gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-primary-dark disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? lang === 'fr'
                        ? 'Création en cours...'
                        : 'Creating account...'
                      : lang === 'fr'
                        ? 'Créer mon compte'
                        : 'Create my account'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="w-full inline-flex items-center justify-center min-h-[44px] font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
                >
                  {lang === 'fr' ? 'Déjà inscrit ? Se connecter' : 'Already registered? Sign in'}
                </button>
              </div>
            </form>
          </>
        )}
      </main>
    </div>
  );
};

export const LoginScreen: React.FC = () => {
  const {
    lang,
    navigate,
    resetToRoute,
    completeAuth,
    isSupabaseEnabled,
    signInWithSupabase,
    rememberMe,
    setRememberMe,
  } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmailAddress(email, lang);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (!password) {
      setError(
        lang === 'fr'
          ? 'Veuillez saisir votre mot de passe.'
          : 'Please enter your password.'
      );
      return;
    }

    if (isSupabaseEnabled) {
      setSubmitting(true);
      setError(null);
      try {
        const res = await signInWithSupabase(email.trim(), password);
        resetToRoute(res.hasAnonymousProfile ? 'home' : 'pseudonyme');
      } catch (err) {
        setError(formatAuthError(err, 'login', lang));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    completeAuth(email.trim());
    resetToRoute('home');
  };

  return (
    <div className="min-h-screen w-full max-w-[680px] mx-auto flex flex-col justify-between px-5 py-6 bg-background">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('welcome')}
          aria-label={lang === 'fr' ? 'Retour' : 'Back'}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <div className="flex items-center gap-2">
          <FluckeroLogo />
          <span className="font-headline text-[18px] font-semibold text-on-surface">Fluckero</span>
        </div>
        <div className="w-11" />
      </header>

      <main className="flex-1 flex flex-col justify-center gap-6 py-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-[28px] leading-[34px] font-semibold text-on-surface">
            {lang === 'fr' ? 'Connexion' : 'Sign in'}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">
            {lang === 'fr'
              ? 'Retrouvez votre pseudonyme, vos contributions et vos échanges privés.'
              : 'Access your pseudonym, contributions, and private chats.'}
          </p>
        </div>

        <form noValidate onSubmit={handleLogin} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="login-email" className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Adresse e-mail' : 'Email address'}
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              placeholder={lang === 'fr' ? 'vous@domaine.fr' : 'you@domain.com'}
              className="w-full min-h-[48px] px-4 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="login-pwd" className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Mot de passe' : 'Password'}
            </label>
            <div className="relative">
              <input
                id="login-pwd"
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder={lang === 'fr' ? 'Votre mot de passe' : 'Your password'}
                className="w-full min-h-[48px] pl-4 pr-12 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={lang === 'fr' ? 'Afficher le mot de passe' : 'Toggle password'}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-[12px] text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {showPwd ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-[14px] bg-surface-container-low border border-border cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="mt-0.5 w-5 h-5 rounded-sm border-border text-primary focus:ring-primary shrink-0 accent-primary"
            />
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-[13px] font-semibold text-on-surface">
                {lang === 'fr' ? 'Se souvenir de moi' : 'Remember me'}
              </span>
              <span className="font-body text-[12px] leading-[17px] text-on-surface-variant">
                {lang === 'fr'
                  ? 'Reste connecté au démarrage. Décochez sur un appareil partagé.'
                  : 'Stay signed in across app launches. Uncheck on shared devices.'}
              </span>
            </div>
          </label>

          {error && (
            <p className="rounded-[12px] bg-error-tint text-on-error-tint px-4 py-3 font-label text-[13px] flex items-start gap-2" role="alert">
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                error_outline
              </span>
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark transition-colors disabled:opacity-60"
          >
            <span>
              {submitting
                ? lang === 'fr'
                  ? 'Connexion...'
                  : 'Signing in...'
                : lang === 'fr'
                  ? 'Se connecter'
                  : 'Sign in'}
            </span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('inscription')}
            className="w-full inline-flex items-center justify-center min-h-[44px] font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
          >
            {lang === 'fr' ? 'Nouveau sur Fluckero ? Créer un compte' : 'New to Fluckero? Create account'}
          </button>
        </form>
      </main>
    </div>
  );
};

export const PseudonymeScreen: React.FC = () => {
  const {
    lang,
    navigate,
    user,
    allMembers,
    updateUser,
    isSupabaseEnabled,
    isRealSession,
    signOut,
  } = useApp();
  const defaultCandidates = ['Atelier_Nord', 'Prisme_Calme', 'Horizon_24', 'Atelier_7'];
  const initialPseudo =
    user.pseudonym ||
    defaultCandidates.find(
      (cand) => !allMembers.some((m) => m.pseudonym.toLowerCase() === cand.toLowerCase())
    ) ||
    '';
  const [pseudo, setPseudo] = useState(initialPseudo);
  const [avatarDraft, setAvatarDraft] = useState<string | undefined>(user.avatarUrl);
  const [checking, setChecking] = useState(false);
  const [takenRemote, setTakenRemote] = useState(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);

  const clean = pseudo.trim();
  const displayPreview = clean || 'Atelier_Nord';
  const digits = displayPreview.replace(/[^0-9]/g, '');
  const letters = displayPreview.replace(/[^a-zA-ZÀ-ÿ]/g, '');
  const initials = digits
    ? `${(letters[0] || displayPreview[0] || 'A').toUpperCase()}${digits[0]}`
    : displayPreview.slice(0, 2).toUpperCase();

  const formatError = validatePseudonym(clean, lang);
  const takenLocally =
    !formatError &&
    allMembers.some(
      (m) => m.id !== user.profileId && m.pseudonym.toLowerCase() === clean.toLowerCase()
    );
  const statusError =
    remoteError ||
    formatError ||
    (takenLocally || takenRemote
      ? lang === 'fr'
        ? 'Ce pseudonyme est déjà utilisé. Choisissez-en un autre.'
        : 'This pseudonym is already taken. Please pick another.'
      : null);
  const isValid = !formatError && !takenLocally && !takenRemote;

  const suggestions = ['Atelier_Nord', 'Prisme_Calme', 'Horizon_24'];

  const handleNext = async () => {
    if (!isValid) return;
    setRemoteError(null);
    if (isSupabaseEnabled) {
      setChecking(true);
      try {
        const available = await checkPseudonymAvailable(clean, user.id);
        if (!available) {
          setTakenRemote(true);
          return;
        }
      } catch (err) {
        setRemoteError(
          localizeGenericError(
            err,
            lang,
            'Impossible de vérifier la disponibilité du pseudonyme. Réessayez.',
            'Unable to verify pseudonym availability right now. Please try again.'
          )
        );
        return;
      } finally {
        setChecking(false);
      }
    }
    updateUser({ pseudonym: clean, avatarUrl: avatarDraft });
    navigate('personnalisation');
  };

  return (
    <div className="min-h-screen w-full max-w-[680px] mx-auto flex flex-col justify-between px-5 py-6 bg-background">
      <header className="flex items-center justify-between gap-3">
        {isRealSession || user.isAuthenticated ? (
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full bg-surface border border-border font-label text-[12px] font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              logout
            </span>
            <span>{lang === 'fr' ? 'Changer de compte' : 'Switch account'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate('inscription')}
            aria-label={lang === 'fr' ? 'Retour' : 'Back'}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
        )}
        <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
          {lang === 'fr' ? 'Étape 2 / 4' : 'Step 2 / 4'}
        </span>
        <div className="w-11" />
      </header>

      <main className="flex-1 flex flex-col gap-6 py-6">
        <div className="flex flex-col gap-2">
          {user.email && (
            <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-tint text-on-primary-tint font-label text-[11px] font-semibold">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                verified_user
              </span>
              <span>
                {lang === 'fr'
                  ? `Compte connecté (${user.email}) — complétez votre profil anonyme`
                  : `Signed in (${user.email}) — finish your anonymous profile`}
              </span>
            </span>
          )}
          <h1 className="font-display text-[28px] leading-[34px] font-semibold text-on-surface text-balance">
            {lang === 'fr' ? 'Choisissez votre pseudonyme' : 'Choose your pseudonym'}
          </h1>
          <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty">
            {lang === 'fr'
              ? 'Évitez votre nom réel ou vos initiales habituelles. Vous pourrez le modifier avant tout échange.'
              : 'Avoid your real name or usual initials. You can update it before your first exchange.'}
          </p>
        </div>

        {/* Input + Availability */}
        <div className="flex flex-col gap-2">
          <label htmlFor="pseudo-input" className="font-label text-[12px] font-semibold text-on-surface">
            {lang === 'fr' ? 'Pseudonyme' : 'Pseudonym'}
          </label>
          <div className="relative">
            <input
              id="pseudo-input"
              type="text"
              value={pseudo}
              onChange={(e) => {
                setPseudo(e.target.value);
                setTakenRemote(false);
                setRemoteError(null);
              }}
              className={`w-full min-h-[48px] pl-4 pr-12 rounded-[12px] bg-surface border text-on-surface font-title text-[16px] font-semibold focus:outline-none focus:ring-2 ${
                isValid
                  ? 'border-success focus:border-primary focus:ring-primary/20'
                  : 'border-error focus:border-error focus:ring-error/20'
              }`}
            />
            <span
              className={`material-symbols-outlined text-[20px] absolute right-3.5 top-1/2 -translate-y-1/2 ${
                isValid ? 'text-success' : 'text-error'
              }`}
              aria-hidden="true"
            >
              {isValid ? 'check_circle' : 'error'}
            </span>
          </div>
          <div
            className={`flex items-center gap-1 ${isValid && !remoteError ? 'text-on-success-tint' : 'text-on-error-tint'}`}
            role={!isValid || remoteError ? 'alert' : undefined}
          >
            <span className="font-label text-[11px] font-medium">
              {statusError ??
                (lang === 'fr'
                  ? 'Disponible · Identité distincte validée'
                  : 'Available · Distinct identity verified')}
            </span>
          </div>
        </div>

        {/* Suggestions */}
        <div className="flex flex-col gap-2">
          <span className="font-label text-[12px] font-semibold text-on-surface-variant">
            {lang === 'fr' ? 'Suggestions neutres' : 'Neutral suggestions'}
          </span>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setPseudo(s)}
                className="min-h-[36px] px-3 py-1 rounded-full bg-surface border border-border text-on-surface font-label text-[12px] font-semibold hover:bg-primary-tint hover:text-on-primary-tint transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* 50 Built-in Anonymous Avatars */}
        <div className="flex flex-col gap-2">
          <span className="font-label text-[12px] font-semibold text-on-surface-variant">
            {lang === 'fr' ? 'Choisissez votre avatar anonyme (optionnel)' : 'Choose your anonymous avatar (optional)'}
          </span>
          <AvatarPicker
            lang={lang}
            value={avatarDraft}
            initials={initials}
            pseudonym={displayPreview}
            onChange={setAvatarDraft}
            compact
          />
        </div>

        {/* Preview Card */}
        <div className="flex flex-col gap-2">
          <span className="font-label text-[12px] font-semibold text-on-surface-variant">
            {lang === 'fr' ? 'Aperçu de votre identité anonyme' : 'Preview of your anonymous identity'}
          </span>
          <article className="bg-surface border border-border rounded-[16px] p-4 flex items-center gap-3">
            <Avatar
              src={avatarDraft}
              initials={initials}
              alt={displayPreview}
              size="lg"
            />
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-[16px] font-semibold text-on-surface">{displayPreview}</h2>
              <p className="font-body text-[14px] text-on-surface-variant">
                {lang === 'fr'
                  ? 'Membre anonyme · Aucune donnée personnelle exposée'
                  : 'Anonymous member · No personal data exposed'}
              </p>
            </div>
          </article>
        </div>
      </main>

      <footer>
        <button
          type="button"
          disabled={!isValid || checking}
          onClick={handleNext}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-primary-dark disabled:opacity-50"
        >
          <span>
            {checking
              ? lang === 'fr'
                ? 'Vérification...'
                : 'Checking...'
              : lang === 'fr'
                ? 'Valider ce pseudonyme'
                : 'Confirm this pseudonym'}
          </span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </footer>
    </div>
  );
};



export const PersonnalisationScreen: React.FC = () => {
  const { lang, navigate, user, catalogs, updateUser } = useApp();
  const [bio, setBio] = useState(user.bio);
  const [skillCategory, setSkillCategory] = useState<'all' | 'tech' | 'produit' | 'rh'>('all');
  const [customSkill, setCustomSkill] = useState('');
  const [customSector, setCustomSector] = useState('');
  const [customInputError, setCustomInputError] = useState<string | null>(null);

  const availableSkills = catalogs.skills.map((item) => (lang === 'fr' ? item.fr : item.en));
  const filteredSkillItems =
    skillCategory === 'all'
      ? catalogs.skills
      : catalogs.skills.filter((item) => item.category === skillCategory);

  const availableSectors = catalogs.sectors.map((item) => (lang === 'fr' ? item.fr : item.en));

  const [selectedSkills, setSelectedSkills] = useState<string[]>(
    user.skills.map((s) => s.name)
  );
  const [selectedSectors, setSelectedSectors] = useState<string[]>(user.sectors);

  const customSelectedSkills = selectedSkills.filter((s) => !availableSkills.includes(s));
  const customSelectedSectors = selectedSectors.filter((s) => !availableSectors.includes(s));

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleAddCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (trimmed.length < 2) {
      setCustomInputError(
        lang === 'fr'
          ? 'Indiquez au moins 2 caractères pour ajouter une compétence.'
          : 'Please enter at least 2 characters to add a skill.'
      );
      return;
    }
    if (selectedSkills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setCustomInputError(
        lang === 'fr'
          ? 'Cette compétence est déjà sélectionnée.'
          : 'This skill is already selected.'
      );
      return;
    }
    setSelectedSkills((prev) => [...prev, trimmed]);
    setCustomSkill('');
    setCustomInputError(null);
  };

  const handleAddCustomSector = () => {
    const trimmed = customSector.trim();
    if (trimmed.length < 2) {
      setCustomInputError(
        lang === 'fr'
          ? 'Indiquez au moins 2 caractères pour ajouter un secteur.'
          : 'Please enter at least 2 characters to add a sector.'
      );
      return;
    }
    if (selectedSectors.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setCustomInputError(
        lang === 'fr'
          ? 'Ce secteur est déjà sélectionné.'
          : 'This sector is already selected.'
      );
      return;
    }
    setSelectedSectors((prev) => [...prev, trimmed]);
    setCustomSector('');
    setCustomInputError(null);
  };

  const handleContinue = () => {
    const mappedSkills = selectedSkills.map((name, i) => {
      const existing = user.skills.find((s) => s.name === name);
      if (existing) return existing;
      const catalogMatch = catalogs.skills.find((item) => item.fr === name || item.en === name);
      return {
        id: `u-sk-onb-${i}-${Date.now()}`,
        profileId: user.profileId,
        skillId: catalogMatch?.id,
        categoryId: catalogMatch?.categoryId,
        name,
        nameEn: catalogMatch?.en,
        skillType: catalogMatch?.skillType ?? ('functional' as const),
        description: lang === 'fr' ? 'Compétence déclarée' : 'Declared skill',
        verificationLevel: 'declared' as const,
        evidences: [],
      };
    });
    updateUser({
      bio: bio.trim() || user.bio,
      skills: mappedSkills.length > 0 ? mappedSkills : user.skills,
      sectors: selectedSectors,
      sector: selectedSectors[0] ?? user.sector,
    });
    navigate('intentions');
  };

  const skillCategories = [
    { id: 'all' as const, label: lang === 'fr' ? 'Toutes' : 'All' },
    { id: 'tech' as const, label: lang === 'fr' ? 'Tech, Data & IA' : 'Tech, Data & AI' },
    { id: 'produit' as const, label: lang === 'fr' ? 'Produit & Ops' : 'Product & Ops' },
    { id: 'rh' as const, label: lang === 'fr' ? 'RH & Stratégie' : 'HR & Strategy' },
  ];

  return (
    <div className="min-h-screen w-full max-w-[680px] mx-auto flex flex-col justify-between px-5 py-6 bg-background">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('pseudonyme')}
          aria-label={lang === 'fr' ? 'Retour' : 'Back'}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
          {lang === 'fr' ? 'Étape 3 / 4' : 'Step 3 / 4'}
        </span>
        <button
          type="button"
          onClick={() => navigate('intentions')}
          className="min-h-[44px] inline-flex items-center px-2 font-label text-[12px] font-semibold text-on-surface-variant hover:text-on-surface"
        >
          {lang === 'fr' ? 'Plus tard' : 'Later'}
        </button>
      </header>

      <main className="flex-1 flex flex-col gap-6 py-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-[28px] leading-[34px] font-semibold text-on-surface text-balance">
            {lang === 'fr' ? 'Esquissez votre profil' : 'Sketch your profile'}
          </h1>
          <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty">
            {lang === 'fr'
              ? 'Ces éléments aident les membres à vous découvrir par vos savoir-faire, sans révéler votre parcours nominatif.'
              : 'These help members discover you through your know-how without revealing your identity.'}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="bio" className="font-label text-[12px] font-semibold text-on-surface">
            {lang === 'fr' ? 'Courte présentation' : 'Short introduction'}
          </label>
          <textarea
            id="bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={
              lang === 'fr'
                ? "Ex. J'accompagne des équipes produit sur l'architecture logicielle..."
                : 'E.g. I help product teams with software architecture and clear decision-making.'
            }
            className="w-full p-4 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] leading-[22px] placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>

        {/* Skills & Roles */}
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Compétences & métiers clés' : 'Core skills & roles'}
            </span>
            <span className="font-mono text-[11px] text-primary tabular-nums">
              {selectedSkills.length}{' '}
              {lang === 'fr' ? 'sélectionnée(s)' : 'selected'}
            </span>
          </div>
          <p className="font-body text-[12px] text-on-surface-variant -mt-1.5">
            {lang === 'fr'
              ? 'Indice : vous pourrez ensuite les faire vérifier de façon confidentielle depuis Mon Compte → Vérifier.'
              : 'Tip: you can verify them confidentially anytime from My Account → Verify.'}
          </p>

          {/* Category Filter Tabs */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
            role="group"
            aria-label={lang === 'fr' ? 'Catégories de compétences' : 'Skill categories'}
          >
            {skillCategories.map((cat) => {
              const active = skillCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSkillCategory(cat.id)}
                  className={`shrink-0 min-h-[34px] px-3 py-1 rounded-full font-label text-[12px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-primary-tint text-on-primary-tint border border-primary/30'
                      : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            {filteredSkillItems.map((item) => {
              const label = lang === 'fr' ? item.fr : item.en;
              const active = selectedSkills.includes(label);
              return (
                <button
                  key={item.fr}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleItem(selectedSkills, setSelectedSkills, label)}
                  className={`min-h-10 px-3 py-1 rounded-full font-label text-[12px] font-semibold transition-colors ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface border border-border text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {label}
                </button>
              );
            })}
            {customSelectedSkills.map((label) => (
              <button
                key={`custom-sk-${label}`}
                type="button"
                aria-pressed={true}
                onClick={() => toggleItem(selectedSkills, setSelectedSkills, label)}
                className="min-h-10 px-3 py-1 rounded-full font-label text-[12px] font-semibold bg-primary text-on-primary transition-colors"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomSkill();
                }
              }}
              placeholder={
                lang === 'fr'
                  ? 'Ajouter une autre compétence (ex. Rust, SIRH, Prompt Eng...)'
                  : 'Add another skill (e.g. Rust, HRIS, Prompt Eng...)'
              }
              className="flex-1 min-h-[42px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[13px] placeholder:text-outline focus:border-primary focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddCustomSkill}
              className="min-h-[42px] px-4 rounded-[12px] bg-surface border border-border font-label text-[12px] font-semibold text-primary hover:bg-surface-container-low shrink-0"
            >
              {lang === 'fr' ? '+ Ajouter' : '+ Add'}
            </button>
          </div>
        </div>

        {/* Sectors */}
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? "Secteurs d'activité & domaines" : 'Industry sectors & domains'}
            </span>
            <span className="font-mono text-[11px] text-primary tabular-nums">
              {selectedSectors.length}{' '}
              {lang === 'fr' ? 'sélectionné(s)' : 'selected'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {availableSectors.map((sector) => {
              const active = selectedSectors.includes(sector);
              return (
                <button
                  key={sector}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleItem(selectedSectors, setSelectedSectors, sector)}
                  className={`min-h-10 px-3 py-1 rounded-full font-label text-[12px] font-semibold transition-colors ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface border border-border text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {sector}
                </button>
              );
            })}
            {customSelectedSectors.map((sector) => (
              <button
                key={`custom-sec-${sector}`}
                type="button"
                aria-pressed={true}
                onClick={() => toggleItem(selectedSectors, setSelectedSectors, sector)}
                className="min-h-10 px-3 py-1 rounded-full font-label text-[12px] font-semibold bg-primary text-on-primary transition-colors"
              >
                {sector}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={customSector}
              onChange={(e) => setCustomSector(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomSector();
                }
              }}
              placeholder={
                lang === 'fr'
                  ? 'Ajouter un autre secteur (ex. Aérospatial, AssurTech...)'
                  : 'Add another sector (e.g. Aerospace, InsurTech...)'
              }
              className="flex-1 min-h-[42px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[13px] placeholder:text-outline focus:border-primary focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddCustomSector}
              className="min-h-[42px] px-4 rounded-[12px] bg-surface border border-border font-label text-[12px] font-semibold text-primary hover:bg-surface-container-low shrink-0"
            >
              {lang === 'fr' ? '+ Ajouter' : '+ Add'}
            </button>
          </div>

          {customInputError && (
            <p className="rounded-[10px] bg-error-tint text-on-error-tint px-3 py-2 font-label text-[12px]" role="alert">
              {customInputError}
            </p>
          )}
        </div>
      </main>

      <footer>
        <button
          type="button"
          onClick={handleContinue}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-primary-dark"
        >
          <span>{lang === 'fr' ? 'Continuer' : 'Continue'}</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </footer>
    </div>
  );
};

export const IntentionsScreen: React.FC = () => {
  const { lang, navigate, user, catalogs, updateUser } = useApp();

  const intentionsList = catalogs.intentions.map((item) => (lang === 'fr' ? item.fr : item.en));

  const [selected, setSelected] = useState<string[]>(
    user.intentions.length > 0 ? user.intentions : intentionsList.slice(0, 2)
  );

  const toggle = (item: string) => {
    setSelected((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleFinish = () => {
    updateUser({ intentions: selected });
    navigate('confirmation');
  };

  return (
    <div className="min-h-screen w-full max-w-[680px] mx-auto flex flex-col justify-between px-5 py-6 bg-background">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('personnalisation')}
          aria-label={lang === 'fr' ? 'Retour' : 'Back'}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
          {lang === 'fr' ? 'Étape 4 / 4' : 'Step 4 / 4'}
        </span>
        <div className="w-11" />
      </header>

      <main className="flex-1 flex flex-col gap-6 py-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-[28px] leading-[34px] font-semibold text-on-surface text-balance">
            {lang === 'fr' ? "Qu'attendez-vous de Fluckero ?" : 'What brings you to Fluckero?'}
          </h1>
          <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty">
            {lang === 'fr'
              ? 'Sélectionnez une ou plusieurs intentions pour orienter vos découvertes.'
              : 'Select one or more intentions to tailor your discoveries.'}
          </p>
        </div>

        <div className="flex flex-col gap-3" role="group" aria-label="Intentions sur Fluckero">
          {intentionsList.map((item) => {
            const active = selected.includes(item);
            return (
              <button
                key={item}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(item)}
                className={`w-full text-left min-h-[56px] px-4 py-3 rounded-[16px] flex items-center justify-between gap-3 transition-colors ${
                  active
                    ? 'bg-primary-tint border-2 border-primary'
                    : 'bg-surface border border-border hover:bg-surface-container-low'
                }`}
              >
                <span className="font-title text-[14px] font-semibold text-on-surface">
                  {item}
                </span>
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    active ? 'text-primary' : 'text-outline'
                  }`}
                  aria-hidden="true"
                >
                  {active ? 'check_circle' : 'radio_button_unchecked'}
                </span>
              </button>
            );
          })}
        </div>
      </main>

      <footer>
        <button
          type="button"
          onClick={handleFinish}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-primary-dark"
        >
          <span>{lang === 'fr' ? 'Finaliser mon espace' : 'Complete setup'}</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </footer>
    </div>
  );
};

export const ConfirmationScreen: React.FC = () => {
  const {
    lang,
    navigate,
    resetToRoute,
    user,
    completeAuth,
    syncOnboardingToSupabase,
    signOut,
  } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorReason, setErrorReason] = useState<
    'pseudonym_taken' | 'session_missing' | 'rls_denied' | 'fk_missing' | 'unknown' | null
  >(null);

  const handleEnter = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    setErrorReason(null);
    try {
      const res = await syncOnboardingToSupabase();
      if (!res.ok) {
        setError(
          res.error ??
            (lang === 'fr'
              ? 'Impossible de sauvegarder votre profil. Veuillez réessayer.'
              : 'Unable to save your profile. Please try again.')
        );
        setErrorReason(res.reason ?? 'unknown');
        return;
      }
      markSharedAvatarSynced(getPreferenceScopeKey(user.id), user.avatarUrl);
      completeAuth();
      resetToRoute('home');
    } catch (err) {
      setError(
        localizeGenericError(
          err,
          lang,
          'Impossible d’enregistrer votre profil pour le moment. Réessayez.',
          'Unable to save your profile right now. Please try again.'
        )
      );
      setErrorReason('unknown');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full max-w-[680px] mx-auto flex flex-col justify-between px-5 py-6 bg-background">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('intentions')}
          aria-label={lang === 'fr' ? 'Retour' : 'Back'}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <div className="flex items-center gap-2">
          <FluckeroLogo />
          <span className="font-headline text-[18px] font-semibold text-on-surface tracking-tight">
            Fluckero
          </span>
        </div>
        <div className="w-11" />
      </header>

      <main className="flex-1 flex flex-col justify-center gap-6 py-6">
        <div className="bg-surface border border-border rounded-[20px] p-6 flex flex-col items-center text-center gap-4">
          {user.avatarUrl ? (
            <div className="relative">
              <Avatar
                src={user.avatarUrl}
                initials={user.initials}
                alt={user.pseudonym || 'Fluckero'}
                size="xl"
              />
              <span
                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-success-tint text-on-success-tint border border-surface flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-[15px]">verified_user</span>
              </span>
            </div>
          ) : (
            <div
              className="w-16 h-16 rounded-full bg-success-tint text-on-success-tint flex items-center justify-center"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-[32px]">verified_user</span>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[12px] text-primary">
              {lang === 'fr' ? 'Profil anonyme prêt' : 'Anonymous profile ready'}
            </span>
            <h1 className="font-display text-[28px] leading-[34px] font-semibold text-on-surface text-balance">
              {lang === 'fr' ? `Bienvenue, ${user.pseudonym || 'Membre'}` : `Welcome, ${user.pseudonym || 'Member'}`}
            </h1>
            <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty max-w-prose">
              {lang === 'fr'
                ? 'Votre identité réelle reste protégée. La Question du jour vous attend pour partager votre première réflexion.'
                : 'Your real identity remains protected. Today’s Question of the Day awaits your first reflection.'}
            </p>
          </div>

          <div className="w-full pt-3 border-t border-border flex flex-col gap-2 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold text-on-surface-variant">
                {lang === 'fr' ? 'Expertises sélectionnées' : 'Selected expertise'}
              </span>
              <span className="font-mono text-[12px] text-on-surface tabular-nums">
                {user.skills.length}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold text-on-surface-variant">
                {lang === 'fr' ? 'Confidentialité' : 'Privacy'}
              </span>
              <span className="font-label text-[12px] font-semibold text-on-success-tint bg-success-tint px-2.5 py-1 rounded-full">
                {lang === 'fr' ? 'Reveal sur accord' : 'Reveal by mutual consent'}
              </span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="w-full rounded-[12px] bg-error-tint text-on-error-tint px-4 py-3 text-left flex flex-col gap-2.5"
            >
              <div className="flex items-start gap-2 font-label text-[13px]">
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                  error_outline
                </span>
                <span>{error}</span>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {errorReason === 'pseudonym_taken' && (
                  <button
                    type="button"
                    onClick={() => navigate('pseudonyme')}
                    className="font-label text-[12px] font-semibold underline"
                  >
                    {lang === 'fr' ? 'Modifier mon pseudonyme' : 'Change my pseudonym'}
                  </button>
                )}
                {errorReason === 'session_missing' && (
                  <button
                    type="button"
                    onClick={() => navigate('login')}
                    className="font-label text-[12px] font-semibold underline"
                  >
                    {lang === 'fr' ? 'Se reconnecter' : 'Sign in again'}
                  </button>
                )}
                {(errorReason === 'session_missing' ||
                  errorReason === 'rls_denied' ||
                  errorReason === 'fk_missing') && (
                  <button
                    type="button"
                    onClick={signOut}
                    className="font-label text-[12px] font-semibold underline"
                  >
                    {lang === 'fr' ? 'Changer de compte' : 'Switch account'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <footer>
        <button
          type="button"
          disabled={submitting}
          onClick={handleEnter}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-primary-dark disabled:opacity-60"
        >
          <span>
            {submitting
              ? lang === 'fr'
                ? 'Enregistrement de votre espace...'
                : 'Saving your space...'
              : lang === 'fr'
                ? 'Accéder à Home'
                : 'Go to Home'}
          </span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </footer>
    </div>
  );
};
