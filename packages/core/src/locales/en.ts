import { enCore } from './en-core.js';
import { enWidgets } from './en-widgets.js';

export const en: Record<string, string> = {
  ...enCore,
  ...enWidgets,
};
