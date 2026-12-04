import { Language } from '../types';

export type AuthErrorContext = 'login' | 'signup' | 'password';

const UNSAFE_URI_SCHEME_RE = /(?:^|\s)(?:javascript|data|vbscript|file):/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PSEUDONYM_ALLOWED_RE = /^[a-zA-ZÀ-ÿ0-9 _.-]+$/;

function extractErrorMeta(err: unknown): {
  code: string;
  status: number;
  message: string;
} {
  if (!err || typeof err !== 'object') {
    return {
      code: '',
      status: 0,
      message: typeof err === 'string' ? err : '',
    };
  }
  const obj = err as Record<string, unknown>;
  const code = typeof obj.code === 'string' ? obj.code.toLowerCase() : '';
  const status = typeof obj.status === 'number' ? obj.status : 0;
  const message = typeof obj.message === 'string' ? obj.message.toLowerCase() : '';
  return { code, status, message };
}

/**
 * Detects if a signup failure indicates an account already exists.
 * Used internally to avoid leaking whether an email is registered (anti-enumeration).
 */
export function isSignupConflictError(err: unknown): boolean {
  const { code, message } = extractErrorMeta(err);
  return (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    message.includes('already registered') ||
    message.includes('already exists') ||
    message.includes('already been registered')
  );
}

/**
 * Translates authentication and account errors into safe, user-friendly FR/EN copy.
 * Strictly avoids leaking raw backend messages or revealing account existence.
 */
export function formatAuthError(
  err: unknown,
  context: AuthErrorContext,
  lang: Language
): string {
  const { code, status, message } = extractErrorMeta(err);

  // Rate limiting
  if (
    status === 429 ||
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    message.includes('rate limit') ||
    message.includes('too many requests') ||
    message.includes('security purposes')
  ) {
    return lang === 'fr'
      ? 'Trop de tentatives récentes. Par mesure de sécurité, patientez quelques instants avant de réessayer.'
      : 'Too many recent attempts. For security, please wait a moment before trying again.';
  }

  // Network / timeout / unavailable
  if (
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('fetch') ||
    message.includes('timeout') ||
    message.includes('service unavailable') ||
    status >= 500
  ) {
    return lang === 'fr'
      ? 'Le service est momentanément inaccessible. Vérifiez votre connexion internet et réessayez.'
      : 'The service is temporarily unavailable. Please check your internet connection and try again.';
  }

  if (context === 'login') {
    if (message === 'profile_hydration_failed' || message === 'auth_user_missing') {
      return lang === 'fr'
        ? 'Identifiants reconnus, mais le chargement de votre profil a échoué. Vérifiez votre connexion et réessayez.'
        : 'Credentials accepted, but loading your profile failed. Please check your connection and try again.';
    }
    // Unified non-enumerating message for invalid credentials, missing user, or unconfirmed email
    return lang === 'fr'
      ? 'Connexion impossible avec ces identifiants. Vérifiez votre adresse e-mail et votre mot de passe, ou assurez-vous d’avoir validé le lien reçu par e-mail.'
      : 'Unable to sign in with these credentials. Please check your email and password, or ensure you have confirmed your email link.';
  }

  if (context === 'signup') {
    if (
      code === 'weak_password' ||
      message.includes('password should be at least') ||
      message.includes('weak password')
    ) {
      return lang === 'fr'
        ? 'Ce mot de passe est trop vulnérable. Utilisez au moins 8 caractères combinant lettres et chiffres ou symboles.'
        : 'This password is too weak. Use at least 8 characters combining letters and numbers or symbols.';
    }
    if (
      code === 'email_address_invalid' ||
      code === 'validation_failed' ||
      message.includes('invalid email') ||
      message.includes('unable to validate email')
    ) {
      return lang === 'fr'
        ? 'L’adresse e-mail saisie semble invalide. Vérifiez son format (ex. nom@domaine.fr).'
        : 'The email address appears invalid. Please check its format (e.g. name@domain.com).';
    }
    if (code === 'signup_disabled' || message.includes('signups not allowed')) {
      return lang === 'fr'
        ? 'Les nouvelles inscriptions sont temporairement suspendues. Réessayez ultérieurement.'
        : 'New sign-ups are temporarily paused. Please try again later.';
    }
    return lang === 'fr'
      ? 'Impossible de finaliser l’inscription pour le moment. Vérifiez vos informations et réessayez.'
      : 'Unable to complete sign-up right now. Please verify your details and try again.';
  }

  // context === 'password'
  if (code === 'same_password' || message.includes('different from the old password')) {
    return lang === 'fr'
      ? 'Le nouveau mot de passe doit être différent de votre mot de passe actuel.'
      : 'The new password must be different from your current password.';
  }
  if (
    code === 'weak_password' ||
    message.includes('password should be at least') ||
    message.includes('weak password')
  ) {
    return lang === 'fr'
      ? 'Ce mot de passe est trop vulnérable. Utilisez au moins 8 caractères combinant lettres et chiffres ou symboles.'
      : 'This password is too weak. Use at least 8 characters combining letters and numbers or symbols.';
  }
  if (
    code === 'reauthentication_needed' ||
    message.includes('reauthentication') ||
    message.includes('auth session missing') ||
    message.includes('jwt')
  ) {
    return lang === 'fr'
      ? 'Par sécurité, déconnectez-vous puis reconnectez-vous avant de modifier votre mot de passe.'
      : 'For your security, please sign out and sign back in before changing your password.';
  }
  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
    return lang === 'fr'
      ? 'La vérification de sécurité a échoué. Vérifiez votre mot de passe actuel et réessayez.'
      : 'Security verification failed. Please check your current password and try again.';
  }
  return lang === 'fr'
    ? 'La mise à jour du mot de passe a échoué. Vérifiez vos informations et réessayez.'
    : 'Password update failed. Please check your details and try again.';
}

