/**
 * Horizon-14 mainline branching + streamed artifact extraction bridge.
 * Links CopilotPanel / ChatDialog turn arrays with the lossless conversation branch tree,
 * and converts fenced / OpenUI / standalone HTML blocks into versioned ArtifactWorkspace entries.
 */
import {
  createConversationBranchTree,
  forkTurnOnEdit,
  getActiveBranchTranscript,
  getBranchSiblingStatus,
  switchBranchSibling,
  type BranchSiblingStatus,
  type BranchSwitchDirection,
  type BranchTreeSeedTurn,
  type BranchTreeTurn,
  type ConversationBranchTree,
} from './bubble-branch-tree.js';
import { extractStreamedArtifactsFromTurns } from './copilot-artifact-extractor.js';
import type {
  CopilotBranchedTurn,
  CopilotTurnBranchVersion,
} from './copilot-turn-types.js';
import type { WorkspaceArtifactVersion } from './components/ArtifactWorkspace.svelte';
export { extractStreamedArtifactsFromTurns } from './copilot-artifact-extractor.js';

export interface CopilotBranchGenerationRequest {
  readonly turnId: string;
  readonly forkTurnId: string;
  readonly parentTurnId: string | null;
  readonly prompt: string;
  readonly branch: CopilotTurnBranchVersion;
  readonly turn: CopilotBranchedTurn;
  readonly turns: readonly CopilotBranchedTurn[];
}

export interface CopilotBranchForkOptions {
  readonly branchId?: string;
  readonly requestId?: string;
  readonly attachments?: CopilotBranchedTurn['attachments'];
  readonly status?: CopilotTurnBranchVersion['status'];
  readonly content?: string;
  readonly createdAt?: number;
}

export interface CopilotBranchForkResult {
  readonly turnId: string;
  readonly forkTurnId: string;
  readonly parentTurnId: string | null;
  readonly branch: CopilotTurnBranchVersion;
  readonly turn: CopilotBranchedTurn;
  readonly turns: readonly CopilotBranchedTurn[];
  readonly fork: BranchTreeTurn;
  readonly siblingStatus: BranchSiblingStatus;
}

export interface CopilotBranchSwitchResult {
  readonly turnId: string;
  readonly activeLeafId: string | null;
  readonly activeBranchIndex: number;
  readonly siblingStatus: BranchSiblingStatus;
  readonly turns: readonly CopilotBranchedTurn[];
}

export interface CopilotBranchArtifactControllerOptions {
  readonly onAssistantGenerate?: (request: CopilotBranchGenerationRequest) => void | Promise<void>;
  readonly now?: () => number;
  readonly turns?: readonly CopilotBranchedTurn[];
}

export interface CopilotBranchArtifactController {
  getTurns(): readonly CopilotBranchedTurn[];
  setTurns(turns: readonly CopilotBranchedTurn[]): void;
  getTree(): ConversationBranchTree;
  getBranchSiblingStatus(turnId: string): BranchSiblingStatus;
  getSiblingStatus(turnId: string): BranchSiblingStatus;
  getActiveTranscript(): readonly BranchTreeTurn[];
  forkTurnOnEdit(turnId: string, newPrompt: string, options?: CopilotBranchForkOptions): CopilotBranchForkResult;
  editTurnPrompt(turnId: string, newPrompt: string, options?: CopilotBranchForkOptions): CopilotBranchForkResult;
  switchBranchSibling(turnId: string, direction?: BranchSwitchDirection): CopilotBranchSwitchResult;
  switchSibling(turnId: string, direction?: BranchSwitchDirection): CopilotBranchSwitchResult;
  getArtifacts(): WorkspaceArtifactVersion[];
  extractArtifacts(): WorkspaceArtifactVersion[];
}

function activeBranch(turn: CopilotBranchedTurn): CopilotTurnBranchVersion | undefined {
  return turn.branches[Math.max(0, Math.min(turn.activeBranchIndex, Math.max(0, turn.branches.length - 1)))];
}

function buildSeeds(turns: readonly CopilotBranchedTurn[]): BranchTreeSeedTurn[] {
  const seeds: BranchTreeSeedTurn[] = [];
  let parentId: string | null = null;
  for (const turn of turns) {
    const branch = activeBranch(turn);
    if (!branch) continue;
    seeds.push({
      id: turn.id,
      parentId,
      prompt: branch.prompt,
      content: branch.displayMarkdown ?? branch.text,
      status: branch.status,
    });
    parentId = turn.id;
  }
  return seeds;
}

function syncTree(turns: readonly CopilotBranchedTurn[]): ConversationBranchTree {
  return createConversationBranchTree(buildSeeds(turns));
}

