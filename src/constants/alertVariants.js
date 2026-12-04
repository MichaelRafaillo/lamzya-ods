export const ALERT_VARIANTS = {
  dark: {
    className:
      'bg-white text-slate-800 dark:text-slate-300 border border-slate-800 dark:border-slate-600 dark:bg-slate-800',
    icon: 'heroicons-outline:information-circle',
  },
  primary: {
    className: 'bg-white text-primary-500 border border-primary-500 dark:bg-slate-800',
    icon: 'heroicons-outline:information-circle',
  },
  success: {
    className: 'bg-white text-success-500 border border-success-500 dark:bg-slate-800',
    icon: 'heroicons-outline:check-circle',
  },
  danger: {
    className: 'bg-white text-danger-500 border border-danger-500 dark:bg-slate-800',
    icon: 'heroicons-outline:exclamation-triangle',
  },
  warning: {
    className: 'bg-white text-warning-500 border border-warning-500 dark:bg-slate-800',
    icon: 'heroicons-outline:exclamation-circle',
  },
  info: {
    className: 'bg-white text-info-500 border border-info-500 dark:bg-slate-800',
    icon: 'heroicons-outline:information-circle',
  },
}

export const TOAST_DURATIONS_MS = {
  success: 4000,
  info: 4000,
  primary: 4000,
  dark: 4000,
  warning: 5000,
  danger: 6000,
}
