export const en = {
  brand: 'DataPilot AI',
  tagline: 'Turn your data into decisions.',
  preview: 'Preview only',
  planned: 'Planned',
  backHome: 'Back to home',
  language: 'Language',
  theme: 'Theme',
  themeSystem: 'System',
  themeLight: 'Light',
  themeDark: 'Dark',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',
  skipContent: 'Skip to content',
  primaryNavigation: 'Primary navigation',
  mobileNavigation: 'Mobile navigation',
  workspaceNavigation: 'Workspace navigation',
  home: 'Home',
  features: 'Features',
  help: 'Help',
  privacy: 'Privacy',
  signIn: 'Sign in',
  workspacePreview: 'Workspace preview',
  overview: 'Overview',
  projects: 'Projects',
  datasets: 'Datasets',
  analyst: 'AI analyst',
  cleaning: 'Cleaning',
  sql: 'SQL Studio',
  visualizations: 'Visualizations',
  dashboards: 'Dashboards',
  dataScience: 'Data science',
  reports: 'Reports',
  settings: 'Settings',
  organization: 'Organization',
  marketingEyebrow: 'A privacy-first analytics workspace',
  marketingLead:
    'Explore, understand and present your data with local processing and verified results. This interface is an early design foundation; analytical features are still in development.',
  marketingPrimary: 'Preview the workspace',
  marketingSecondary: 'Preview sign-in',
  marketingSection: 'A foundation for trustworthy analysis',
  localTitle: 'Keep data local',
  localBody:
    'File processing and analytical work are planned for your browser, with saving under your control.',
  verifiedTitle: 'Ground every answer',
  verifiedBody:
    'AI will propose analytical plans; deterministic engines will calculate the results.',
  teamTitle: 'Organize access',
  teamBody:
    'The cloud control plane will manage identity, organizations and permissions.',
  panelTitle: 'Your workspace, your data.',
  panelBody:
    'This preview shows visual direction only. No dataset is loaded and no analysis runs yet.',
  footerSummary: 'A local-first analytics platform in development.',
  footerStatus: 'UI foundation · No analytics enabled',
  featuresTitle: 'Features are being built',
  featuresBody:
    'The product requirements include imports, cleaning, SQL, local AI and charts. This page is a layout placeholder.',
  helpTitle: 'Help is coming',
  helpBody:
    'Guides and support information will be added before the product is released.',
  privacyTitle: 'Privacy information is being prepared',
  privacyBody:
    'A full privacy notice will be published before public launch. No analytics or user accounts are active in this UI foundation.',
  authNotice:
    'Authentication is part of the planned R1 release. These fields are disabled and do not send data.',
  email: 'Email address',
  password: 'Password',
  signInTitle: 'Sign in',
  signInBody:
    'Your workspace will require an account when authentication is implemented.',
  registerTitle: 'Create an account',
  registerBody:
    'Email registration and Google sign-in are planned, subject to the R0 email delivery gate.',
  recoverTitle: 'Reset your password',
  recoverBody:
    'Password recovery will be available after the authentication service is connected.',
  registerPreview: 'Registration preview',
  signInPreview: 'Sign-in preview',
  recoverPreview: 'Password recovery preview',
  workspaceEyebrow: 'Interface foundation',
  workspaceTitle: 'Workspace overview',
  workspaceLead:
    'This is a navigation and layout preview. Sign-in, projects and analytical tools are not connected.',
  emptyProjectsTitle: 'No projects to show yet',
  emptyProjectsBody:
    'Project creation and local data import arrive in the R1 implementation phase.',
  statusTitle: 'What is available now',
  statusBody:
    'Responsive navigation, theme and language preferences, and reusable interface states.',
  accessTitle: 'Access is not active',
  accessBody:
    'This placeholder page is public and contains no user data. Authentication will gate the functional workspace.',
  loadingTitle: 'Loading',
  loadingBody: 'Please wait while this view is prepared.',
  emptyTitle: 'Nothing here yet',
  errorTitle: 'Something went wrong',
  errorBody: 'This view could not be displayed. Please try again.',
  retry: 'Try again',
} as const;

export type MessageKey = keyof typeof en;
export type Locale = 'en' | 'de';

