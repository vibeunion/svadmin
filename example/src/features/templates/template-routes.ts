export const templateRoutes = [
  { id: 'workplace', label: 'Workplace' },
  { id: 'monitor', label: 'Monitor' },
  { id: 'analysis', label: 'Analysis' },
  { id: 'analysis-multi', label: 'Multi-dimension' },
  { id: 'search-table', label: 'Search table' },
  { id: 'card-list', label: 'Card list' },
  { id: 'group-form', label: 'Group form' },
  { id: 'step-form', label: 'Step form' },
  { id: 'advanced-form', label: 'Advanced form' },
  { id: 'schema-form', label: 'Schema form' },
  { id: 'basic-detail', label: 'Basic detail' },
  { id: 'advanced-detail', label: 'Advanced detail' },
  { id: 'profile', label: 'Profile' },
  { id: 'user-info', label: 'User info' },
  { id: 'user-settings', label: 'User settings' },
  { id: 'result', label: 'Result' },
  { id: 'result-error', label: 'Result error' },
  { id: 'exception', label: 'Exception 403' },
  { id: 'exception-404', label: 'Exception 404' },
  { id: 'exception-500', label: 'Exception 500' },
] as const;

export type TemplateRouteId = (typeof templateRoutes)[number]['id'];
