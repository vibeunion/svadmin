import { zhCNCore } from './zh-CN-core.js';
import { zhCNWidgets } from './zh-CN-widgets.js';
import { zhCNWidgetsPro } from './zh-CN-widgets-pro.js';

export const zhCN: Record<string, string> = {
  ...zhCNCore,
  ...zhCNWidgets,
  ...zhCNWidgetsPro,
};
