import { enCore } from './en-core.js';
import { enWidgets } from './en-widgets.js';
import { enWidgetsPro } from './en-widgets-pro.js';

export const en: Record<string, string> = {
  ...enCore,
  ...enWidgets,
  ...enWidgetsPro,
};