export const de: Record<MessageKey, string> = {
  brand: 'DataPilot AI',
  tagline: 'Verwandle deine Daten in Entscheidungen.',
  preview: 'Nur Vorschau',
  planned: 'Geplant',
  backHome: 'Zurück zur Startseite',
  language: 'Sprache',
  theme: 'Design',
  themeSystem: 'System',
  themeLight: 'Hell',
  themeDark: 'Dunkel',
  openMenu: 'Menü öffnen',
  closeMenu: 'Menü schließen',
  skipContent: 'Zum Inhalt springen',
  primaryNavigation: 'Hauptnavigation',
  mobileNavigation: 'Mobile Navigation',
  workspaceNavigation: 'Arbeitsbereich-Navigation',
  home: 'Startseite',
  features: 'Funktionen',
  help: 'Hilfe',
  privacy: 'Datenschutz',
  signIn: 'Anmelden',
  workspacePreview: 'Arbeitsbereich ansehen',
  overview: 'Übersicht',
  projects: 'Projekte',
  datasets: 'Datensätze',
  analyst: 'KI-Analyst',
  cleaning: 'Bereinigung',
  sql: 'SQL Studio',
  visualizations: 'Visualisierungen',
  dashboards: 'Dashboards',
  dataScience: 'Data Science',
  reports: 'Berichte',
  settings: 'Einstellungen',
  organization: 'Organisation',
  marketingEyebrow: 'Ein datenschutzbewusster Analysebereich',
  marketingLead:
    'Erkunde, verstehe und präsentiere deine Daten mit lokaler Verarbeitung und überprüften Ergebnissen. Diese Oberfläche ist eine frühe Designgrundlage; die Analysefunktionen sind noch in Entwicklung.',
  marketingPrimary: 'Arbeitsbereich ansehen',
  marketingSecondary: 'Anmeldung ansehen',
  marketingSection: 'Eine Grundlage für verlässliche Analysen',
  localTitle: 'Daten lokal halten',
  localBody:
    'Dateiverarbeitung und Analysen sind im Browser geplant. Du entscheidest, ob Daten gespeichert werden.',
  verifiedTitle: 'Antworten belegen',
  verifiedBody:
    'Die KI wird Analysepläne vorschlagen; deterministische Systeme berechnen die Ergebnisse.',
  teamTitle: 'Zugriff organisieren',
  teamBody:
    'Die Cloud-Steuerung wird Identitäten, Organisationen und Berechtigungen verwalten.',
  panelTitle: 'Dein Arbeitsbereich, deine Daten.',
  panelBody:
    'Diese Vorschau zeigt nur die visuelle Richtung. Es ist kein Datensatz geladen und es läuft keine Analyse.',
  footerSummary: 'Eine lokale Analyseplattform in Entwicklung.',
  footerStatus: 'UI-Grundlage · Keine Analyse aktiv',
  featuresTitle: 'Funktionen entstehen gerade',
  featuresBody:
    'Die Produktanforderungen umfassen Import, Bereinigung, SQL, lokale KI und Diagramme. Diese Seite ist ein Platzhalter.',
  helpTitle: 'Hilfe folgt',
  helpBody:
    'Anleitungen und Supportinformationen werden vor der Veröffentlichung ergänzt.',
  privacyTitle: 'Datenschutzhinweise werden vorbereitet',
  privacyBody:
    'Vor dem öffentlichen Start erscheint ein vollständiger Datenschutzhinweis. In dieser UI-Grundlage sind weder Analysen noch Benutzerkonten aktiv.',
  authNotice:
    'Die Anmeldung ist Teil der geplanten R1-Version. Diese Felder sind deaktiviert und senden keine Daten.',
  email: 'E-Mail-Adresse',
  password: 'Passwort',
  signInTitle: 'Anmelden',
  signInBody:
    'Der Arbeitsbereich benötigt ein Konto, sobald die Anmeldung implementiert ist.',
  registerTitle: 'Konto erstellen',
  registerBody:
    'E-Mail-Registrierung und Google-Anmeldung sind geplant, vorbehaltlich der Prüfung des E-Mail-Versands in R0.',
  recoverTitle: 'Passwort zurücksetzen',
  recoverBody:
    'Passwortwiederherstellung folgt nach Anbindung des Authentifizierungsdienstes.',
  registerPreview: 'Registrierung ansehen',
  signInPreview: 'Anmeldung ansehen',
  recoverPreview: 'Passwortwiederherstellung ansehen',
  workspaceEyebrow: 'Oberflächengrundlage',
  workspaceTitle: 'Arbeitsbereich-Übersicht',
  workspaceLead:
    'Dies ist eine Vorschau für Navigation und Layout. Anmeldung, Projekte und Analysewerkzeuge sind nicht verbunden.',
  emptyProjectsTitle: 'Noch keine Projekte',
  emptyProjectsBody:
    'Projekterstellung und lokaler Datenimport folgen in der R1-Implementierungsphase.',
  statusTitle: 'Was jetzt verfügbar ist',
  statusBody:
    'Responsive Navigation, Design- und Spracheinstellungen sowie wiederverwendbare Oberflächenzustände.',
  accessTitle: 'Zugriff ist noch nicht aktiv',
  accessBody:
    'Diese Platzhalterseite ist öffentlich und enthält keine Benutzerdaten. Der funktionale Arbeitsbereich wird eine Anmeldung erfordern.',
  loadingTitle: 'Wird geladen',
  loadingBody: 'Bitte warten, während diese Ansicht vorbereitet wird.',
  emptyTitle: 'Hier ist noch nichts',
  errorTitle: 'Etwas ist schiefgelaufen',
  errorBody:
    'Diese Ansicht konnte nicht angezeigt werden. Bitte versuche es erneut.',
  retry: 'Erneut versuchen',
};

export const messages: Record<Locale, Record<MessageKey, string>> = { en, de };

export function translate(locale: Locale, key: MessageKey): string {
  return messages[locale][key];
}
