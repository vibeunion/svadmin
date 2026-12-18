import type { TObject } from 'typebox';
import type { AdminTool } from './admin-tool';
import {
  registerAdminToolAsWebMcp,
  registerWebMcpTool,
  type WebMcpToolDefinition,
} from './webmcp';

export interface UseAgentToolOptions {
  /** Reactive toggle controlling whether the tool(s) should currently be exposed on the page. */
  readonly enabled?: boolean | (() => boolean);
  readonly resource?: string;
  readonly component?: string;
}

function isTypeBoxAdminTool(
  candidate: WebMcpToolDefinition | AdminTool<TObject>,
): candidate is AdminTool<TObject> {
  return 'parameters' in candidate && !('inputSchema' in candidate);
}

/**
 * Declarative Svelte 5 hook for Level 3/4 custom workbenches to expose live
 * page tools to AI browser agents via WebMCP (`document.modelContext`) and
 * `window.__SVADMIN_AGENT__`, automatically cleaning up via `AbortController`
 * when the component unmounts or `enabled` becomes false.
 */
export function useAgentTool(
  toolsInput:
    | WebMcpToolDefinition
    | AdminTool<TObject>
    | readonly (WebMcpToolDefinition | AdminTool<TObject>)[],
  options: UseAgentToolOptions = {},
): void {
  $effect(() => {
    const isEnabled =
      typeof options.enabled === 'function'
        ? options.enabled()
        : (options.enabled ?? true);
    if (!isEnabled) return;

    const list = Array.isArray(toolsInput)
      ? toolsInput
      : [toolsInput as WebMcpToolDefinition | AdminTool<TObject>];
    const controller = new AbortController();

    for (const item of list) {
      if (isTypeBoxAdminTool(item)) {
        registerAdminToolAsWebMcp(item, {
          signal: controller.signal,
          ...(options.resource ? { resource: options.resource } : {}),
          ...(options.component ? { component: options.component } : {}),
        });
      } else {
        registerWebMcpTool(
          {
            ...item,
            ...(options.resource && !item.resource ? { resource: options.resource } : {}),
            ...(options.component && !item.component ? { component: options.component } : {}),
          },
          { signal: controller.signal },
        );
      }
    }

    return () => {
      controller.abort();
    };
  });
}