/** Creates a stateful bridge between Copilot turn arrays and the conversation branch tree. */
export function createCopilotBranchArtifactController(
  options: CopilotBranchArtifactControllerOptions = {},
): CopilotBranchArtifactController {
  const now = options.now ?? (() => Date.now());
  let turns: CopilotBranchedTurn[] = [...(options.turns ?? [])];
  let tree: ConversationBranchTree = syncTree(turns);
  let branchSeq = 0;
  let lastForkByTurn = new Map<string, string>();
  const siblingBranchIndex = new Map<string, number>();

  function recordBranchNode(turnId: string, nodeId: string, branchIndex: number): void {
    siblingBranchIndex.set(`${turnId}::${nodeId}`, branchIndex);
    if (nodeId !== turnId) lastForkByTurn.set(turnId, nodeId);
  }

  function indexExistingBranches(): void {
    for (const turn of turns) {
      turn.branches.forEach((_, index) => recordBranchNode(turn.id, index === turn.activeBranchIndex ? turn.id : `${turn.id}::legacy-${index}`, index));
    }
  }
  indexExistingBranches();

  function resolveBranchIndex(turn: CopilotBranchedTurn, siblingStatus: BranchSiblingStatus): number {
    const activeId = siblingStatus.branchIds[siblingStatus.currentIndex];
    if (!activeId) return turn.activeBranchIndex;
    if (activeId === turn.id) return 0;
    const mapped = siblingBranchIndex.get(`${turn.id}::${activeId}`);
    if (mapped !== undefined) return Math.min(mapped, Math.max(0, turn.branches.length - 1));
    const forkIds = [...lastForkByTurn.entries()].filter(([, value]) => value === activeId).map(([key]) => key);
    return forkIds.length > 0 ? Math.max(0, turn.branches.length - 1) : turn.activeBranchIndex;
  }

  function forkTurnOnEditInternal(
    turnId: string,
    newPrompt: string,
    forkOptions: CopilotBranchForkOptions = {},
  ): CopilotBranchForkResult {
    const originalTurn = turns.find((item) => item.id === turnId);
    if (!originalTurn) throw new Error(`Cannot fork unknown turn: ${turnId}`);
    const prompt = newPrompt.trim();
    if (!prompt) throw new Error('Edited prompt must not be empty');

    const siblingBefore = getBranchSiblingStatus(tree, turnId);
    const fork = forkTurnOnEdit(tree, turnId, prompt, {
      content: forkOptions.content ?? '',
      createdAt: forkOptions.createdAt ?? now(),
      status: forkOptions.status ?? 'streaming',
    });
    branchSeq += 1;
    const branchId = forkOptions.branchId ?? `${fork.id}-b${branchSeq}`;
    const requestId = forkOptions.requestId ?? branchId;
    const branch: CopilotTurnBranchVersion = {
      branchId,
      requestId,
      prompt,
      text: forkOptions.content ?? '',
      status: forkOptions.status ?? 'streaming',
    };
    const updatedTurn: CopilotBranchedTurn = {
      ...originalTurn,
      activeBranchIndex: originalTurn.branches.length,
      branches: [...originalTurn.branches, branch],
    };
    recordBranchNode(turnId, fork.id, updatedTurn.activeBranchIndex);
    turns = turns.map((item) => (item.id === turnId ? updatedTurn : item));
    const siblingStatus = getBranchSiblingStatus(tree, turnId);
    const result: CopilotBranchForkResult = {
      turnId,
      forkTurnId: fork.id,
      parentTurnId: fork.parentId,
      branch,
      turn: updatedTurn,
      turns,
      fork,
      siblingStatus,
    };
    void Promise.resolve(
      options.onAssistantGenerate?.({
        turnId,
        forkTurnId: fork.id,
        parentTurnId: fork.parentId,
        prompt,
        branch,
        turn: updatedTurn,
        turns,
      }),
    ).catch(() => undefined);
    void siblingBefore;
    return result;
  }

  function switchSiblingInternal(
    turnId: string,
    direction: BranchSwitchDirection = 'next',
  ): CopilotBranchSwitchResult {
    const activeLeafId = switchBranchSibling(tree, turnId, direction);
    const siblingStatus = getBranchSiblingStatus(tree, turnId);
    const targetTurn = turns.find((item) => item.id === turnId);
    let activeBranchIndex = targetTurn?.activeBranchIndex ?? 0;
    if (targetTurn) {
      activeBranchIndex = resolveBranchIndex(targetTurn, siblingStatus);
      if (activeBranchIndex !== targetTurn.activeBranchIndex) {
        turns = turns.map((item) => (item.id === turnId ? { ...item, activeBranchIndex } : item));
      }
    }
    return { turnId, activeLeafId, activeBranchIndex, siblingStatus, turns };
  }

  return {
    getTurns: () => turns,
    setTurns(nextTurns) {
      turns = [...nextTurns];
      tree = syncTree(turns);
      siblingBranchIndex.clear();
      lastForkByTurn = new Map();
      indexExistingBranches();
    },
    getTree: () => tree,
    getBranchSiblingStatus: (turnId) => getBranchSiblingStatus(tree, turnId),
    getSiblingStatus: (turnId) => getBranchSiblingStatus(tree, turnId),
    getActiveTranscript: () => getActiveBranchTranscript(tree),
    forkTurnOnEdit: forkTurnOnEditInternal,
    editTurnPrompt: forkTurnOnEditInternal,
    switchBranchSibling: switchSiblingInternal,
    switchSibling: switchSiblingInternal,
    getArtifacts: () => extractStreamedArtifactsFromTurns(turns),
    extractArtifacts: () => extractStreamedArtifactsFromTurns(turns),
  };
}

export const createCopilotBranchController = createCopilotBranchArtifactController;
export const createCopilotTurnBranchController = createCopilotBranchArtifactController;
