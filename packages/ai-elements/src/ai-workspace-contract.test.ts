import { describe, expect, it } from 'vitest';
import {
  AI_WORKSPACE_CAPABILITIES,
  AI_WORKSPACE_STABLE_CAPABILITIES,
} from './ai-workspace-contract';

describe('AI workspace contract', () => {
  it('keeps the AI workspace core loop explicit', () => {
    expect(AI_WORKSPACE_STABLE_CAPABILITIES.map(({ id }) => id)).toEqual([
      'welcome', 'suggestion', 'conversation', 'sender', 'streaming',
      'reasoning', 'model-comparison', 'tool-calling', 'approval', 'task-progress', 'command-bar', 'persistence',
    ]);
  });

  it('promotes long-running orchestrated task surfaces (Task/Plan/Queue/Checkpoint) to stable', () => {
    const cap = AI_WORKSPACE_CAPABILITIES.find(({ id }) => id === 'task-progress');
    expect(cap?.stage).toBe('stable');
    expect(cap?.localSurfaces).toContain('createAgentTaskOrchestrator');
  });

  it('requires every capability to name local surfaces and acceptance behavior', () => {
    for (const capability of AI_WORKSPACE_CAPABILITIES) {
      expect(capability.localSurfaces.length).toBeGreaterThan(0);
      expect(capability.acceptance.length).toBeGreaterThan(0);
    }
  });
});