export function validateEmailAddress(email: string, lang: Language): string | null {
  const clean = email.trim();
  if (!clean) {
    return lang === 'fr'
      ? 'Veuillez saisir votre adresse e-mail.'
      : 'Please enter your email address.';
  }
  if (!EMAIL_RE.test(clean)) {
    return lang === 'fr'
      ? 'Format d’adresse e-mail invalide (ex. nom@domaine.fr).'
      : 'Invalid email format (e.g. name@domain.com).';
  }
  return null;
}

export interface PasswordStrengthInfo {
  hasMinLength: boolean;
  hasLetter: boolean;
  hasNumberOrSymbol: boolean;
  isAcceptable: boolean;
  score: 0 | 1 | 2 | 3;
  label: string;
}

export function evaluatePasswordStrength(
  password: string,
  lang: Language
): PasswordStrengthInfo {
  const hasMinLength = password.length >= 8;
  const hasLetter = /[a-zA-ZÀ-ÿ]/.test(password);
  const hasNumberOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password);

  const checks = [hasMinLength, hasLetter, hasNumberOrSymbol].filter(Boolean).length;
  const score = (password.length === 0 ? 0 : checks) as 0 | 1 | 2 | 3;
  const isAcceptable = hasMinLength && hasLetter && hasNumberOrSymbol;

  let label = '';
  if (password.length === 0) {
    label = '';
  } else if (score <= 1 || !hasMinLength) {
    label = lang === 'fr' ? 'Mot de passe trop court ou simple' : 'Password too short or weak';
  } else if (score === 2) {
    label = lang === 'fr' ? 'Sécurité moyenne — ajoutez un chiffre ou symbole' : 'Fair — add a number or symbol';
  } else {
    label = lang === 'fr' ? 'Mot de passe robuste' : 'Strong password';
  }

  return {
    hasMinLength,
    hasLetter,
    hasNumberOrSymbol,
    isAcceptable,
    score,
    label,
  };
}

export function validateNewPassword(password: string, lang: Language): string | null {
  if (!password) {
    return lang === 'fr'
      ? 'Veuillez saisir un mot de passe.'
      : 'Please enter a password.';
  }
  if (password.length < 8) {
    return lang === 'fr'
      ? 'Le mot de passe doit contenir au moins 8 caractères.'
      : 'Password must be at least 8 characters long.';
  }
  if (!/[a-zA-ZÀ-ÿ]/.test(password) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password)) {
    return lang === 'fr'
      ? 'Ajoutez au moins une lettre et un chiffre (ou symbole) pour sécuriser votre compte.'
      : 'Include at least one letter and one number (or symbol) to secure your account.';
  }
  return null;
}

export function validatePseudonym(pseudo: string, lang: Language): string | null {
  const clean = pseudo.trim();
  if (clean.length < 3) {
    return lang === 'fr'
      ? 'Le pseudonyme doit contenir au moins 3 caractères.'
      : 'Pseudonym must be at least 3 characters long.';
  }
  if (clean.length > 32) {
    return lang === 'fr'
      ? 'Le pseudonyme ne doit pas dépasser 32 caractères.'
      : 'Pseudonym must not exceed 32 characters.';
  }
  if (clean.includes('@')) {
    return lang === 'fr'
      ? 'N’utilisez pas votre adresse e-mail comme pseudonyme afin de préserver votre anonymat.'
      : 'Do not use an email address as your pseudonym to protect your anonymity.';
  }
  if (!PSEUDONYM_ALLOWED_RE.test(clean)) {
    return lang === 'fr'
      ? 'Utilisez uniquement des lettres, chiffres, espaces, tirets (-) ou underscores (_).'
      : 'Use only letters, numbers, spaces, hyphens (-), or underscores (_).';
  }
  return null;
}

export function validateProofReference(
  input: string,
  lang: Language
): { valid: true; cleaned: string } | { valid: false; error: string } {
  const cleaned = input.trim();
  if (cleaned.length < 6) {
    return {
      valid: false,
      error:
        lang === 'fr'
          ? 'Indiquez une référence précise ou un contexte vérifiable (6 caractères minimum).'
          : 'Please provide a specific reference or verifiable context (at least 6 characters).',
    };
  }
  if (cleaned.length > 500) {
    return {
      valid: false,
      error:
        lang === 'fr'
          ? 'La note justificative est trop longue (500 caractères maximum).'
          : 'The proof description is too long (500 characters max).',
    };
  }
  if (UNSAFE_URI_SCHEME_RE.test(cleaned)) {
    return {
      valid: false,
      error:
        lang === 'fr'
          ? 'Ce format de lien n’est pas autorisé pour des raisons de sécurité. Utilisez un lien https:// ou une référence textuelle.'
          : 'This link format is not allowed for security reasons. Please use an https:// link or plain-text reference.',
    };
  }
  return { valid: true, cleaned };
}

export function localizeGenericError(
  err: unknown,
  lang: Language,
  fallbackFr: string,
  fallbackEn: string
): string {
  const { status, message } = extractErrorMeta(err);
  if (
    message.includes('failed to fetch') ||
    message.includes('network') ||
    status >= 500
  ) {
    return lang === 'fr'
      ? 'Connexion au serveur momentanément impossible. Réessayez dans un instant.'
      : 'Unable to reach the server right now. Please try again shortly.';
  }
  if (status === 401 || status === 403 || message.includes('permission denied') || message.includes('row-level security')) {
    return lang === 'fr'
      ? 'Vous n’avez pas l’autorisation d’effectuer cette action ou votre session a expiré.'
      : 'You do not have permission for this action or your session has expired.';
  }
  return lang === 'fr' ? fallbackFr : fallbackEn;
}
