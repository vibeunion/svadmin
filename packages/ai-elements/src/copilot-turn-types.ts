import type { ThoughtStepClockMap } from './copilot-rich-ux.js';
import type { ArtifactLifecycleStatusPill } from './openui-tool-stream-state.js';
import type { ThoughtChainNode } from './thought-chain.js';

export type CopilotFeedbackRating = 'like' | 'dislike' | 'default';

export interface CopilotTurnAttachment {
  readonly id: string;
  readonly name: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly contentPreview?: string;
  readonly imageDataUrl?: string;
}

export interface CopilotTurnBranchVersion {
  readonly branchId: string;
  readonly requestId: string;
  readonly prompt: string;
  text: string;
  displayMarkdown?: string;
  openUIProgram?: string | null;
  artifactStatusPill?: ArtifactLifecycleStatusPill;
  thoughtNodes?: readonly ThoughtChainNode[];
  thoughtClocks?: ThoughtStepClockMap;
  status: 'queued' | 'streaming' | 'complete' | 'error' | 'cancelled';
  feedback?: CopilotFeedbackRating;
}

export interface CopilotBranchedTurn {
  readonly id: string;
  readonly attachments: readonly CopilotTurnAttachment[];
  activeBranchIndex: number;
  branches: CopilotTurnBranchVersion[];
}
