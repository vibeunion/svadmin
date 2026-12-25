# SVAdmin Component Catalog Quick Reference

Total indexed components: **1251**

## ai-workspace (462)

| Component | Import Path | Key Props | Bindables | Anatomy Slots |
| --- | --- | --- | --- | --- |
| `Action` | `@svadmin/ai-elements` | `tooltip, label, size, variant, type, 'aria-describedby'` | `—` | `action` |
| `Actions` | `@svadmin/ai-elements` | `—` | `—` | `actions` |
| `AdminCopilotWidget` | `@svadmin/ui-enterprise` | `title, botName, placeholder, suggestedPrompts, defaultOpen, onapplyfilter` | `—` | `root` |
| `Agent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `AgentContent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `AgentHandoffCard` | `@svadmin/ai-elements` | `handoffId, title, protocol, status, sourceAgent, targetAgent` | `—` | `root, header, summary, hops, actions` |
| `AgentHeader` | `@svadmin/ai-elements` | `name, model` | `—` | `root` |
| `AgentInstructions` | `@svadmin/ai-elements` | `text, title` | `—` | `root` |
| `AgentOutput` | `@svadmin/ai-elements` | `schema, title` | `—` | `root` |
| `AgentSandboxExecutionCard` | `@svadmin/ai-elements` | `executionId, title, command, cwd, runtime, status` | `—` | `root, header, policy, metrics, output` |
| `AgentTool` | `@svadmin/ai-elements` | `tool, value, open, onopenchange` | `open` | `root` |
| `AgentTools` | `@svadmin/ai-elements` | `title` | `—` | `root` |
| `AIButton` | `@svadmin/ai-elements` | `tag` | `—` | `root` |
| `AICommandBar` | `@svadmin/ai-elements` | `open, placeholder, onnavigate` | `open` | `root` |
| `AIFileTree` | `@svadmin/ai-elements` | `nodes, paths, selectedPath, expandedPaths, defaultExpandAll, onSelect` | `selectedPath, expandedPaths` | `root, header, row, label, badge` |
| `AIProvider` | `@svadmin/ai-elements` | `locale, messages, classNames, styles, shortcuts, defaultVendor` | `—` | `root` |
| `Animated` | `@svadmin/ai-elements` | `sourceNode, targetNode, id, source, target, sourceX` | `—` | `root` |
| `Artifact` | `@svadmin/ai-elements` | `title, description, content, kind, language, url` | `open` | `artifact` |
| `ArtifactAction` | `@svadmin/ai-elements` | `label, tooltip, icon, size, variant, title` | `—` | `artifact-action` |
| `ArtifactActions` | `@svadmin/ai-elements` | `—` | `—` | `artifact-actions` |
| `ArtifactClose` | `@svadmin/ai-elements` | `label, size, variant, title, type` | `—` | `artifact-close` |
| `ArtifactContent` | `@svadmin/ai-elements` | `—` | `—` | `artifact-content` |
| `ArtifactDescription` | `@svadmin/ai-elements` | `—` | `—` | `artifact-description` |
| `ArtifactHeader` | `@svadmin/ai-elements` | `—` | `—` | `artifact-header` |
| `ArtifactTitle` | `@svadmin/ai-elements` | `—` | `—` | `artifact-title` |
| `ArtifactWorkspace` | `@svadmin/ai-elements` | `artifacts, activeArtifactId, activeVersion, onRollback, onDownload, tabs` | `activeArtifactId, activeVersion` | `root, header, content, preview` |
| `Attachment` | `@svadmin/ai-elements` | `data, onRemove, onremove` | `—` | `attachment` |
| `AttachmentEmpty` | `@svadmin/ai-elements` | `—` | `—` | `attachment-empty` |
| `AttachmentHoverCard` | `@svadmin/ai-elements` | `open, defaultOpen, openDelay, closeDelay, onopenchange` | `open` | `attachment-hover-card` |
| `AttachmentHoverCardContent` | `@svadmin/ai-elements` | `align` | `—` | `attachment-hover-card-content` |
| `AttachmentHoverCardTrigger` | `@svadmin/ai-elements` | `—` | `—` | `attachment-hover-card-trigger` |
| `AttachmentInfo` | `@svadmin/ai-elements` | `showMediaType` | `—` | `attachment-info` |
| `AttachmentPreview` | `@svadmin/ai-elements` | `—` | `—` | `attachment-preview` |
| `AttachmentRemove` | `@svadmin/ai-elements` | `label, onclick, type` | `—` | `attachment-remove` |
| `Attachments` | `@svadmin/ai-elements` | `items, overflow, maxCount, accept, showUploadTrigger, placeholder` | `—` | `root, list, item, trigger, empty` |
| `AttachmentsDropZone` | `@svadmin/ai-elements` | `accept, maxCount, maxSizeBytes, disabled, getDropContainer, onDropFiles` | `—` | `root, mask, title, hint` |
| `AudioPlayer` | `@svadmin/ai-elements` | `src, data, title, mimeType, preload, duration` | `currentTime, volume, playing, muted` | `audio-player` |
| `AudioPlayerControlBar` | `@svadmin/ai-elements` | `—` | `—` | `audio-player-control-bar` |
| `AudioPlayerDurationDisplay` | `@svadmin/ai-elements` | `—` | `—` | `audio-player-duration-display` |
| `AudioPlayerElement` | `@svadmin/ai-elements` | `src, data` | `—` | `audio-player-element` |
| `AudioPlayerMuteButton` | `@svadmin/ai-elements` | `onclick` | `—` | `audio-player-mute-button` |
| `AudioPlayerPlayButton` | `@svadmin/ai-elements` | `onclick` | `—` | `audio-player-play-button` |
| `AudioPlayerSeekBackwardButton` | `@svadmin/ai-elements` | `seekOffset, onclick` | `—` | `audio-player-seek-backward-button` |
| `AudioPlayerSeekForwardButton` | `@svadmin/ai-elements` | `seekOffset, onclick` | `—` | `audio-player-seek-forward-button` |
| `AudioPlayerTimeDisplay` | `@svadmin/ai-elements` | `—` | `—` | `audio-player-time-display` |
| `AudioPlayerTimeRange` | `@svadmin/ai-elements` | `oninput` | `—` | `audio-player-time-range` |
| `AudioPlayerVolumeRange` | `@svadmin/ai-elements` | `oninput` | `—` | `audio-player-volume-range` |
| `BrowserComputerUseCard` | `@svadmin/ai-elements` | `sessionId, title, engine, status, currentUrl, viewportLabel` | `—` | `root, header, summary, steps, actions` |
| `Bubble` | `@svadmin/ai-elements` | `editable, branchIndex, branchCount, onEditSubmit, onBranchChange, variant` | `editable, branchIndex` | `bubble-root, bubble-content, bubble-branch` |
| `BubbleDivider` | `@svadmin/ai-elements` | `label, timestamp, tone` | `—` | `bubble-divider` |
| `BubbleList` | `@svadmin/ai-elements` | `items, roles, autoScroll, stickThresholdPx, onEditSubmit, onSwitchBranch` | `—` | `root, viewport, item, loading, empty` |
| `BubbleSystem` | `@svadmin/ai-elements` | `content, icon, tone` | `—` | `bubble-system` |
| `Canvas` | `@svadmin/ai-elements` | `background, nodes, edges, viewport, deleteKey, fitView` | `nodes, edges, viewport` | `canvas` |
| `ChainOfThought` | `@svadmin/ai-elements` | `open, defaultOpen, onopenchange` | `open` | `root` |
| `ChainOfThoughtContent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `ChainOfThoughtHeader` | `@svadmin/ai-elements` | `onclick` | `—` | `root` |
| `ChainOfThoughtImage` | `@svadmin/ai-elements` | `caption` | `—` | `root` |
| `ChainOfThoughtSearchResult` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `ChainOfThoughtSearchResults` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `ChainOfThoughtStep` | `@svadmin/ai-elements` | `icon, label, description, status` | `—` | `root` |
| `ChatActionApprovalCard` | `@svadmin/ai-elements` | `approvalId, tool, description, input, editable, pending` | `—` | `root` |
| `ChatDialog` | `@svadmin/ai-elements` | `docked, defaultOpen, session, promptSlots, promptSlotValues, onPromptSlotChange` | `—` | `root` |
| `ChatDialogThreadBar` | `@svadmin/ai-elements` | `session, disabled` | `—` | `root` |
| `ChatRichTriggerMenu` | `@svadmin/ai-elements` | `trigger, slashItems, mentionItems, loading, activeIndex, onSelectSlash` | `—` | `root` |
| `Checkpoint` | `@svadmin/ai-elements` | `—` | `—` | `checkpoint` |
| `CheckpointTrigger` | `@svadmin/ai-elements` | `tooltip, variant, size, type, title` | `—` | `checkpoint-trigger` |
| `CitationVerificationCard` | `@svadmin/ai-elements` | `verificationId, title, subtitle, claims, defaultFilter, collapsible` | `—` | `root, header, summary, filters, claims` |
| `Code` | `@svadmin/ai-elements` | `code, lang, language, hideLines` | `—` | `root` |
| `CodeBlockActions` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CodeBlockContainer` | `@svadmin/ai-elements` | `language` | `—` | `root` |
| `CodeBlockContent` | `@svadmin/ai-elements` | `code, language, showLineNumbers, highlight` | `—` | `root` |
| `CodeBlockCopyButton` | `@svadmin/ai-elements` | `timeout, oncopy, onerror, disabled` | `—` | `root` |
| `CodeBlockFilename` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CodeBlockHeader` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CodeBlockLanguageSelector` | `@svadmin/ai-elements` | `value, defaultValue, open, onvaluechange, onopenchange` | `value, open` | `root` |
| `CodeBlockLanguageSelectorContent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CodeBlockLanguageSelectorItem` | `@svadmin/ai-elements` | `value, disabled` | `—` | `root` |
| `CodeBlockLanguageSelectorTrigger` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CodeBlockLanguageSelectorValue` | `@svadmin/ai-elements` | `placeholder` | `—` | `root` |
| `CodeBlockOverflow` | `@svadmin/ai-elements` | `collapsed, maxHeight, expandLabel, collapseLabel` | `collapsed` | `root` |
| `CodeBlockTitle` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `Commit` | `@svadmin/ai-elements` | `open, defaultOpen, onopenchange` | `open` | `commit-actions` |
| `CommitActions` | `@svadmin/ai-elements` | `—` | `—` | `commit-actions` |
| `CommitAuthor` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitAuthorAvatar` | `@svadmin/ai-elements` | `initials, src, alt` | `—` | `root` |
| `CommitContent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitCopyButton` | `@svadmin/ai-elements` | `hash, timeout, oncopy, onerror, disabled` | `—` | `root` |
| `CommitFile` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitFileAdditions` | `@svadmin/ai-elements` | `count` | `—` | `root` |
| `CommitFileChanges` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitFileDeletions` | `@svadmin/ai-elements` | `count` | `—` | `root` |
| `CommitFileInfo` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitFilePath` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitFiles` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitFileStatus` | `@svadmin/ai-elements` | `status` | `—` | `root` |
| `CommitHash` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitHeader` | `@svadmin/ai-elements` | `—` | `—` | `commit-actions` |
| `CommitInfo` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitMessage` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitMetadata` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitSeparator` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `CommitTimestamp` | `@svadmin/ai-elements` | `date, locale` | `—` | `root` |
| `Confirmation` | `@svadmin/ai-elements` | `title, description, status, state, approval, confirmLabel` | `—` | `confirmation` |
| `ConfirmationAccepted` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `ConfirmationAction` | `@svadmin/ai-elements` | `variant, type` | `—` | `confirmation-action` |
| `ConfirmationActions` | `@svadmin/ai-elements` | `—` | `—` | `confirmation-actions` |
| `ConfirmationCard` | `@svadmin/ai-elements` | `title, toolName, description, riskLevel, status, parameters` | `status` | `root, header, params, reason, actions` |
| `ConfirmationRejected` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `ConfirmationRequest` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `ConfirmationTitle` | `@svadmin/ai-elements` | `—` | `—` | `confirmation-title` |
| `Connection` | `@svadmin/ai-elements` | `fromX, fromY, toX, toY, sourceX, sourceY` | `—` | `connection` |
| `Context` | `@svadmin/ai-elements` | `used, limit, usedTokens, maxTokens, usage, modelId` | `open` | `context` |
| `ContextBudgetBar` | `@svadmin/ai-elements` | `snapshot, budgetInput, segments, title, compactLabel, defaultShowBreakdown` | `—` | `root, header, meter, breakdown, actions` |
| `ContextCacheMetricsCard` | `@svadmin/ai-elements` | `cacheKey, title, modelId, mode, cachedReadTokens, cacheWriteTokens` | `—` | `root, header, meter, summary, segments` |
| `ContextCacheUsage` | `@svadmin/ai-elements` | `—` | `—` | `context-cache-usage` |
| `ContextContent` | `@svadmin/ai-elements` | `—` | `—` | `context-content` |
| `ContextContentBody` | `@svadmin/ai-elements` | `—` | `—` | `context-content-body` |
| `ContextContentFooter` | `@svadmin/ai-elements` | `—` | `—` | `context-content-footer` |
| `ContextContentHeader` | `@svadmin/ai-elements` | `—` | `—` | `context-content-header` |
| `ContextInputUsage` | `@svadmin/ai-elements` | `—` | `—` | `context-input-usage` |
| `ContextOutputUsage` | `@svadmin/ai-elements` | `—` | `—` | `context-output-usage` |
| `ContextReasoningUsage` | `@svadmin/ai-elements` | `—` | `—` | `context-reasoning-usage` |
| `ContextTrigger` | `@svadmin/ai-elements` | `type, onclick` | `—` | `context-trigger` |
| `Controls` | `@svadmin/ai-elements` | `—` | `—` | `controls` |
| `Conversation` | `@svadmin/ai-elements` | `messages, isStreaming, bottomThresholdPx, 'aria-label'` | `—` | `conversation` |
| `ConversationBranchTree` | `@svadmin/ai-elements` | `createConversationBranchTree, messages, activeBranchId, addBranch, selectBranch, path` | `—` | `branch-tree` |
| `ConversationContent` | `@svadmin/ai-elements` | `virtual, items, estimatedItemHeightPx, overscan, getItemKey, role` | `—` | `conversation-content` |
| `ConversationDownload` | `@svadmin/ai-elements` | `messages, filename, formatMessage, ondownload, type, disabled` | `—` | `conversation-download` |
| `ConversationEmptyState` | `@svadmin/ai-elements` | `title, description` | `—` | `conversation-empty-state, conversation-empty-state-icon` |
| `ConversationScrollButton` | `@svadmin/ai-elements` | `onclick, type, 'aria-label'` | `—` | `conversation-scroll-button` |
| `CopilotConversationsDrawer` | `@svadmin/ai-elements` | `sessions, activeSessionId, groupBy, onSelectSession, onNewSession, onDeleteSession` | `—` | `root, search, group, row, actions` |
| `CopilotInlineSlotComposer` | `@svadmin/ai-elements` | `template, schemas, slotValues, segments, disabled, placeholder` | `segments` | `root` |
| `CopilotPanel` | `@svadmin/ai-elements` | `provider, fallbackProviders, session, promptSlots, approvalPolicy` | `open, input` | `root, thread, composer, approval` |
| `CopilotPromptPlaybook` | `@svadmin/ai-elements` | `groups, disabled, onSelectPrompt` | `—` | `root` |
| `CopilotReferenceDrawer` | `@svadmin/ai-elements` | `open, references, attachments, currentResource, selectedRecordId, onRemoveReference` | `open, activeKey` | `root` |
| `CopilotSkillBar` | `@svadmin/ai-elements` | `skills, activeSkillId, switches, switchValues, onSelectSkill, onToggleSwitch` | `—` | `root` |
| `CopilotSuggestionMenu` | `@svadmin/ai-elements` | `items, activeIndex, onSelect` | `—` | `root` |
| `CopilotTurnItem` | `@svadmin/ai-elements` | `turn, toolRenderers, enableStructuredToolCards, onCancelQueued, onPromoteQueued, onEditSubmit` | `—` | `root` |
| `createAIChatStore` | `@svadmin/ai-elements` | `provider, stream, fetch, vendor, pricingConfig, initialTurns` | `—` | `store` |
| `createAIConversationsStore` | `@svadmin/ai-elements` | `initialSessions, initialActiveSessionId, scopeKey, sessions, activeSessionId, activeSession` | `—` | `store` |
| `createAINotification` | `@svadmin/ai-elements` | `permission, requestPermission, open, close, closeAll, tag` | `—` | `notification` |
| `EnvironmentVariable` | `@svadmin/ai-elements` | `name, value` | `—` | `root` |
| `EnvironmentVariableCopyButton` | `@svadmin/ai-elements` | `timeout, copyFormat, oncopy, onerror, disabled` | `—` | `root` |
| `EnvironmentVariableGroup` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `EnvironmentVariableName` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `EnvironmentVariableRequired` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `EnvironmentVariables` | `@svadmin/ai-elements` | `showValues, defaultShowValues, onshowvalueschange` | `showValues` | `root` |
| `EnvironmentVariablesContent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `EnvironmentVariablesHeader` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `EnvironmentVariablesTitle` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `EnvironmentVariablesToggle` | `@svadmin/ai-elements` | `disabled` | `—` | `root` |
| `EnvironmentVariableValue` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `EvalScorecard` | `@svadmin/ai-elements` | `runId, title, candidateModel, baselineModel, sampleCount, dimensions` | `—` | `root, header, summary, dimensions, cases` |
| `ExecutionPlanCard` | `@svadmin/ai-elements` | `planId, title, subtitle, steps, collapsible, defaultExpanded` | `—` | `root, header, progress, list, step` |
| `FeedbackActions` | `@svadmin/ai-elements` | `copyText, rating, showRating, onRatingChange, onCopy, onRetry` | `rating, speaking` | `root, button, divider` |
| `FileCard` | `@svadmin/ai-elements` | `name, bytes, mimeType, url, previewContent, archiveEntries` | `—` | `root` |
| `FileTree` | `@svadmin/ai-elements` | `nodes, label, id, selectedId, expandedIds, expanded` | `selectedId, expandedIds` | `file-tree` |
| `FileTreeActions` | `@svadmin/ai-elements` | `—` | `—` | `file-tree-actions` |
| `FileTreeFile` | `@svadmin/ai-elements` | `path, name` | `—` | `file-tree-file` |
| `FileTreeFolder` | `@svadmin/ai-elements` | `path, name` | `—` | `file-tree-folder` |
| `FileTreeName` | `@svadmin/ai-elements` | `—` | `—` | `file-tree-name` |
| `GuardrailPolicyCard` | `@svadmin/ai-elements` | `policyId, title, subtitle, stage, rules, collapsible` | `—` | `root, header, summary, list, rule` |
| `InferenceMetricsBar` | `@svadmin/ai-elements` | `latencyMs, tokensPerSecond, inputTokens, outputTokens, modelId, cost` | `—` | `root, metric` |
| `InlineCitation` | `@svadmin/ai-elements` | `—` | `—` | `inline-citation` |
| `InlineCitationCard` | `@svadmin/ai-elements` | `open, defaultOpen, onopenchange` | `open` | `inline-citation-card` |
| `InlineCitationCardBody` | `@svadmin/ai-elements` | `—` | `—` | `inline-citation-card-body` |
| `InlineCitationCardTrigger` | `@svadmin/ai-elements` | `sources, onclick` | `—` | `inline-citation-card-trigger` |
| `InlineCitationCarousel` | `@svadmin/ai-elements` | `index, activeKey, activeIndex, onindexchange, onkeydown` | `index` | `inline-citation-carousel` |
| `InlineCitationCarouselContent` | `@svadmin/ai-elements` | `—` | `—` | `inline-citation-carousel-content` |
| `InlineCitationCarouselHeader` | `@svadmin/ai-elements` | `—` | `—` | `inline-citation-carousel-header` |
| `InlineCitationCarouselIndex` | `@svadmin/ai-elements` | `—` | `—` | `inline-citation-carousel-index` |
| `InlineCitationCarouselItem` | `@svadmin/ai-elements` | `—` | `—` | `inline-citation-carousel-item` |
| `InlineCitationCarouselNext` | `@svadmin/ai-elements` | `onclick` | `—` | `inline-citation-carousel-next` |
| `InlineCitationCarouselPrev` | `@svadmin/ai-elements` | `onclick` | `—` | `inline-citation-carousel-prev` |
| `InlineCitationQuote` | `@svadmin/ai-elements` | `—` | `—` | `inline-citation-quote` |
| `InlineCitationSource` | `@svadmin/ai-elements` | `title, url, description` | `—` | `inline-citation-source` |
| `InlineCitationText` | `@svadmin/ai-elements` | `—` | `—` | `inline-citation-text` |
| `InsightCard` | `@svadmin/ai-elements` | `context, title, autoFetch` | `—` | `root` |
| `JSXPreview` | `@svadmin/ai-elements` | `jsx, isStreaming, components, bindings, onerror` | `—` | `root` |
| `JSXPreviewContent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `JSXPreviewError` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `KnowledgeIngestionCard` | `@svadmin/ai-elements` | `jobId, title, collectionName, embeddingModel, dimensions, pipeline` | `—` | `root, header, summary, documents, actions` |
| `Loader` | `@svadmin/ai-elements` | `size, label` | `—` | `loader` |
| `McpServerStatusCard` | `@svadmin/ai-elements` | `title, subtitle, servers, collapsible, defaultExpanded, onReconnectServer` | `—` | `root, header, list, server, tools` |
| `MemoryContextCard` | `@svadmin/ai-elements` | `sessionId, title, subtitle, entries, defaultScope, collapsible` | `—` | `root, header, summary, scopes, items` |
| `MermaidCanvas` | `@svadmin/ai-elements` | `code, title, streaming, initialTab, minZoom, maxZoom` | `—` | `root` |
| `Message` | `@svadmin/ai-elements` | `from, classNames, styles, id` | `—` | `bubble-root` |
| `MessageAction` | `@svadmin/ai-elements` | `tooltip, label, size, variant, type, title` | `—` | `message-action` |
| `MessageActions` | `@svadmin/ai-elements` | `messageId, plainText, htmlContent, showFeedback, feedback, onFeedbackChange` | `feedback` | `message-actions, message-edit-fork-editor` |
| `MessageAttachment` | `@svadmin/ai-elements` | `data, onRemove` | `—` | `message-attachment` |
| `MessageAttachmentPreview` | `@svadmin/ai-elements` | `data` | `—` | `root` |
| `MessageAttachments` | `@svadmin/ai-elements` | `—` | `—` | `message-attachments` |
| `MessageAvatar` | `@svadmin/ai-elements` | `src, alt, fallback` | `—` | `root` |
| `MessageBranch` | `@svadmin/ai-elements` | `index, currentBranch, defaultBranch, total, onprevious, onnext` | `currentBranch` | `message-branch` |
| `MessageBranchContent` | `@svadmin/ai-elements` | `count` | `—` | `message-branch-content` |
| `MessageBranchNext` | `@svadmin/ai-elements` | `onclick, type, disabled` | `—` | `message-branch-next` |
| `MessageBranchPage` | `@svadmin/ai-elements` | `—` | `—` | `message-branch-page` |
| `MessageBranchPrevious` | `@svadmin/ai-elements` | `onclick, type, disabled` | `—` | `message-branch-previous` |
| `MessageBranchSelector` | `@svadmin/ai-elements` | `—` | `—` | `message-branch-selector` |
| `MessageContent` | `@svadmin/ai-elements` | `—` | `—` | `message-content` |
| `MessageResponse` | `@svadmin/ai-elements` | `streaming, isAnimating, content, text` | `—` | `root` |
| `MessageToolbar` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `MicSelector` | `@svadmin/ai-elements` | `value, defaultValue, open, defaultOpen, onvaluechange, onopenchange` | `value, open` | `root` |
| `MicSelectorContent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `MicSelectorEmpty` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `MicSelectorInput` | `@svadmin/ai-elements` | `value, placeholder` | `value` | `root` |
| `MicSelectorItem` | `@svadmin/ai-elements` | `value, disabled` | `—` | `root` |
| `MicSelectorLabel` | `@svadmin/ai-elements` | `device` | `—` | `root` |
| `MicSelectorList` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `MicSelectorTrigger` | `@svadmin/ai-elements` | `disabled, ariaLabel` | `—` | `root` |
| `MicSelectorValue` | `@svadmin/ai-elements` | `placeholder` | `—` | `root` |
| `ModelComparisonCard` | `@svadmin/ai-elements` | `title, description, results, winnerId, selectLabel, onSelect` | `—` | `model-comparison-card` |
| `ModelRoutingCard` | `@svadmin/ai-elements` | `requestId, title, subtitle, strategy, intentLabel, candidates` | `—` | `root, header, summary, routes, candidate` |
| `ModelSelector` | `@svadmin/ai-elements` | `options, selectedId, open, defaultOpen, placeholder, label` | `selectedId, open` | `model-selector` |
| `ModelSelectorContent` | `@svadmin/ai-elements` | `title` | `—` | `model-selector-backdrop, model-selector-content` |
| `ModelSelectorDialog` | `@svadmin/ai-elements` | `open, defaultOpen, onopenchange` | `open` | `root` |
| `ModelSelectorEmpty` | `@svadmin/ai-elements` | `—` | `—` | `model-selector-empty` |
| `ModelSelectorGroup` | `@svadmin/ai-elements` | `heading` | `—` | `model-selector-group` |
| `ModelSelectorInput` | `@svadmin/ai-elements` | `value, oninput, onkeydown, placeholder` | `value` | `model-selector-input` |
| `ModelSelectorItem` | `@svadmin/ai-elements` | `value, text, keywords, onclick, onselect, disabled` | `—` | `model-selector-item` |
| `ModelSelectorList` | `@svadmin/ai-elements` | `onkeydown` | `—` | `model-selector-list` |
| `ModelSelectorLogoGroup` | `@svadmin/ai-elements` | `—` | `—` | `model-selector-logo-group` |
| `ModelSelectorName` | `@svadmin/ai-elements` | `—` | `—` | `model-selector-name` |
| `ModelSelectorSeparator` | `@svadmin/ai-elements` | `—` | `—` | `model-selector-separator` |
| `ModelSelectorShortcut` | `@svadmin/ai-elements` | `—` | `—` | `model-selector-shortcut` |
| `ModelSelectorTrigger` | `@svadmin/ai-elements` | `onclick, type` | `—` | `model-selector-trigger` |
| `Node` | `@svadmin/ai-elements` | `handles, data, id, type` | `—` | `node` |
| `NodeAction` | `@svadmin/ai-elements` | `—` | `—` | `node-action` |
| `NodeContent` | `@svadmin/ai-elements` | `—` | `—` | `node-content` |
| `NodeDescription` | `@svadmin/ai-elements` | `—` | `—` | `node-description` |
| `NodeFooter` | `@svadmin/ai-elements` | `—` | `—` | `node-footer` |
| `NodeHeader` | `@svadmin/ai-elements` | `—` | `—` | `node-header` |
| `NodeTitle` | `@svadmin/ai-elements` | `—` | `—` | `node-title` |
| `OpenIn` | `@svadmin/ai-elements` | `query, open, onopenchange` | `open` | `root` |
| `OpenInChatGPT` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `OpenInClaude` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `OpenInContent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `OpenInCursor` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `OpenInItem` | `@svadmin/ai-elements` | `href, label, disabled` | `—` | `root` |
| `OpenInLabel` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `OpenInScira` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `OpenInSeparator` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `OpenInT3` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `OpenInTrigger` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `OpenInv0` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `PackageInfo` | `@svadmin/ai-elements` | `name, currentVersion, newVersion, changeType` | `—` | `root` |
| `PackageInfoChangeType` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `PackageInfoContent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `PackageInfoDependencies` | `@svadmin/ai-elements` | `title` | `—` | `root` |
| `PackageInfoDependency` | `@svadmin/ai-elements` | `name, version` | `—` | `root` |
| `PackageInfoDescription` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `PackageInfoHeader` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `PackageInfoName` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `PackageInfoVersion` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `Panel` | `@svadmin/ai-elements` | `position` | `—` | `panel` |
| `Persona` | `@svadmin/ai-elements` | `state, variant, onload, onloaderror, onready, onpause` | `—` | `root` |
| `Plan` | `@svadmin/ai-elements` | `steps, title, description, isStreaming, open, onstepclick` | `open` | `plan` |
| `PlanAction` | `@svadmin/ai-elements` | `—` | `—` | `plan-action` |
| `PlanContent` | `@svadmin/ai-elements` | `—` | `—` | `plan-content` |
| `PlanDescription` | `@svadmin/ai-elements` | `—` | `—` | `plan-description` |
| `PlanFooter` | `@svadmin/ai-elements` | `—` | `—` | `plan-footer` |
| `PlanHeader` | `@svadmin/ai-elements` | `—` | `—` | `plan-header` |
| `PlanTitle` | `@svadmin/ai-elements` | `—` | `—` | `plan-title` |
| `PlanTrigger` | `@svadmin/ai-elements` | `onclick, type` | `—` | `plan-trigger` |
| `PromptInput` | `@svadmin/ai-elements` | `value, attachments, accept, multiple, disabled, loading` | `value, attachments` | `prompt-input` |
| `PromptInputActionAddAttachments` | `@svadmin/ai-elements` | `label, accept, multiple, onclick` | `—` | `prompt-input-action-add-attachments` |
| `PromptInputActionAddScreenshot` | `@svadmin/ai-elements` | `label, onselect, onclick` | `—` | `prompt-input-action-add-screenshot` |
| `PromptInputActionMenu` | `@svadmin/ai-elements` | `open, defaultOpen, onopenchange, onkeydown` | `open` | `prompt-input-action-menu` |
| `PromptInputActionMenuContent` | `@svadmin/ai-elements` | `align` | `—` | `prompt-input-action-menu-content` |
| `PromptInputActionMenuItem` | `@svadmin/ai-elements` | `onselect, onclick` | `—` | `prompt-input-action-menu-item` |
| `PromptInputActionMenuTrigger` | `@svadmin/ai-elements` | `onclick` | `—` | `prompt-input-action-menu-trigger` |
| `PromptInputAttachment` | `@svadmin/ai-elements` | `data` | `—` | `prompt-input-attachment` |
| `PromptInputAttachmentImagePreview` | `@svadmin/ai-elements` | `data` | `—` | `root` |
| `PromptInputAttachments` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-attachments` |
| `PromptInputBody` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-body` |
| `PromptInputButton` | `@svadmin/ai-elements` | `tooltip, variant, size, type, title` | `—` | `prompt-input-button` |
| `PromptInputCommand` | `@svadmin/ai-elements` | `value, onvaluechange, onkeydown` | `value` | `prompt-input-command` |
| `PromptInputCommandEmpty` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-command-empty` |
| `PromptInputCommandGroup` | `@svadmin/ai-elements` | `heading` | `—` | `prompt-input-command-group` |
| `PromptInputCommandInput` | `@svadmin/ai-elements` | `value, placeholder, oninput` | `—` | `prompt-input-command-input` |
| `PromptInputCommandItem` | `@svadmin/ai-elements` | `value, disabled, onclick` | `—` | `prompt-input-command-item` |
| `PromptInputCommandList` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-command-list` |
| `PromptInputCommandSeparator` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-command-separator` |
| `PromptInputFooter` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-footer` |
| `PromptInputHeader` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-header` |
| `PromptInputHoverCard` | `@svadmin/ai-elements` | `open, defaultOpen, classNames, styles` | `open` | `prompt-input-hover-card` |
| `PromptInputHoverCardContent` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-hover-card-content` |
| `PromptInputHoverCardTrigger` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-hover-card-trigger` |
| `PromptInputProvider` | `@svadmin/ai-elements` | `initialInput` | `—` | `root` |
| `PromptInputSelect` | `@svadmin/ai-elements` | `value, defaultValue, open, defaultOpen, onvaluechange, onopenchange` | `value, open` | `prompt-input-select` |
| `PromptInputSelectContent` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-select-content` |
| `PromptInputSelectItem` | `@svadmin/ai-elements` | `value, onclick` | `—` | `prompt-input-select-item` |
| `PromptInputSelectTrigger` | `@svadmin/ai-elements` | `onclick` | `—` | `prompt-input-select-trigger` |
| `PromptInputSelectValue` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-select-value` |
| `PromptInputSpeechButton` | `@svadmin/ai-elements` | `ontranscriptionchange` | `—` | `root` |
| `PromptInputSubmit` | `@svadmin/ai-elements` | `status, onstop, onStop, onclick` | `—` | `prompt-input-submit` |
| `PromptInputTab` | `@svadmin/ai-elements` | `value, active` | `—` | `prompt-input-tab` |
| `PromptInputTabBody` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-tab-body` |
| `PromptInputTabItem` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-tab-item` |
| `PromptInputTabLabel` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-tab-label` |
| `PromptInputTabsList` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-tabs-list` |
| `PromptInputTextarea` | `@svadmin/ai-elements` | `value, name, placeholder, oninput, onkeydown, onpaste` | `—` | `prompt-input-textarea` |
| `PromptInputToolbar` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-toolbar` |
| `PromptInputTools` | `@svadmin/ai-elements` | `—` | `—` | `prompt-input-tools` |
| `Prompts` | `@svadmin/ai-elements` | `title, items, wrap, vertical, onItemClick, classNames` | `—` | `root, title, list, group, item` |
| `PromptSlotBar` | `@svadmin/ai-elements` | `slots, values, disabled, onchange` | `values` | `root` |
| `PromptVariableFormCard` | `@svadmin/ai-elements` | `templateId, title, subtitle, template, variables, initialValues` | `—` | `root, header, presets, variables, preview` |
| `QueryAiExplainer` | `@svadmin/ui-enterprise` | `queryText, contextName, explanation, loading, onexplain` | `—` | `root` |
| `Question` | `@svadmin/ai-elements` | `value, defaultValue, disabled, selectionMode, onsubmit, onvaluechange` | `value` | `root` |
| `QuestionActions` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `QuestionDescription` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `QuestionInput` | `@svadmin/ai-elements` | `disabled, oninput` | `—` | `root` |
| `QuestionOption` | `@svadmin/ai-elements` | `value, disabled, onclick` | `—` | `root` |
| `QuestionOptions` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `QuestionPrompt` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `QuestionSubmit` | `@svadmin/ai-elements` | `disabled` | `—` | `root` |
| `Queue` | `@svadmin/ai-elements` | `items, title, selectedId, emptyLabel, onselect, oncancel` | `selectedId` | `root` |
| `QueueItem` | `@svadmin/ai-elements` | `—` | `—` | `queue-item` |
| `QueueItemAction` | `@svadmin/ai-elements` | `label, type` | `—` | `queue-item-action` |
| `QueueItemActions` | `@svadmin/ai-elements` | `—` | `—` | `queue-item-actions` |
| `QueueItemAttachment` | `@svadmin/ai-elements` | `—` | `—` | `queue-item-attachment` |
| `QueueItemContent` | `@svadmin/ai-elements` | `completed` | `—` | `queue-item-content` |
| `QueueItemDescription` | `@svadmin/ai-elements` | `completed` | `—` | `queue-item-description` |
| `QueueItemFile` | `@svadmin/ai-elements` | `—` | `—` | `queue-item-file` |
| `QueueItemImage` | `@svadmin/ai-elements` | `src, alt, width, height` | `—` | `queue-item-image` |
| `QueueItemIndicator` | `@svadmin/ai-elements` | `completed` | `—` | `queue-item-indicator` |
| `QueueList` | `@svadmin/ai-elements` | `—` | `—` | `queue-list` |
| `QueueSection` | `@svadmin/ai-elements` | `open` | `open` | `queue-section` |
| `QueueSectionContent` | `@svadmin/ai-elements` | `—` | `—` | `queue-section-content` |
| `QueueSectionLabel` | `@svadmin/ai-elements` | `count, label` | `—` | `queue-section-label` |
| `QueueSectionTrigger` | `@svadmin/ai-elements` | `onclick, type` | `—` | `queue-section-trigger` |
| `Reasoning` | `@svadmin/ai-elements` | `text, streaming, isStreaming, open, defaultOpen, duration` | `open` | `reasoning` |
| `ReasoningContent` | `@svadmin/ai-elements` | `text` | `—` | `reasoning-content` |
| `ReasoningTrigger` | `@svadmin/ai-elements` | `getThinkingMessage, onclick, type` | `—` | `reasoning-trigger` |
| `Response` | `@svadmin/ai-elements` | `content, text, streaming, incremental, completeIncompleteSyntax, protectCurrencyMath` | `streamdown` | `root` |
| `RetrievalProvenanceCard` | `@svadmin/ai-elements` | `queryId, title, queryText, strategy, latencyMs, chunks` | `—` | `root, header, summary, filters, list` |
| `Sandbox` | `@svadmin/ai-elements` | `open, defaultOpen, onopenchange` | `open` | `root` |
| `SandboxContent` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `SandboxHeader` | `@svadmin/ai-elements` | `title, state, onclick` | `—` | `root` |
| `SandboxTabContent` | `@svadmin/ai-elements` | `value` | `—` | `root` |
| `SandboxTabs` | `@svadmin/ai-elements` | `value, defaultValue, onvaluechange, onValueChange` | `value` | `root` |
| `SandboxTabsBar` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `SandboxTabsList` | `@svadmin/ai-elements` | `—` | `—` | `root` |
| `SandboxTabsTrigger` | `@svadmin/ai-elements` | `value, disabled, onclick, onkeydown` | `—` | `root` |
| `SchemaDisplay` | `@svadmin/ai-elements` | `schema, method, path, description, parameters, requestBody` | `filter, open` | `schema-display` |
| `SchemaDisplayBody` | `@svadmin/ai-elements` | `—` | `—` | `schema-display-body` |
| `SchemaDisplayContent` | `@svadmin/ai-elements` | `—` | `—` | `schema-display-content` |
| `SchemaDisplayDescription` | `@svadmin/ai-elements` | `—` | `—` | `schema-display-description` |
| `SchemaDisplayExample` | `@svadmin/ai-elements` | `value` | `—` | `schema-display-example` |
| `SchemaDisplayHeader` | `@svadmin/ai-elements` | `—` | `—` | `schema-display-header` |
| `SchemaDisplayMethod` | `@svadmin/ai-elements` | `—` | `—` | `schema-display-method` |
| `SchemaDisplayParameter` | `@svadmin/ai-elements` | `name, type, required, description, location` | `—` | `schema-display-parameter` |
| `SchemaDisplayParameters` | `@svadmin/ai-elements` | `open` | `—` | `schema-display-parameters` |
| `SchemaDisplayPath` | `@svadmin/ai-elements` | `—` | `—` | `schema-display-path` |
| `SchemaDisplayProperty` | `@svadmin/ai-elements` | `depth, name, type, required, description, properties` | `—` | `schema-display-property` |
| `SchemaDisplayRequest` | `@svadmin/ai-elements` | `open` | `—` | `schema-display-request` |
| `SchemaDisplayResponse` | `@svadmin/ai-elements` | `open` | `—` | `schema-display-response` |
| `Sender` | `@svadmin/ai-elements` | `value, slotConfig, skill, onSkillRemove, allowSpeech, speechActive` | `value, headerOpen, speechActive` | `root, header, body, textarea, slots` |
| `SenderSwitch` | `@svadmin/ai-elements` | `checked, icon, checkedChildren, unCheckedChildren, disabled, label` | `checked` | `root, icon, label` |
| `Shimmer` | `@svadmin/ai-elements` | `text, as, duration, spread` | `—` | `shimmer` |
| `SmartSuggest` | `@svadmin/ai-elements` | `value, provider, context, placeholder, id, disabled` | `value` | `root` |
| `Snippet` | `@svadmin/ai-elements` | `code` | `—` | `snippet` |
| `SnippetAddon` | `@svadmin/ai-elements` | `align` | `—` | `snippet-addon` |
| `SnippetCopyButton` | `@svadmin/ai-elements` | `timeout, oncopy, onerror, type, title, disabled` | `—` | `snippet-copy-button` |
| `SnippetInput` | `@svadmin/ai-elements` | `ariaLabel` | `—` | `snippet-input` |
| `SnippetText` | `@svadmin/ai-elements` | `—` | `—` | `snippet-text` |
| `Source` | `@svadmin/ai-elements` | `href, title` | `—` | `source` |
| `Sources` | `@svadmin/ai-elements` | `sources, activeKey, open, title, onActiveKeyChange, onOpenChange` | `activeKey, open` | `sources, sources-content, source` |
| `SourcesContent` | `@svadmin/ai-elements` | `—` | `—` | `sources-content` |
| `SourcesTrigger` | `@svadmin/ai-elements` | `count, onclick, type` | `—` | `sources-trigger` |
| `SpeechInput` | `@svadmin/ai-elements` | `lang, disabled, ontranscriptionchange, onaudiorecorded, onstart, onend` | `—` | `root` |
| `StackTrace` | `@svadmin/ai-elements` | `trace, error, message, stack, frames, title` | `open` | `stack-trace` |
| `StackTraceActions` | `@svadmin/ai-elements` | `onclick, onkeydown` | `—` | `stack-trace-actions` |
| `StackTraceContent` | `@svadmin/ai-elements` | `maxHeight` | `—` | `stack-trace-content` |
| `StackTraceCopyButton` | `@svadmin/ai-elements` | `timeout, oncopy, onerror, onclick, onkeydown, disabled` | `—` | `stack-trace-copy-button` |
| `StackTraceError` | `@svadmin/ai-elements` | `—` | `—` | `stack-trace-error` |
| `StackTraceErrorMessage` | `@svadmin/ai-elements` | `—` | `—` | `stack-trace-error-message` |
| `StackTraceErrorType` | `@svadmin/ai-elements` | `—` | `—` | `stack-trace-error-type` |
| `StackTraceExpandButton` | `@svadmin/ai-elements` | `—` | `—` | `stack-trace-expand-button` |
| `StackTraceFrames` | `@svadmin/ai-elements` | `showInternalFrames` | `—` | `stack-trace-frames` |
| `StackTraceHeader` | `@svadmin/ai-elements` | `onclick, onkeydown, tabindex` | `—` | `stack-trace-header` |
| `StreamingMathTables` | `@svadmin/ai-elements` | `stabilizeStreamingMathAndTables, content, streaming, pendingPlaceholder` | `—` | `response` |
| `StructuredOutputValidatorCard` | `@svadmin/ai-elements` | `validationId, title, schemaName, format, status, totalFields` | `—` | `root, header, summary, issues, payload` |
| `SubagentTaskCard` | `@svadmin/ai-elements` | `title, subtitle, agents, layout, collapsible, defaultExpanded` | `—` | `root, header, progress, list, agent` |
| `Suggestion` | `@svadmin/ai-elements` | `items, open, query, activeTrigger, triggerChars, placement` | `open, query, activeTrigger` | `root, popup, breadcrumb, list, item` |
| `Suggestions` | `@svadmin/ai-elements` | `ariaLabel` | `—` | `suggestions` |
| `Task` | `@svadmin/ai-elements` | `id, title, description, status, progress, steps` | `open` | `task` |
| `TaskContent` | `@svadmin/ai-elements` | `—` | `—` | `task-content` |
| `TaskItem` | `@svadmin/ai-elements` | `completed` | `—` | `task-item` |
| `TaskItemFile` | `@svadmin/ai-elements` | `—` | `—` | `task-item-file` |
| `TaskTrigger` | `@svadmin/ai-elements` | `title, onclick, type` | `—` | `task-trigger` |
| `Temporary` | `@svadmin/ai-elements` | `id, sourceX, sourceY, targetX, targetY, sourcePosition` | `—` | `root` |
| `Terminal` | `@svadmin/ai-elements` | `lines, output, isStreaming, autoScroll, value, prompt` | `value` | `terminal` |
| `TerminalActions` | `@svadmin/ai-elements` | `—` | `—` | `terminal-actions` |
| `TerminalClearButton` | `@svadmin/ai-elements` | `—` | `—` | `terminal-clear-button` |
| `TerminalContent` | `@svadmin/ai-elements` | `maxHeight` | `—` | `terminal-content` |
| `TerminalCopyButton` | `@svadmin/ai-elements` | `timeout, oncopy, onerror, disabled` | `—` | `terminal-copy-button` |
| `TerminalHeader` | `@svadmin/ai-elements` | `—` | `—` | `terminal-header` |
| `TerminalStatus` | `@svadmin/ai-elements` | `—` | `—` | `terminal-status` |
| `TerminalTitle` | `@svadmin/ai-elements` | `—` | `—` | `terminal-title` |
| `Test` | `@svadmin/ai-elements` | `name, status, duration` | `—` | `test` |
| `TestDuration` | `@svadmin/ai-elements` | `—` | `—` | `test-duration` |
| `TestError` | `@svadmin/ai-elements` | `—` | `—` | `test-error` |
| `TestErrorMessage` | `@svadmin/ai-elements` | `—` | `—` | `test-error-message` |
| `TestErrorStack` | `@svadmin/ai-elements` | `—` | `—` | `test-error-stack` |
| `TestName` | `@svadmin/ai-elements` | `—` | `—` | `test-name` |
| `TestResults` | `@svadmin/ai-elements` | `results, summary, title, filter, open, onselect` | `filter, open` | `test-results` |
| `TestResultsContent` | `@svadmin/ai-elements` | `—` | `—` | `test-results-content` |
| `TestResultsDuration` | `@svadmin/ai-elements` | `—` | `—` | `test-results-duration` |
| `TestResultsHeader` | `@svadmin/ai-elements` | `—` | `—` | `test-results-header` |
| `TestResultsProgress` | `@svadmin/ai-elements` | `—` | `—` | `test-results-progress` |
| `TestResultsSummary` | `@svadmin/ai-elements` | `—` | `—` | `test-results-summary` |
| `TestStatus` | `@svadmin/ai-elements` | `—` | `—` | `test-status` |
| `TestSuite` | `@svadmin/ai-elements` | `name, status, open, defaultOpen, onopenchange` | `open` | `test-suite` |
| `TestSuiteContent` | `@svadmin/ai-elements` | `—` | `—` | `test-suite-content` |
| `TestSuiteName` | `@svadmin/ai-elements` | `onclick, type` | `—` | `test-suite-name` |
| `TestSuiteStats` | `@svadmin/ai-elements` | `passed, failed, skipped` | `—` | `test-suite-stats` |
| `ThinkBlock` | `@svadmin/ai-elements` | `content, streaming, expanded, defaultExpanded, durationMs, title` | `expanded` | `think-block, think-block-trigger, think-block-content` |
| `ThoughtChain` | `@svadmin/ai-elements` | `items, collapsible, destroyOnCollapse, liveTimer, defaultExpandedKeys, expandedKeys` | `expandedKeys` | `thought-chain-item, thought-chain-root, thought-chain-header` |
| `ThoughtToolResultCard` | `@svadmin/ai-elements` | `node, toolRenderers, locale, enableStructuredCards` | `—` | `root` |
| `TokensWithCost` | `@svadmin/ai-elements` | `tokens, costText` | `—` | `tokens-with-cost` |
| `Tool` | `@svadmin/ai-elements` | `part, name, input, output, errorText, state` | `open` | `tool` |
| `ToolApprovalBatchCard` | `@svadmin/ai-elements` | `batchId, title, subtitle, items, defaultSelectedIds, allowAuditNote` | `—` | `root, header, summary, toolbar, list` |
| `Toolbar` | `@svadmin/ai-elements` | `position` | `—` | `toolbar` |
| `ToolCallCard` | `@svadmin/ai-elements` | `callId, toolName, serverName, status, durationMs, arguments` | `—` | `root, header, badge, body, section` |
| `ToolContent` | `@svadmin/ai-elements` | `—` | `—` | `tool-content` |
| `ToolHeader` | `@svadmin/ai-elements` | `title, type, state, toolName` | `—` | `tool-header` |
| `ToolInput` | `@svadmin/ai-elements` | `input` | `—` | `tool-input` |
| `ToolOutput` | `@svadmin/ai-elements` | `output, errorText` | `—` | `tool-output` |
| `ToolStatusBadge` | `@svadmin/ai-elements` | `state` | `—` | `tool-status-badge` |
| `Transcription` | `@svadmin/ai-elements` | `segments, text, title, activeSegmentId, currentTime, search` | `activeSegmentId, currentTime, search` | `transcription` |
| `TranscriptionSegment` | `@svadmin/ai-elements` | `segment, index, onclick, type` | `—` | `transcription-segment` |
| `UnsavedChangesPrompt` | `@svadmin/ui` | `dirty, message` | `—` | `root` |
| `VendorChatStream` | `@svadmin/ai-elements` | `adaptVendorChatStream, vendor, sse, onDelta, onToolCall, onDone` | `—` | `stream` |
| `VoiceInput` | `@svadmin/ai-elements` | `onresult, onstart, onend, speechConfig, label` | `—` | `root` |
| `VoiceSelector` | `@svadmin/ai-elements` | `value, defaultValue, open, defaultOpen, onvaluechange, onopenchange` | `value, open` | `voice-selector` |
| `VoiceSelectorAccent` | `@svadmin/ai-elements` | `value` | `—` | `voice-selector-accent` |
| `VoiceSelectorAge` | `@svadmin/ai-elements` | `—` | `—` | `voice-selector-age` |
| `VoiceSelectorAttributes` | `@svadmin/ai-elements` | `—` | `—` | `voice-selector-attributes` |
| `VoiceSelectorBullet` | `@svadmin/ai-elements` | `—` | `—` | `voice-selector-bullet` |
| `VoiceSelectorContent` | `@svadmin/ai-elements` | `title` | `—` | `voice-selector-content` |
| `VoiceSelectorDescription` | `@svadmin/ai-elements` | `—` | `—` | `voice-selector-description` |
| `VoiceSelectorDialog` | `@svadmin/ai-elements` | `title` | `—` | `voice-selector-dialog` |
| `VoiceSelectorEmpty` | `@svadmin/ai-elements` | `—` | `—` | `voice-selector-empty` |
| `VoiceSelectorGender` | `@svadmin/ai-elements` | `value` | `—` | `voice-selector-gender` |
| `VoiceSelectorGroup` | `@svadmin/ai-elements` | `heading` | `—` | `voice-selector-group` |
| `VoiceSelectorInput` | `@svadmin/ai-elements` | `value, placeholder, oninput` | `—` | `voice-selector-input` |
| `VoiceSelectorItem` | `@svadmin/ai-elements` | `value, searchValue, disabled, onclick` | `—` | `voice-selector-item` |
| `VoiceSelectorList` | `@svadmin/ai-elements` | `—` | `—` | `voice-selector-list` |
| `VoiceSelectorName` | `@svadmin/ai-elements` | `—` | `—` | `voice-selector-name` |
| `VoiceSelectorPreview` | `@svadmin/ai-elements` | `playing, loading, onPlay, onplay, onclick` | `—` | `voice-selector-preview` |
| `VoiceSelectorSeparator` | `@svadmin/ai-elements` | `—` | `—` | `voice-selector-separator` |
| `VoiceSelectorShortcut` | `@svadmin/ai-elements` | `—` | `—` | `voice-selector-shortcut` |
| `VoiceSelectorTrigger` | `@svadmin/ai-elements` | `onclick` | `—` | `voice-selector-trigger` |
| `VoiceSessionTelemetryCard` | `@svadmin/ai-elements` | `sessionId, title, modelId, transport, state, rttMs` | `—` | `root, header, summary, turns, actions` |
| `WebPreview` | `@svadmin/ai-elements` | `url, defaultUrl, srcdoc, title, device, open` | `url, device, open` | `web-preview` |
| `WebPreviewBody` | `@svadmin/ai-elements` | `src, srcdoc, sandbox, title, onload` | `—` | `web-preview-body` |
| `WebPreviewConsole` | `@svadmin/ai-elements` | `logs` | `—` | `web-preview-console` |
| `WebPreviewNavigation` | `@svadmin/ai-elements` | `—` | `—` | `web-preview-navigation` |
| `WebPreviewNavigationButton` | `@svadmin/ai-elements` | `action, tooltip, onclick, disabled, type` | `—` | `web-preview-navigation-button` |
| `WebPreviewUrl` | `@svadmin/ai-elements` | `value, onnavigate, oninput, onkeydown` | `value` | `web-preview-url` |
| `Welcome` | `@svadmin/ai-elements` | `variant, icon, title, description, classNames, styles` | `—` | `root, icon, body, title, description` |

## data-display (401)

| Component | Import Path | Key Props | Bindables | Anatomy Slots |
| --- | --- | --- | --- | --- |
| `AbacPolicyMatrix` | `@svadmin/ui-enterprise` | `rules, title, description, onToggleRule, onAddRule, onDeleteRule` | `rules` | `root` |
| `AboutSettings` | `@svadmin/ui` | `version, headingLevel` | `—` | `root` |
| `Access` | `@svadmin/ui` | `accessible, access, accessAll, accessAny` | `—` | `root` |
| `AccessRevocationMatrix` | `@svadmin/ui-enterprise` | `employeeId, employeeName, systems, batchRevoking, onRevokeSingle, onRevokeBatch` | `—` | `root` |
| `AccountCenterTemplate` | `@svadmin/ui` | `title, description, profile, tags, articles, applications` | `tags, activeTab` | `root` |
| `ActionPalette` | `@svadmin/ui-enterprise` | `open, selectedRecords, actions, placeholder, onExecuteAction, onClose` | `open` | `root` |
| `ActivityFeed` | `@svadmin/ui` | `activities, title, emptyLabel, countLabel, onaddcomment, allowComment` | `—` | `root` |
| `ActivityTimeline` | `@svadmin/ui` | `activities, showAutoRefresh` | `—` | `root` |
| `AdminLockController` | `@svadmin/ui` | `locked, idleTimeoutMinutes, warningSeconds, user, onUnlock, onLock` | `locked` | `root` |
| `AdvancedDetailTemplate` | `@svadmin/ui` | `title, eyebrow, description, kpis, sections, fields` | `—` | `root` |
| `AdvancedProfileTemplate` | `@svadmin/ui` | `title, eyebrow, description, kpis, profileData, sections` | `—` | `root` |
| `AnalysisTemplate` | `@svadmin/ui` | `title, description, kpis, breakdownItems, recordItems, pageId` | `—` | `root` |
| `AnimatedCounter` | `@svadmin/ui` | `value, duration` | `—` | `root` |
| `AnnouncementBanner` | `@svadmin/ui-enterprise` | `message, items, tone, live, blocking, countdownTo` | `—` | `root` |
| `AnomalyBadge` | `@svadmin/ui` | `value, baseline, threshold, formatter, lowerIsBetter` | `—` | `root` |
| `ApiKeyList` | `@svadmin/ui` | `keys, state, stateTitle, stateDescription, retry, retryLabel` | `—` | `root` |
| `ApiPlayground` | `@svadmin/ui-enterprise` | `defaultMethod, defaultUrl, defaultHeaders, defaultBody, onrequest` | `—` | `root` |
| `ApiSettings` | `@svadmin/ui` | `—` | `—` | `root` |
| `App` | `@svadmin/ui` | `mountToast, mountNotification, messageConfig, notificationConfig` | `—` | `root` |
| `AppearanceSettings` | `@svadmin/ui` | `headingLevel` | `—` | `root` |
| `ApprovalActionCard` | `@svadmin/ui-enterprise` | `title, status, applicant, onapprove, onreject, ontransfer` | `—` | `root` |
| `ApprovalCenter` | `@svadmin/ui-enterprise` | `provider, requestContext, pageSize, title` | `—` | `root` |
| `ApprovalChainBuilder` | `@svadmin/ui-enterprise` | `nodes, title, description, onChange` | `—` | `root` |
| `ApprovalTimeline` | `@svadmin/ui-enterprise` | `steps, cardMode, current` | `—` | `root` |
| `AppShellPage` | `@svadmin/ui` | `width, scrollOwner, collapsed, mobileOpen, label, skipLabel` | `mobileOpen` | `app-shell-topbar, app-shell-mobile-toggle, app-shell-sidebar, app-shell-sidebar-footer, app-shell-scrim` |
| `AreaChart` | `@svadmin/charts` | `data, categories, series, config, height, strokeWidth` | `—` | `area-chart` |
| `AudioFeedbackProvider` | `@svadmin/ui-enterprise` | `defaultMuted, defaultVolume, showControls` | `—` | `root` |
| `AudioVisualInspector` | `@svadmin/ui-enterprise` | `media, waveformData, violations, maxScore, currentTime, isPlaying` | `currentTime` | `root` |
| `AuditLogViewer` | `@svadmin/ui` | `—` | `—` | `root` |
| `AuditSection` | `@svadmin/ui` | `title, description, eyebrow, accent, state, message` | `—` | `root` |
| `AuditSnapshotCapture` | `@svadmin/ui-enterprise` | `recordId, title, subtitle, operatorName, operatorId, tenantName` | `—` | `root` |
| `AuditTimeline` | `@svadmin/ui` | `items, emptyTitle, emptyDescription, state, stateTitle, stateDescription` | `—` | `root` |
| `AuditTrailInspector` | `@svadmin/ui-enterprise` | `events, isLoading, title, description, onRefresh, onExport` | `—` | `root` |
| `Authenticated` | `@svadmin/ui` | `redirectTo, appendCurrentPathToQuery` | `—` | `root` |
| `AuthPageShell` | `@svadmin/ui` | `brand, title, description, showAside` | `—` | `root` |
| `AutoSaveIndicator` | `@svadmin/ui` | `status, error` | `—` | `root` |
| `Avatar` | `@svadmin/ui` | `size, shape, color, fallback, classNames, styles` | `ref` | `avatar-trigger, avatar, avatar-fallback` |
| `AvatarField` | `@svadmin/ui` | `src, name, subtitle, status, size, shape` | `—` | `root` |
| `BackTop` | `@svadmin/ui` | `threshold, visibleHeight, target, label, classNames, styles` | `—` | `root` |
| `Badge` | `@svadmin/ui` | `ref, href, variant, size, count, overflowCount` | `ref` | `badge-status, badge-wrapper, badge-dot, badge-count, badge-standalone` |
| `BarChart` | `@svadmin/charts` | `data, categories, series, config, height, stacked` | `—` | `root` |
| `Barcode` | `@svadmin/ui` | `value, format, width, height, showText, text` | `—` | `root` |
| `BasicDetailTemplate` | `@svadmin/ui` | `title, eyebrow, description, fields, sections, summaryItems` | `—` | `root` |
| `BasicListTemplate` | `@svadmin/ui` | `title, description, kpis, listItems, rows, metas` | `—` | `root` |
| `BasicProfileTemplate` | `@svadmin/ui` | `title, eyebrow, description, profileData, fields, projectItems` | `—` | `root` |
| `BatchActionBar` | `@svadmin/ui` | `selectedCount, totalCount, selectedLabel, clearLabel, ariaLabel, pending` | `—` | `root` |
| `BidirectionalBarChart` | `@svadmin/charts` | `data, leftLabel, rightLabel, config, height, showLegend` | `—` | `root` |
| `BooleanField` | `@svadmin/ui` | `value, mode, trueIcon, falseIcon, trueLabel, falseLabel` | `—` | `root` |
| `BoxPlotChart` | `@svadmin/charts` | `data, series, config, height, width, horizontal` | `—` | `root` |
| `BubbleChart` | `@svadmin/charts` | `data, config, width, height, yScaleType, includeZero` | `—` | `root` |
| `BulletChart` | `@svadmin/charts` | `data, config, locale, dir, showTooltip, showLegend` | `—` | `root` |
| `Button` | `@svadmin/ui` | `variant, size, loading, loadingFixedWidth, iconPosition, shape` | `ref` | `button, button-restriction, button-restriction-description` |
| `ButtonGroup` | `@svadmin/ui` | `size, variant, direction, status, disabled, shape` | `—` | `root` |
| `Calendar` | `@svadmin/ui` | `value, defaultValue, events, locale, weekStartsOn, min` | `value, mode` | `root` |
| `CalendarHeatmapChart` | `@svadmin/charts` | `data, config, weeks, startDate, endDate, showEmptyDays` | `—` | `root` |
| `CanAccess` | `@svadmin/ui` | `resource, action, params, meta` | `—` | `root` |
| `CancelTaskButton` | `@svadmin/ui` | `taskId, taskProvider, onSuccess, onError, disabled, variant` | `—` | `root` |
| `CandlestickChart` | `@svadmin/charts` | `data, config, width, height, locale, dir` | `—` | `root` |
| `CannedResponsePicker` | `@svadmin/ui-enterprise` | `templates, contextVariables, onselect, compact` | `—` | `root` |
| `CanvasAnnotation` | `@svadmin/ui-enterprise` | `imageUrl, width, height, activeTool, strokeWidth, onchange` | `activeTool` | `root` |
| `CardListTemplate` | `@svadmin/ui` | `title, description, cards, onAddCard, addCardLabel, pageId` | `—` | `root` |
| `CatchAllNavigate` | `@svadmin/ui` | `—` | `—` | `root` |
| `Chart` | `@svadmin/charts` | `type, data, value, config, labelField, categoryField` | `—` | `root` |
| `ChartAnnotationOverlay` | `@svadmin/ui-enterprise` | `annotations, series, unit, activeId, showLines, title` | `activeId` | `root` |
| `ChartContainer` | `@svadmin/ui` | `id, title, description, config, state, message` | `brushRange` | `root` |
| `ChartInteractiveOverlay` | `@svadmin/charts` | `visible, x, y, containerWidth, containerHeight, title` | `—` | `root` |
| `ChartLegendContent` | `@svadmin/charts` | `payload, config, verticalAlign, position, nameKey, hideIcon` | `—` | `chart-legend-content` |
| `ChartTooltipContent` | `@svadmin/charts` | `active, payload, label, config, indicator, hideLabel` | `—` | `chart-tooltip-content` |
| `CheckableTag` | `@svadmin/ui` | `checked, disabled, size, onchange` | `checked` | `root` |
| `CheckCard` | `@svadmin/ui` | `checked, defaultChecked, value, disabled, loading, size` | `—` | `check-card-indicator, check-card-header, check-card-avatar, check-card-title, check-card-extra` |
| `CheckCardGroup` | `@svadmin/ui` | `value, defaultValue, multiple, options, columns, gutter` | `value` | `root` |
| `ChordChart` | `@svadmin/charts` | `nodes, links, size, showTooltip, showLegend, showExport` | `—` | `root` |
| `CloneButton` | `@svadmin/ui` | `resource, recordItemId, label, hideText, accessControl` | `—` | `root` |
| `ClusterTopologyGraph` | `@svadmin/ui-enterprise` | `nodes, edges, title, description, onNodeSelect, onRestartNode` | `—` | `root` |
| `CodeField` | `@svadmin/ui` | `value, language, copyable, title, copiedTitle, nullLabel` | `—` | `root` |
| `ComboboxField` | `@svadmin/ui` | `—` | `—` | `root` |
| `ComboChart` | `@svadmin/charts` | `categories, series, config, height, stacked, leftAxisTitle` | `—` | `root` |
| `Command` | `@svadmin/ui` | `ref, value, classNames, styles` | `ref, value` | `command` |
| `CommandPalette` | `@svadmin/ui` | `open, placeholder, standalone, onAskAI, items, onSearch` | `open` | `root` |
| `CommentThread` | `@svadmin/ui` | `comments, placeholder, submitText, emptyText, submitting, onsubmit` | `—` | `root` |
| `CompanyProfilePage` | `@svadmin/ui` | `—` | `—` | `root` |
| `ConfigErrorScreen` | `@svadmin/ui` | `title, missingVars, envTemplate` | `—` | `root` |
| `ConfigurationPage` | `@svadmin/ui` | `title, description, eyebrow, width` | `—` | `root` |
| `ContentModerationCenter` | `@svadmin/ui-enterprise` | `tickets, onApprove, onReject, onMaskPublish` | `—` | `root` |
| `ContractClauseDiffViewer` | `@svadmin/ui-enterprise` | `originalVersionLabel, proposedVersionLabel, clauses, viewMode, filter, selectedClauseId` | `viewMode, filter, selectedClauseId` | `root` |
| `ConversionFunnel` | `@svadmin/ui-enterprise` | `stages, title, description, showPercentages, showDropoff, bordered` | `—` | `root` |
| `CopyableText` | `@svadmin/ui` | `text, copyValue, tooltip, copiedTooltip, masked, maskVisibleLength` | `—` | `root` |
| `CopyButton` | `@svadmin/ui` | `value, description, label, copiedLabel, errorLabel, title` | `—` | `root` |
| `CopyField` | `@svadmin/ui` | `value, displayValue, masked, monospace, copyable, title` | `—` | `root` |
| `Countdown` | `@svadmin/ui` | `target, value, duration, format, start, title` | `—` | `root, label, value, suffix` |
| `CoverageMatrix` | `@svadmin/ui` | `columns, rows, caption, rowLabel, state, message` | `—` | `root` |
| `CreateButton` | `@svadmin/ui` | `resource, label, hideText, accessControl` | `—` | `root` |
| `CurrencyField` | `@svadmin/ui` | `value, currency, locale, precision, compact, symbol` | `—` | `root` |
| `DashboardPage` | `@svadmin/ui` | `title, description, eyebrow, pageId, headingLevel, secondaryWidth` | `—` | `root` |
| `DashboardView` | `@svadmin/ui` | `provider, dashboardId, requestContext, filters, timeRange, onDrillDown` | `—` | `root` |
| `DataFreshnessIndicator` | `@svadmin/ui-enterprise` | `lastUpdated, staleThresholdMs, pollInterval, loading, onintervalchange, onsyncnow` | `—` | `root` |
| `DataImportDropzone` | `@svadmin/ui-enterprise` | `acceptExtensions, maxSizeMb, templateUrl, templateName, resourceName, loading` | `—` | `root` |
| `DataImportPipeline` | `@svadmin/ui-enterprise` | `targetFields, validationRules, initialRows, title, onimport` | `—` | `root` |
| `DataLineageGraph` | `@svadmin/ui-enterprise` | `title, nodes, edges, selectedNodeId, onselectnode` | `—` | `root` |
| `DataMaskPolicyEngine` | `@svadmin/ui-enterprise` | `policies, availableRoles, title, onSavePolicies, onTestRule` | `—` | `root` |
| `DataPanel` | `@svadmin/ui` | `title, description, padding, headingLevel, collapsible, defaultOpen` | `open` | `data-panel-header, data-panel-summary, data-panel-body, data-panel-footer` |
| `DataRetentionPolicyEditor` | `@svadmin/ui-enterprise` | `policies, onSave, onRunManualArchive` | `—` | `root` |
| `DataScopeRuleEditor` | `@svadmin/ui-enterprise` | `roleName, resources, initialRules, onchange` | `—` | `root` |
| `DataScreenContainer` | `@svadmin/ui-enterprise` | `width, height, title, subtitle, showFullscreenButton, showTechBorders` | `—` | `root` |
| `DataState` | `@svadmin/ui` | `state, title, description, retry, retryLabel, loadingLabel` | `—` | `root` |
| `DateField` | `@svadmin/ui` | `value, locale, format, options, nullLabel` | `—` | `root` |
| `DecompositionTreeChart` | `@svadmin/charts` | `root, locale, dir, loading, error, emptyText` | `—` | `root` |
| `DeleteButton` | `@svadmin/ui` | `resource, recordItemId, label, hideText, accessControl, onSuccess` | `—` | `root` |
| `DescriptionList` | `@svadmin/ui` | `items, columns, editable, onSave, onEditStart, bordered` | `editingKey` | `root, item, label, value` |
| `DevframePanel` | `@svadmin/ui` | `—` | `—` | `root` |
| `DevTools` | `@svadmin/ui` | `docked, enabled` | `—` | `root` |
| `DigitRangeField` | `@svadmin/ui` | `value` | `—` | `root` |
| `DirectoryTree` | `@svadmin/ui` | `nodes, selectedKeys, expandedKeys, checkedKeys, searchValue, defaultExpandedKeys` | `selectedKeys, expandedKeys, checkedKeys, searchValue` | `root` |
| `DonutChart` | `@svadmin/charts` | `data, config, size, donut, showTooltip, showLegend` | `—` | `root` |
| `DualApprovalGate` | `@svadmin/ui-enterprise` | `open, actionId, actionTitle, actionDescription, actionPayload, requiredRole` | `open` | `root` |
| `DualAxesChart` | `@svadmin/charts` | `data, categories, barSeries, lineSeries, config, width` | `—` | `root` |
| `EditButton` | `@svadmin/ui` | `resource, recordItemId, label, hideText, accessControl` | `—` | `root` |
| `ElectronicSealInspector` | `@svadmin/ui-enterprise` | `seal, collapsible, defaultExpanded, onExportReport, onRevalidate` | `—` | `root` |
| `ElectronicSealStamp` | `@svadmin/ui-enterprise` | `companyName, sealTitle, serialNumber, type, dateText, size` | `—` | `root` |
| `EllipsisText` | `@svadmin/ui` | `text, maxLines, rows, expandable, defaultExpanded, expanded` | `—` | `root` |
| `EmailField` | `@svadmin/ui` | `value` | `—` | `root` |
| `EmployeeOffboardingAuditor` | `@svadmin/ui-enterprise` | `employee, items, signoffStatus, canSignoff, onItemStatusChange, onSignoff` | `—` | `root` |
| `EnvVariableEditor` | `@svadmin/ui-enterprise` | `environment, initialVariables, title, description, onSaveEnv` | `—` | `root` |
| `ErrorComponent` | `@svadmin/ui` | `error, title, description, retry` | `—` | `root` |
| `ErrorPage` | `@svadmin/ui` | `status, title, description` | `—` | `root` |
| `ErrorSummary` | `@svadmin/ui` | `errors, title, id, onfocusfield` | `—` | `root` |
| `EvidenceCard` | `@svadmin/ui` | `title, status, statusTone, description, source` | `—` | `root` |
| `ExcelExportButton` | `@svadmin/ui-enterprise` | `columns, dataSource, filename, format, disabled, variant` | `—` | `root` |
| `ExceptionTemplate` | `@svadmin/ui` | `status, title, subtitle, homeLabel, backLabel, onHome` | `—` | `root` |
| `ExportButton` | `@svadmin/ui` | `resource, label, hideText, accessControl, taskName, taskProvider` | `—` | `root` |
| `FacetChart` | `@svadmin/charts` | `data, type, columns, height, shareY, locale` | `—` | `root` |
| `FeatureFlagStudio` | `@svadmin/ui-enterprise` | `flags, registry, showSimulator, onChange, onKillSwitchTriggered` | `—` | `root` |
| `FeedbackNotice` | `@svadmin/ui` | `message, tone, priority` | `—` | `root` |
| `FieldMappingBuilder` | `@svadmin/ui-enterprise` | `sourceFields, targetFields, value, sourceSampleRows, onchange, disabled` | `—` | `root` |
| `FieldRenderer` | `@svadmin/ui` | `field, value, onchange, disabled, readonly, invalid` | `—` | `select` |
| `FileBrowser` | `@svadmin/ui` | `data, init, menuOptions, mode, icons, readonly` | `—` | `file-browser` |
| `FileField` | `@svadmin/ui` | `value, title` | `—` | `root` |
| `FileList` | `@svadmin/ui` | `files, state, stateTitle, stateDescription, emptyTitle, emptyDescription` | `—` | `root` |
| `FilterTagBar` | `@svadmin/ui` | `filters, storageKey, onremove, onclear, onapplypreset` | `—` | `root` |
| `FilterToolbar` | `@svadmin/ui` | `query, placeholder, clearLabel, advancedLabel, showSearch, activeFilterCount` | `query, advancedOpen` | `root` |
| `FloatButton` | `@svadmin/ui` | `label, description, href, target, position, shape` | `—` | `float-button-root, float-button-icon, float-button-text, float-button-badge, float-button-anchor` |
| `FloatButtonBackTop` | `@svadmin/ui` | `visibilityHeight, target, tooltip, duration, position, shape` | `—` | `root` |
| `FloatButtonGroup` | `@svadmin/ui` | `trigger, open, defaultOpen, shape, position, placement` | `open` | `root` |
| `FlowCanvas` | `@svadmin/flow` | `nodes, edges, nodeTypes, edgeTypes, fitView, minZoom` | `nodes, edges` | `root` |
| `FlowPalette` | `@svadmin/flow` | `items, locale, label, onitemdragstart, onitemselect` | `—` | `root` |
| `FooterToolbar` | `@svadmin/ui` | `fixed, errors, onErrorClick` | `—` | `root` |
| `ForgotPasswordPage` | `@svadmin/ui` | `title` | `—` | `root` |
| `FullScreenButton` | `@svadmin/ui` | `target, title, onchange` | `—` | `root` |
| `FunnelChart` | `@svadmin/charts` | `data, config, width, stageHeight, gap, showValue` | `—` | `root` |
| `GanttChart` | `@svadmin/ui-enterprise` | `tasks, totalDays, dayLabelPrefix, zoomScale, showControls, onselecttask` | `—` | `root` |
| `GatewayRouteEditor` | `@svadmin/ui-enterprise` | `route, title, subtitle, onsave, ontest, ondelete` | `—` | `root` |
| `GaugeChart` | `@svadmin/charts` | `value, min, max, unit, label, subtext` | `—` | `badge` |
| `GeoMapChart` | `@svadmin/charts` | `regions, points, map, features, geojson, projection` | `—` | `root` |
| `GeoScatterMap` | `@svadmin/ui-enterprise` | `title, subtitle, regions, metricLabel, selectedRegionId, showBubbles` | `—` | `root` |
| `GetStartedPage` | `@svadmin/ui` | `—` | `—` | `root` |
| `GlobalShortcuts` | `@svadmin/ui` | `open, shortcuts, enableBuiltins, onAction` | `open` | `root` |
| `GraphChart` | `@svadmin/charts` | `data, config, height, width, linkDistance, charge` | `—` | `root` |
| `HeatmapChart` | `@svadmin/charts` | `data, config, xLabels, yLabels, cellSize, gap` | `—` | `root` |
| `HighlightText` | `@svadmin/ui` | `text, query, keyword, keywords, tone, caseSensitive` | `—` | `highlight-text` |
| `HistogramChart` | `@svadmin/charts` | `values, bins, width, height, locale, dir` | `—` | `root` |
| `HmacSignatureCalculator` | `@svadmin/ui-enterprise` | `defaultSecret, defaultBody, algorithm` | `—` | `root` |
| `I18nLanguagePackEditor` | `@svadmin/ui-enterprise` | `targetLocale, initialEntries, title, onSavePatch` | `—` | `root` |
| `I18nStudio` | `@svadmin/ui-enterprise` | `dictionaries, sourceLocale, targetLocale, locales, allowLiveApply, onSave` | `—` | `root` |
| `Icon` | `@svadmin/ui` | `name, size, label` | `—` | `root` |
| `Image` | `@svadmin/ui` | `src, alt, title, description, width, height` | `—` | `image-overlay, image-actions` |
| `ImageCropper` | `@svadmin/ui` | `imageUrl, aspectRatio, zoom, rotation, offsetX, offsetY` | `aspectRatio, zoom, rotation, offsetX, offsetY` | `root` |
| `ImageField` | `@svadmin/ui` | `value, alt, title, width, height, previewable` | `—` | `root` |
| `ImagePreview` | `@svadmin/ui` | `src, alt, images, initialIndex, onIndexChange, hideTrigger` | `open` | `image-preview-watermark` |
| `ImagePreviewGroup` | `@svadmin/ui` | `images, open, current, onChange, scales, maskClosable` | `open` | `root` |
| `ImportButton` | `@svadmin/ui` | `resource, label, hideText, onFinish, mapData, accessControl` | `—` | `root` |
| `ImportDropzone` | `@svadmin/ui` | `accept, multiple, loading, status, onimport` | `—` | `root` |
| `ImportMembersPage` | `@svadmin/ui` | `resourceName` | `—` | `root` |
| `ImportPreviewValidator` | `@svadmin/ui-enterprise` | `columns, rows, errors, onrowchange, onremoverow, onsubmit` | `—` | `root` |
| `InfiniteList` | `@svadmin/ui` | `resource, pageSize, sorters, filters` | `—` | `root` |
| `InlineEdit` | `@svadmin/ui` | `resourceName, recordId, field, value, onSave` | `—` | `root` |
| `IntegrationCard` | `@svadmin/ui` | `integration, onconnect, actionLabel, disabled` | `—` | `root` |
| `IntegrationsSettings` | `@svadmin/ui` | `headingLevel, integrations, onConnectionChange` | `—` | `root` |
| `IpAccessRuleEditor` | `@svadmin/ui-enterprise` | `rules, mode, currentClientIp, resolveClientIp, busy, onChange` | `rules, busy` | `root` |
| `ItemList` | `@svadmin/ui` | `items, dataSource, resource, request, metas, bordered` | `grid, selectedKeys, expandedKeys` | `root` |
| `JsonField` | `@svadmin/ui` | `value` | `—` | `root` |
| `JsonViewer` | `@svadmin/ui` | `data, initialDepth, copyable, searchable, size, maxHeight` | `—` | `root` |
| `KanbanBoard` | `@svadmin/ui-enterprise` | `columns, cards, allowAddCard, oncardmove, canMoveCard, oncardmoveerror` | `cards` | `root` |
| `KeyboardShortcuts` | `@svadmin/ui` | `open` | `open` | `root` |
| `KpiCard` | `@svadmin/ui` | `title, value, prefix, suffix, subtitle, subtitleLines` | `—` | `kpi-card-header, kpi-card-title, kpi-card-value, kpi-card-sparkline, kpi-card-trend` |
| `Label` | `@svadmin/ui` | `ref` | `ref` | `label` |
| `LayerCandlestickChart` | `@svadmin/charts` | `id, data, xKey, bullishColor, bearishColor, theme` | `—` | `root` |
| `LayerDualAxesChart` | `@svadmin/charts` | `id, data, xKey, xAxisType, leftKey, rightKey` | `—` | `root` |
| `LayerFunnelChart` | `@svadmin/charts` | `id, data, sort, gap, config, theme` | `—` | `root` |
| `LayerGaugeChart` | `@svadmin/charts` | `id, value, min, max, unit, label` | `—` | `root` |
| `LayerHeatmapChart` | `@svadmin/charts` | `id, data, xLabels, yLabels, colorRange, config` | `—` | `root` |
| `LayerRadarChart` | `@svadmin/charts` | `id, data, xKey, seriesKeys, config, theme` | `—` | `root` |
| `LayerSankeyChart` | `@svadmin/charts` | `id, data, nodeAlign, nodeWidth, nodePadding, config` | `—` | `root` |
| `LayerScatterChart` | `@svadmin/charts` | `id, data, xKey, yKey, rKey, seriesKey` | `—` | `root` |
| `LayerTreemapChart` | `@svadmin/charts` | `id, data, tile, paddingInner, config, theme` | `—` | `root` |
| `LineChart` | `@svadmin/charts` | `data, categories, series, config, height, color` | `—` | `root` |
| `Link` | `@svadmin/ui` | `href, disabled, loading, status, hoverable, icon` | `—` | `link` |
| `LiquidChart` | `@svadmin/charts` | `percent, size, label, config, locale, dir` | `—` | `root` |
| `ListButton` | `@svadmin/ui` | `resource, hideText, label, onBeforeNavigate` | `—` | `root` |
| `ListFooter` | `@svadmin/ui` | `label, total, loadedCount, page, totalPages, rangeStart` | `—` | `root` |
| `ListItem` | `@svadmin/ui` | `actionLayout, hoverable, selected, density, disabled` | `—` | `root` |
| `ListItemMeta` | `@svadmin/ui` | `—` | `—` | `root` |
| `LiveIndicator` | `@svadmin/ui` | `status, resource, lastEvent, showDetails` | `—` | `root` |
| `LiveStreamLogViewer` | `@svadmin/ui-enterprise` | `title, logs, streaming, autoScroll, maxEntries, onclear` | `—` | `root` |
| `LoginPage` | `@svadmin/ui` | `title, onSuccess, socialProviders, defaultIdentifier, defaultPassword, loginHint` | `activeMode, rememberMe, selectedTenant` | `root` |
| `LoginTemplate` | `@svadmin/ui` | `layout, heroTheme, heroSlides, brandTitle, brandDescription, brandTagline` | `activeMode, rememberMe` | `root` |
| `MarimekkoChart` | `@svadmin/charts` | `data, height, locale, dir, showTooltip, showExport` | `—` | `root` |
| `MarkdownField` | `@svadmin/ui` | `value` | `—` | `root` |
| `Marquee` | `@svadmin/ui` | `text, duration, direction, vertical, repeat, pauseOnHover` | `—` | `marquee` |
| `Masonry` | `@svadmin/ui` | `items, columns, gutter, itemKey, estimateHeight, classNames` | `—` | `masonry-root, masonry-column, masonry-item` |
| `MasterDetailView` | `@svadmin/ui` | `items, selectedId, idKey, titleKey, subtitleKey, listWidth` | `selectedId` | `root` |
| `MediaAuthenticityAuditCard` | `@svadmin/ui-enterprise` | `data, onRecheck, onExportEvidence` | `—` | `root` |
| `MediaGallery` | `@svadmin/ui-enterprise` | `items, maxDisplay, gridCols, watermarkText, enableZoom, enableRotate` | `—` | `root` |
| `MediaPlayer` | `@svadmin/ui` | `src, media, poster, title, description, controls` | `—` | `media-player` |
| `MediaThumbnail` | `@svadmin/ui` | `src, alt, title, fileName, mimeType, size` | `—` | `media-thumbnail, media-thumbnail-error, media-thumbnail-document` |
| `MemberList` | `@svadmin/ui` | `members, state, stateTitle, stateDescription, emptyTitle, emptyDescription` | `—` | `root` |
| `MembersStarterPage` | `@svadmin/ui` | `memberProvider` | `—` | `root` |
| `MetricBlock` | `@svadmin/ui` | `label, value, detail, trend, trendTone, loading` | `—` | `root` |
| `MetricStrip` | `@svadmin/ui` | `items, columns, ariaLabel` | `—` | `root` |
| `MicroApp` | `@svadmin/ui/pro` | `entry, name, basename, sandbox, cssScope, props` | `—` | `root` |
| `MicroAppBridge` | `@svadmin/ui-enterprise` | `channel, allowedOrigins, appId` | `—` | `root` |
| `MicroAppFrame` | `@svadmin/ui-enterprise` | `src, title, allowedOrigins, height, autoResize, theme` | `—` | `root` |
| `MicroAppRouteSync` | `@svadmin/ui-enterprise` | `hostBaseUrl, queryKey, initialRoute, appName, title, description` | `—` | `root` |
| `MicroAppSandbox` | `@svadmin/ui-enterprise` | `src, appName, appId, token, theme, locale` | `—` | `root` |
| `MicroAppStateBusIndicator` | `@svadmin/ui-enterprise` | `channel, appId, title, description, onBroadcast` | `—` | `root` |
| `MockDataInterceptor` | `@svadmin/ui-enterprise` | `rules, isInterceptorActive, title, onToggleActive, onSaveRules, onTestMock` | `—` | `root` |
| `MonitorTemplate` | `@svadmin/ui` | `title, description, kpis, alertItems, activityItems, statusItems` | `—` | `root` |
| `MonthPicker` | `@svadmin/ui` | `value, values` | `value, values` | `root` |
| `MultiDimensionAnalysisTemplate` | `@svadmin/ui` | `title, description, kpis, dimensionItems, insightItems, dimensionLabels` | `activeDimension` | `root` |
| `NavigateToResource` | `@svadmin/ui` | `—` | `—` | `root` |
| `NetworkUserCard` | `@svadmin/ui` | `user, tags, metrics, verified, verifiedLabel, connected` | `—` | `root` |
| `NumberField` | `@svadmin/ui` | `value, locale, currency, unit, prefix, precision` | `—` | `root` |
| `NumberRoll` | `@svadmin/ui-enterprise` | `value, from, duration, decimals, separator, decimalSeparator` | `—` | `root` |
| `OfflineGuard` | `@svadmin/ui-enterprise` | `online, mode, message` | `—` | `root` |
| `OfflineSyncBanner` | `@svadmin/ui` | `isOnline, pendingMutations, autoSync, onsync, onretry` | `isOnline, pendingMutations` | `root` |
| `OmnibarCommandPalette` | `@svadmin/ui-enterprise` | `open, shortcutKey, placeholder, emptyText, items, recentItemIds` | `open` | `root` |
| `OrganizationGraph` | `@svadmin/charts` | `data, direction, collapsible, height, showTooltip, showExport` | `—` | `root` |
| `OrgChart` | `@svadmin/ui-enterprise` | `data, direction, enableZoomPan, enableExport, onnodeclick` | `—` | `root` |
| `OrgTreePicker` | `@svadmin/ui-enterprise` | `departments, members, selectedUserIds, multiple, maxCount, onchange` | `selectedUserIds` | `root` |
| `Overflow` | `@svadmin/ui` | `items, max, moreLabel` | `—` | `root` |
| `OverflowList` | `@svadmin/ui` | `items, maxVisible, collapseFrom, from, margin, min` | `—` | `root` |
| `PageSection` | `@svadmin/ui` | `title, description` | `—` | `root` |
| `PageToolbar` | `@svadmin/ui` | `classNames` | `—` | `root` |
| `ParallelChart` | `@svadmin/charts` | `data, dimensions, config, height, smooth, showLegend` | `—` | `root` |
| `PdfDocumentViewer` | `@svadmin/ui-enterprise` | `fileUrl, fileName, totalPages, currentPage, stamps, onpagechange` | `currentPage` | `root` |
| `PercentField` | `@svadmin/ui` | `value, precision, scale, showProgress, tone, nullLabel` | `—` | `root` |
| `PeriodComparisonCard` | `@svadmin/ui-enterprise` | `title, currentValue, previousValue, currentLabel, previousLabel, periodName` | `—` | `root` |
| `PermissionMatrix` | `@svadmin/ui` | `roles, resources, actions, isGranted, selectedRole, loading` | `selectedRole` | `root` |
| `PermissionSimulator` | `@svadmin/ui-enterprise` | `users, selectedUserId, title, description, onSimulate` | `selectedUserId` | `root` |
| `PhoneField` | `@svadmin/ui` | `value, href, showIcon, clickable, copyable, nullLabel` | `—` | `root` |
| `PictorialBarChart` | `@svadmin/charts` | `data, categories, series, config, symbol, symbolRepeat` | `—` | `root` |
| `PieChart` | `@svadmin/charts` | `data, config, size, donut, showTooltip, showLegend` | `—` | `root` |
| `PlanUsageQuotaBar` | `@svadmin/ui-enterprise` | `planName, planBadge, quotas, resetDateText, onupgrade` | `—` | `root` |
| `PresenceAvatarGroup` | `@svadmin/ui` | `users, maxVisible, maxCount, maxPopoverTrigger, shape, label` | `—` | `root` |
| `PricingCard` | `@svadmin/ui-enterprise` | `title, description, price, interval, badge, highlighted` | `—` | `root` |
| `PrintableBill` | `@svadmin/ui-enterprise` | `title, billNumber, date, companyName, companyAddress, customerName` | `—` | `root` |
| `PrintTemplateDesigner` | `@svadmin/ui-enterprise` | `config, sampleData, onSave, onPreview` | `—` | `root` |
| `ProCard` | `@svadmin/ui` | `tooltip, headerStyle, bodyStyle, bordered, headerBordered, hoverable` | `activeTabKey` | `procard-cover` |
| `ProCardGroup` | `@svadmin/ui` | `gutter, direction, split, ghost, bordered` | `—` | `root` |
| `ProCardTabPane` | `@svadmin/ui` | `tab, key, tabKey, active, disabled, closable` | `—` | `root` |
| `ProDescriptionDictValue` | `@svadmin/ui` | `dict, value, displayMode, fallback, ellipsis` | `—` | `root` |
| `ProDescriptions` | `@svadmin/ui/pro` | `columns, data, column, bordered, size` | `—` | `root, header, grid, item, label` |
| `ProDescriptionsItem` | `@svadmin/ui` | `itemKey, label, dataIndex, value, span, editable` | `—` | `root` |
| `ProField` | `@svadmin/ui` | `mode, valueType, valueEnum, options, text, value` | `value` | `root` |
| `ProfileCard` | `@svadmin/ui` | `variant, name, tagline, avatar, coverImage, location` | `—` | `root` |
| `ProfilePage` | `@svadmin/ui` | `headingLevel` | `—` | `root` |
| `ProfileTemplate` | `@svadmin/ui` | `title, description, profileData, summaryItems, activityItems, projectItems` | `—` | `root` |
| `ProfileVariantSections` | `@svadmin/ui` | `variant` | `—` | `root` |
| `ProjectCard` | `@svadmin/ui` | `project, progressLabel, statusLabel, onclick` | `—` | `root` |
| `PublicProfilePage` | `@svadmin/ui` | `variant, initialTab, columns, showSections` | `—` | `root` |
| `QRCode` | `@svadmin/ui` | `value, type, size, bordered, icon, image` | `—` | `qr-code, qr-code-download, qr-code-mask` |
| `QuarterPicker` | `@svadmin/ui` | `value, values` | `value, values` | `root` |
| `RadarChart` | `@svadmin/charts` | `indicators, series, config, size, levels, max` | `—` | `root` |
| `RadialBarChart` | `@svadmin/charts` | `data, config, size, locale, dir, showTooltip` | `—` | `root` |
| `RangePicker` | `@svadmin/ui` | `value` | `value` | `root` |
| `RatingField` | `@svadmin/ui` | `value, max, showValue, size, nullLabel` | `—` | `root` |
| `RealtimeMonitorView` | `@svadmin/ui-enterprise` | `title, description, liveStatus, metrics, streamResolution, bitrate` | `—` | `root` |
| `RefreshButton` | `@svadmin/ui` | `resource, label, hideText` | `—` | `root` |
| `RegisterPage` | `@svadmin/ui` | `title, onSuccess, resultPath, showPhone, showVerificationCode, showAgreement` | `—` | `root` |
| `RelationField` | `@svadmin/ui` | `value, resourceName, displayValue` | `—` | `root` |
| `RelationPicker` | `@svadmin/ui` | `resource, value, onchange, optionLabel, placeholder, title` | `—` | `root` |
| `ResizeBox` | `@svadmin/ui` | `width, height, minWidth, minHeight, maxWidth, maxHeight` | `width, height` | `resize-box-root, resize-box-content` |
| `resolveProgressiveDataPalette` | `@svadmin/charts` | `seriesCount, mode, cssVariables, rootElement, LIGHT_DATA_PALETTE_20, DARK_DATA_PALETTE_20` | `—` | `chart` |
| `ResourceAccessGuard` | `@svadmin/ui` | `resourceName, action, id, requireSourceRead` | `—` | `root` |
| `ResourceOverview` | `@svadmin/ui` | `title` | `—` | `root` |
| `RetryTaskButton` | `@svadmin/ui` | `taskId, taskProvider, onSuccess, onError, disabled, variant` | `—` | `root` |
| `Ribbon` | `@svadmin/ui` | `color, placement, ribbonClass` | `—` | `root` |
| `RichTextField` | `@svadmin/ui` | `value, maxLength` | `—` | `root` |
| `RingProgress` | `@svadmin/charts` | `percent, size, color, strokeWidth, loading, error` | `—` | `root` |
| `RolePermissionComparator` | `@svadmin/ui-enterprise` | `roleId, roleName, changes, title, description, onConfirmChanges` | `—` | `root` |
| `RolesSettings` | `@svadmin/ui` | `—` | `—` | `root` |
| `RoseChart` | `@svadmin/charts` | `data, config, size, innerRadius, showLegend, showTooltip` | `—` | `root` |
| `RouteAccessGuard` | `@svadmin/ui` | `resource, action, id, access, accessAll, accessAny` | `—` | `root` |
| `SankeyChart` | `@svadmin/ui-enterprise` | `nodes, links, title, height, onSelectNode` | `—` | `root` |
| `SaveButton` | `@svadmin/ui` | `loading, label, hideText, type` | `—` | `root` |
| `ScatterChart` | `@svadmin/charts` | `data, config, height, pointRadius, xLabel, yLabel` | `—` | `scatter-chart` |
| `ScheduledJobManager` | `@svadmin/ui-enterprise` | `jobs, title, description, onTriggerJob, onToggleJobStatus, onViewLogs` | `—` | `root` |
| `SchemaQuickFields` | `@svadmin/ui` | `fields, schema, values, onchange, disabled` | `—` | `root` |
| `SchemaVisualModeler` | `@svadmin/ui-enterprise` | `resourceName, initialFields, onSaveSchema` | `—` | `root` |
| `ScreenAntiLeakGuard` | `@svadmin/ui-enterprise` | `text, subtext, rotate, opacity, active, autoHeal` | `—` | `root` |
| `ScrollArea` | `@svadmin/ui` | `ref, viewportRef, viewportClass, classNames, styles, orientation` | `ref, viewportRef` | `scroll-area, scroll-area-viewport, scroll-area-scrollbar, scroll-area-thumb` |
| `SearchHighlightLabel` | `@svadmin/ui` | `text, query, highlightClass, caseSensitive, maxLength` | `—` | `root, highlight` |
| `SearchListTemplate` | `@svadmin/ui` | `title, description, mode, showModeTabs, tagOptions, selectedTags` | `mode, selectedTags, searchQuery` | `root` |
| `SecureDataExporter` | `@svadmin/ui-enterprise` | `data, columns, fileName, operatorId, operatorName, title` | `—` | `root` |
| `SecurityLogPage` | `@svadmin/ui` | `—` | `—` | `root` |
| `SecuritySettings` | `@svadmin/ui` | `headingLevel` | `—` | `root` |
| `SensitiveDataMask` | `@svadmin/ui-enterprise` | `value, type, maskPattern, allowUnmask, defaultMasked, allowCopy` | `—` | `root` |
| `SensitiveWordAuditor` | `@svadmin/ui-enterprise` | `words, onSaveWords` | `—` | `root` |
| `Separator` | `@svadmin/ui` | `ref, classNames, styles, "data-slot"` | `ref` | `root` |
| `ServiceDeskTicketCard` | `@svadmin/ui-enterprise` | `ticketId, title, description, priority, status, categoryTags` | `—` | `root` |
| `SessionTimeoutGuard` | `@svadmin/ui-enterprise` | `timeoutMinutes, warningSeconds, enabled, title, description, extendText` | `—` | `root` |
| `SettingsEnterprisePage` | `@svadmin/ui` | `—` | `—` | `root` |
| `SettingsGroup` | `@svadmin/ui` | `title, description, headingLevel, bodyClass, classNames` | `—` | `root` |
| `SettingsPage` | `@svadmin/ui` | `preferencesProvider, customSections` | `—` | `root` |
| `SettingsPlainPage` | `@svadmin/ui` | `preferencesProvider` | `—` | `root` |
| `ShiftScheduler` | `@svadmin/ui-enterprise` | `staffList, shiftTypes, assignments, startDate, maxWeeklyHours, maxConsecutiveDays` | `—` | `root` |
| `ShowButton` | `@svadmin/ui` | `resource, recordItemId, label, hideText, accessControl, onBeforeNavigate` | `—` | `root` |
| `SnapshotTimelineReplay` | `@svadmin/ui-enterprise` | `revisions, title, description, onApplyRollback` | `—` | `root` |
| `SplitGroup` | `@svadmin/ui` | `direction, panes, ratios, defaultRatios, cascade, lazy` | `ratios` | `root` |
| `SplitNavigationRail` | `@svadmin/ui` | `items, activeRootName, onSelectRoot, onSelectItem, label, collapsed` | `collapsed` | `root` |
| `SqlConsole` | `@svadmin/ui-enterprise` | `initialSql, title, description, templates, onExecuteQuery` | `—` | `root` |
| `SslCertificateMonitorCard` | `@svadmin/ui-enterprise` | `certificate, onTriggerAutoRenew, onRecheckChain` | `—` | `root` |
| `SsoConnectionStudio` | `@svadmin/ui-enterprise` | `connections, spEntityId, spAcsUrl, onSave, onDelete, onTest` | `—` | `root` |
| `Statistic` | `@svadmin/ui` | `value, precision, groupSeparator, separator, decimalSeparator, trend` | `—` | `root` |
| `StatisticCard` | `@svadmin/ui` | `tip, tooltip, value, prefix, suffix, precision` | `—` | `root` |
| `StatisticCardGroup` | `@svadmin/ui` | `title, direction, bordered, divided` | `—` | `root` |
| `StatisticTimer` | `@svadmin/ui` | `type, value, format, onfinish, onchange, onChange` | `—` | `root` |
| `StatsCard` | `@svadmin/ui` | `label, value, icon, trend, loading, color` | `—` | `root` |
| `StatusBadge` | `@svadmin/ui` | `status, label, classNames` | `—` | `root` |
| `StatusIllustration` | `@svadmin/ui` | `kind, size` | `—` | `root` |
| `StatusPill` | `@svadmin/ui` | `label, tone` | `—` | `root` |
| `StepWizard` | `@svadmin/ui` | `steps, currentStep, draft, direction, status, clickable` | `currentStep, draft` | `root` |
| `StockChart` | `@svadmin/charts` | `data, config, height, maPeriods, hollowBullish, showVolume` | `—` | `root` |
| `SunburstChart` | `@svadmin/charts` | `data, config, height, width, maxDepth, drillable` | `—` | `root` |
| `SvadminLogo` | `@svadmin/ui` | `size, onDark` | `—` | `root` |
| `SystemCapacityForecastCard` | `@svadmin/ui-enterprise` | `resourceName, currentUsage, hardLimit, unit, historicalPoints, estimatedDaysRemaining` | `—` | `root` |
| `SystemErrorState` | `@svadmin/ui` | `status, title, description` | `—` | `root` |
| `SystemHealthCheckDashboard` | `@svadmin/ui-enterprise` | `services, systemVersion, environment, title, onRunAllChecks, onCheckSingle` | `—` | `root` |
| `Tag` | `@svadmin/ui` | `color, variant, size, bordered, closable, checkable` | `visible, checked` | `root, icon, content, close` |
| `TagField` | `@svadmin/ui` | `value, colorMap, tone, variant, size, clickable` | `—` | `root` |
| `TaskCenter` | `@svadmin/ui-enterprise` | `open, tasks, title, description, emptyText, showTrigger` | `open` | `root` |
| `TaskDetails` | `@svadmin/ui` | `task, taskId, taskProvider, title, useProviderData, queryOptions` | `—` | `root` |
| `TaskList` | `@svadmin/ui` | `tasks, taskProvider, params, dlq, title, emptyText` | `—` | `root` |
| `TaskStatusBadge` | `@svadmin/ui` | `status, showIcon` | `—` | `root` |
| `TeamCard` | `@svadmin/ui` | `team, onjoin, onclick` | `—` | `root` |
| `TeamMembersPage` | `@svadmin/ui` | `memberProvider` | `—` | `root` |
| `TeamsShowcase` | `@svadmin/ui` | `teams` | `—` | `root` |
| `TemplatePageShell` | `@svadmin/ui` | `title, eyebrow, description, breadcrumbs, backIcon, onback` | `activeTab` | `root` |
| `TenantQuotasMatrix` | `@svadmin/ui-enterprise` | `tenantName, planName, quotas, title, onUpgradePlan, onRequestQuotaIncrease` | `—` | `root` |
| `Text` | `@svadmin/ui` | `type, text, editing` | `text, editing` | `root` |
| `Textarea` | `@svadmin/ui` | `status, size, variant, maxLength, count, showWordLimit` | `ref, value` | `textarea, textarea-wrapper, textarea-word-limit` |
| `TextDiffViewer` | `@svadmin/ui` | `oldText, newText, oldTitle, newTitle, viewMode, showHeader` | `—` | `root` |
| `TextField` | `@svadmin/ui` | `value, maxLength` | `—` | `root` |
| `ThemeDesignLabPanel` | `@svadmin/ui` | `brandColor, darkMode, compactMode, autoClampContrast, borderRadiusPx, fontSizePx` | `—` | `root` |
| `ThemedTitle` | `@svadmin/ui` | `collapsed, icon, text, wrapperStyles` | `—` | `root` |
| `ThemeProvider` | `@svadmin/ui` | `token, components, algorithm, themeConfig` | `—` | `root` |
| `ThemeStudio` | `@svadmin/ui` | `initialSeedColor, initialName, initialDensity, initialRadiusPx, initialNeutralTint, locale` | `—` | `root` |
| `TierFeatureComparison` | `@svadmin/ui-enterprise` | `tiers, groups, onselecttier` | `—` | `root` |
| `Timeline` | `@svadmin/ui` | `items, mode, dotType, labelPosition, lineType, reverse` | `—` | `root, item, dot, content, time` |
| `TimelineItemNode` | `@svadmin/ui` | `label, time, title, description, tone, active` | `—` | `timeline-item` |
| `TinyArea` | `@svadmin/charts` | `data, width, height, color, strokeWidth, loading` | `—` | `root` |
| `TinyColumn` | `@svadmin/charts` | `data, width, height, color, loading, error` | `—` | `root` |
| `TinyLine` | `@svadmin/charts` | `data, width, height, color, strokeWidth, loading` | `—` | `root` |
| `TinyProgress` | `@svadmin/charts` | `percent, width, height, color, trackColor, showLabel` | `—` | `root` |
| `TinySparkline` | `@svadmin/charts` | `variant, data, percent, width, height, color` | `—` | `root` |
| `TrafficTopologyInspector` | `@svadmin/ui-enterprise` | `nodes, edges, title, readonly, onToggleBypass, onSelectNode` | `—` | `root` |
| `Tree` | `@svadmin/ui` | `nodes, checkable, draggable, allowDrop, onDrop, moveTreeNode` | `expandedKeys, selectedKeys, checkedKeys` | `root, row, indent, switcher, item` |
| `TreemapChart` | `@svadmin/charts` | `data, config, height, width, padding, colors` | `—` | `root` |
| `TrendIndicator` | `@svadmin/ui` | `value, prevValue, direction, prefix, suffix, precision` | `—` | `root` |
| `TwoFactorAuthPage` | `@svadmin/ui` | `enrollmentProvider` | `—` | `root` |
| `TwoFactorStepper` | `@svadmin/ui` | `current, steps` | `—` | `root` |
| `Typography` | `@svadmin/ui` | `level, heading, text, type, bold, disabled` | `text` | `root` |
| `TypographyEllipsis` | `@svadmin/ui` | `rows, expandable, expanded, expandText, collapseText, cssEllipsis` | `expanded` | `root` |
| `TypographyParagraph` | `@svadmin/ui` | `text, type, bold, strong, italic, underline` | `text` | `root` |
| `TypographyText` | `@svadmin/ui` | `text, type, strong, bold, disabled, italic` | `text, editing` | `root` |
| `UnsavedChangesGuard` | `@svadmin/ui` | `isDirty, enabled, title, message, stayText, leaveText` | `—` | `root` |
| `UpdatePasswordPage` | `@svadmin/ui` | `title` | `—` | `root` |
| `UrlField` | `@svadmin/ui` | `value, label, target, maxDisplayLength, showIcon, nullLabel` | `—` | `root` |
| `UsageCard` | `@svadmin/ui-enterprise` | `title, tier, renewalDate, metrics, upgradeText, onupgrade` | `—` | `root` |
| `UserCardsNFTPage` | `@svadmin/ui` | `—` | `—` | `root` |
| `UserInfoTemplate` | `@svadmin/ui` | `title, description, profile, projectItems, newsItems, teamMembers` | `—` | `root` |
| `UserProfilePage` | `@svadmin/ui` | `—` | `—` | `root` |
| `UserSettingsTemplate` | `@svadmin/ui` | `title, description, profile, active, tabLabels, onCertificationSubmit` | `active` | `root` |
| `VennChart` | `@svadmin/charts` | `sets, height, showLabels, showLegend, showTooltip, showExport` | `—` | `root` |
| `VersionDiffViewer` | `@svadmin/ui` | `oldValue, newValue, oldTitle, newTitle, viewMode, fieldLabels` | `—` | `root` |
| `VideoPlayer` | `@svadmin/ui` | `src, poster, title, media, autoplay, muted` | `—` | `root` |
| `ViewModeToggle` | `@svadmin/ui` | `value, tableLabel, cardsLabel, disabled, onchange` | `value` | `root` |
| `ViolinChart` | `@svadmin/charts` | `data, height, locale, dir, showTooltip, showExport` | `—` | `root` |
| `VirtualList` | `@svadmin/ui` | `items, itemHeight, estimatedItemHeight, variableHeight, getEstimatedHeight, columns` | `—` | `root` |
| `WaterfallChart` | `@svadmin/charts` | `data, width, height, locale, dir, showLegend` | `—` | `root` |
| `WebhookSimulator` | `@svadmin/ui-enterprise` | `defaultEndpoint, events, ondeliver` | `—` | `root` |
| `WeekPicker` | `@svadmin/ui` | `value, values` | `value, values` | `root` |
| `WidgetContainer` | `@svadmin/ui-enterprise` | `title, description, lastUpdated, loading, empty, emptyText` | `—` | `root` |
| `WordCloudChart` | `@svadmin/charts` | `words, height, rotations, locale, dir, showTooltip` | `—` | `root` |
| `WorkflowDesigner` | `@svadmin/ui-enterprise` | `nodes, readonly, onnodeclick, onaddnode, ondeletenode, nodeTypes` | `—` | `root` |
| `WorkflowExecutionTracker` | `@svadmin/ui-enterprise` | `instanceId, flowName, steps` | `—` | `root` |
| `WorkflowGraphDesigner` | `@svadmin/ui-enterprise` | `initialNodes, readOnly, showMinimap, enableExport, onnodeschange, onselectnode` | `—` | `root` |
| `WorkflowNodeInspector` | `@svadmin/ui-enterprise` | `open, node, title, onSaveNode, onClose` | `open, node` | `root` |
| `WorkflowProcessCard` | `@svadmin/ui-enterprise` | `title, ticketNo, initiator, status, steps` | `—` | `root` |
| `WorkflowStepper` | `@svadmin/ui` | `steps, activeId, direction, title, showProgress, onSelect` | `activeId` | `root` |
| `WorkplaceTemplate` | `@svadmin/ui` | `title, eyebrow, description, kpis, projects, activities` | `—` | `root` |
| `YearPicker` | `@svadmin/ui` | `value, values` | `value, values` | `root` |

## data-table (48)

| Component | Import Path | Key Props | Bindables | Anatomy Slots |
| --- | --- | --- | --- | --- |
| `AutoTable` | `@svadmin/ui` | `resource, columns, virtual, editable, tree, summary` | `selectedRowKeys, pagination, columnsState` | `root, toolbar, header, headerCell, body` |
| `ColumnFilterBuilder` | `@svadmin/ui` | `open, fields, filters, logicalOperator, allowedOperators, allowedLogicalOperators` | `open, filters, logicalOperator` | `root` |
| `ColumnHeaderFilter` | `@svadmin/ui` | `field, currentValue, currentOperator, filterSearch, onapply, onclear` | `—` | `root` |
| `ColumnMappingTable` | `@svadmin/ui-enterprise` | `targetFields, sourceColumns, sampleData, initialMapping, onmappingchange` | `—` | `root` |
| `ColumnSettings` | `@svadmin/ui` | `columns, onchange, onreset, presets, storageKey, persistenceType` | `columns` | `root` |
| `ColumnVisibilityDrawer` | `@svadmin/ui` | `open, columns, presets, storageKey, persistenceType, title` | `open, columns` | `root` |
| `CursorListFooter` | `@svadmin/ui` | `label, page, loadedCount, hasPrevious, hasNext, loading` | `—` | `root` |
| `DashboardGridLayout` | `@svadmin/ui-enterprise` | `items, isEditable, title, description, onLayoutChange, onAddWidget` | `items, isEditable` | `root` |
| `DataTable` | `@svadmin/ui` | `columns, data, dataSource, rowKey, loading, bordered` | `—` | `data-table` |
| `DataTableShell` | `@svadmin/ui` | `title, count, caption, stickyActions` | `—` | `data-table-shell-header, data-table-shell-toolbar, data-table-shell-viewport, data-table-shell-footer` |
| `DecisionTable` | `@svadmin/ui-enterprise` | `title, columns, rules, hitPolicy, onchange` | `rules` | `root` |
| `DraggableGrid` | `@svadmin/ui` | `modules, onOrderSave, columns, gap` | `modules` | `root` |
| `DraggableRowTable` | `@svadmin/ui` | `columns, items, dataSource, rowKey, dragSortKey, selectable` | `items, selectedKeys` | `root` |
| `EditableTable` | `@svadmin/ui` | `columns, data, matrixPaste, editable, onChange, validateCell` | `data` | `root, table, cell` |
| `Grid` | `@svadmin/ui` | `columns, cols, collapsed, collapsedRows, minItemWidth, smColumns` | `—` | `root` |
| `GridCell` | `@svadmin/ui` | `span, rowSpan, offset, suffix` | `—` | `root` |
| `GroupedTable` | `@svadmin/ui` | `columns, rows, rowKey, caption, emptyText, striped` | `—` | `root` |
| `ListPagination` | `@svadmin/ui` | `page, current, defaultCurrent, totalPages, total, label` | `—` | `root` |
| `MasterSubTableDrawer` | `@svadmin/ui-enterprise` | `open, masterRecord, masterFields, subColumns, subItems, title` | `open, subItems` | `root` |
| `MetricGrid` | `@svadmin/ui` | `cols, gap, title, description, loading, skeletonCount` | `—` | `metric-grid-loading, metric-grid-empty, metric-grid-content` |
| `NetworkTable` | `@svadmin/ui` | `rows, columns, state, stateTitle, stateDescription, emptyTitle` | `—` | `root` |
| `PivotDrilldownModal` | `@svadmin/ui-enterprise` | `open, title, filters, columns, records, exportable` | `open` | `root` |
| `PivotExportButton` | `@svadmin/ui` | `query, scopeKey, taskName, taskProvider, idempotencyKey, initialTaskId` | `—` | `root` |
| `PivotMatrix` | `@svadmin/ui-enterprise` | `data, rowDimensions, colDimensions, measures, showRowTotals, showColTotals` | `—` | `root` |
| `PivotTable` | `@svadmin/ui-enterprise` | `data, rowField, rowFields, rowLabel, columnField, columnLabel` | `—` | `root` |
| `PricingTable` | `@svadmin/ui-enterprise` | `plans, cycle, yearlyDiscountBadge, comparisonGroups, onselectplan` | `cycle` | `root` |
| `ProjectsGrid` | `@svadmin/ui` | `columns, projects` | `—` | `root` |
| `ResizableGrid` | `@svadmin/ui` | `items, cols, rowHeight, gap, minW, minH` | `items` | `resizable-grid` |
| `RowActions` | `@svadmin/ui` | `actions, maxVisible, moreLabel, ref, onkeydown` | `ref` | `dropdown-menu-content, dropdown-menu-trigger, row-actions` |
| `ScrollableTable` | `@svadmin/ui` | `scrollMode, scrollbarPlacement` | `—` | `table-container` |
| `SearchTableTemplate` | `@svadmin/ui` | `title, description, kpis, columns, rows, filterItems` | `filterValues, selectedRowKeys` | `root` |
| `SecurityEventTable` | `@svadmin/ui` | `events, state, stateTitle, stateDescription, emptyTitle, emptyDescription` | `—` | `root` |
| `ServerStatusGrid` | `@svadmin/ui-enterprise` | `title, nodes, onselectnode` | `—` | `root` |
| `SkeletonTable` | `@svadmin/ui` | `rows, columns, showHeader, active, animation, ref` | `ref` | `skeleton-table, skeleton-table-header, skeleton-table-row` |
| `SpreadsheetView` | `@svadmin/ui-enterprise` | `sheets, activeSheetId, scopeKey, readonly, onchange, onexport` | `sheets, activeSheetId` | `root` |
| `SvarDataGrid` | `@svadmin/ui` | `columns, data, virtualColumns, frozenLeft, frozenRight, editable` | `selection` | `root, viewport, header, cell` |
| `TableAggregationFooter` | `@svadmin/ui-enterprise` | `columns, pageRows, selectedRows, overallTotal, titleColumnKey, title` | `—` | `root` |
| `TableClipboardManager` | `@svadmin/ui-enterprise` | `columns, selectedRows, onPasteConfirmed, onUndo` | `—` | `root` |
| `TableDropdown` | `@svadmin/ui` | `menus, triggerLabel, ariaLabel, disabled, align, onSelect` | `—` | `root` |
| `TableDualSummaryFooter` | `@svadmin/ui` | `columns, data, serverSummaryRow, summaryRow, loading, formatter` | `—` | `root, row, cell` |
| `TableSavedViewsBar` | `@svadmin/ui` | `views, activeViewId, onSelectView, onSaveView, onDeleteView, persistenceKey` | `activeViewId` | `root, view, actions` |
| `TableSummary` | `@svadmin/ui` | `columns, data, aggregations, title, titleColumnKey, prefix` | `—` | `root` |
| `TableToolbar` | `@svadmin/ui` | `title, description, columns, density, loading, storageKey` | `columns, density, lightFilterValues` | `root` |
| `TableTransfer` | `@svadmin/ui` | `dataSource, targetKeys, defaultTargetKeys, titles, columns, leftColumns` | `targetKeys` | `root` |
| `TeamCrewTablePage` | `@svadmin/ui` | `—` | `—` | `root` |
| `TreeTable` | `@svadmin/ui` | `data, columns, primaryKey, childrenKey, selectable, selectedKeys` | `selectedKeys, filterText, sort, page` | `root` |
| `VirtualCardGrid` | `@svadmin/ui-enterprise` | `items, columns, cardHeight, selectedIds, multiSelect, overscan` | `selectedIds` | `root` |
| `VirtualTable` | `@svadmin/ui` | `items, columns, itemHeight, rowHeight, height, overscan` | `selectedKeys, sort, expandedRowKeys` | `root` |

## form-input (123)

| Component | Import Path | Key Props | Bindables | Anatomy Slots |
| --- | --- | --- | --- | --- |
| `AdvancedFormTemplate` | `@svadmin/ui` | `title, description, groups, values, summaryItems, activityItems` | `values` | `root` |
| `AppListSwitcher` | `@svadmin/ui` | `appList, title, onNavigate` | `—` | `root` |
| `AutoComplete` | `@svadmin/ui` | `value, options, status, allowClear, filterOption, onSelect` | `value, open` | `root, input, popup, option, clear` |
| `BasicFormTemplate` | `@svadmin/ui` | `title, description, fields, values, onsubmit, oncancel` | `values` | `root` |
| `BubbleMenu` | `@svadmin/editor` | `editor` | `—` | `root` |
| `Cascader` | `@svadmin/ui` | `options, multiple, checkStrategy, loadData, searchable, virtual` | `value, open` | `root, trigger, panel, column, option` |
| `CascaderPanel` | `@svadmin/ui` | `id, options, data, value, defaultValue, activePath` | `value, activePath, searchTerm, panelRef` | `cascader-panel` |
| `Checkbox` | `@svadmin/ui` | `ref, checked, defaultChecked, indeterminate, defaultIndeterminate, value` | `ref, checked, indeterminate` | `checkbox, checkbox-indicator` |
| `CheckboxGroup` | `@svadmin/ui` | `options, value, name, legend, ariaLabel, direction` | `value` | `root` |
| `ColorPicker` | `@svadmin/ui` | `value, defaultValue, name, id, size, variant` | `value, format, mode, open` | `color-picker-presets` |
| `CronExpressionBuilder` | `@svadmin/ui-enterprise` | `value, showPreview, presets, onchange` | `value` | `root` |
| `DatePicker` | `@svadmin/ui` | `value, values, multiple, defaultValue, maxTagCount, maxTagPlaceholder` | `value, values` | `root` |
| `DateRangeField` | `@svadmin/ui` | `value, startDate, endDate, separator, locale, format` | `—` | `root` |
| `DateRangeInput` | `@svadmin/ui` | `panel, showTime, showSecond, picker, format, allowEmpty` | `value` | `root` |
| `DateRangePicker` | `@svadmin/ui` | `value, onchange, onChange` | `value` | `root` |
| `DateTimeInput` | `@svadmin/ui` | `value, mode, min, max, minInstant, maxInstant` | `value` | `root` |
| `DateTimePicker` | `@svadmin/ui` | `value, defaultValue, panel, showSecond, hourStep, minuteStep` | `value` | `root` |
| `DateTimeRangePicker` | `@svadmin/ui` | `value, showTime` | `value` | `root` |
| `DigitRangeInput` | `@svadmin/ui` | `value, id, name, min, max, step` | `value` | `digit-range-min, digit-range-max` |
| `DynamicFormList` | `@svadmin/ui` | `name, items, label, description, rules, required` | `items` | `root` |
| `Editor` | `@svadmin/editor` | `value, placeholder, editable, autofocus, maxLength, showToolbar` | `value` | `root` |
| `FileUpload` | `@svadmin/ui` | `accept, multiple, maxSize, crop, cropAspectRatio, beforeUpload` | `fileList` | `root, list, item, progress` |
| `FilterBuilder` | `@svadmin/ui` | `fields, filters, logicalOperator, allowedOperators, fieldOperators, allowedLogicalOperators` | `filters, logicalOperator` | `root` |
| `FloatingMenu` | `@svadmin/editor` | `editor` | `—` | `root` |
| `Form` | `@svadmin/ui` | `name, form, model, initialValues, rules, layout` | `model` | `root` |
| `FormDependency` | `@svadmin/ui` | `name, values, clearOnChange, onClearFields, loadOptions, debounce` | `—` | `root` |
| `FormDirtyDiffModal` | `@svadmin/ui` | `open, id, title, changes, locale, confirmLoading` | `open` | `root` |
| `FormItem` | `@svadmin/ui` | `field, name, label, rules, required, dependencies` | `—` | `root, label, control, error, help` |
| `FormList` | `@svadmin/ui` | `items, value` | `items, value` | `root` |
| `FormProvider` | `@svadmin/ui` | `onFormChange, onFormFinish` | `—` | `root` |
| `FormulaField` | `@svadmin/ui-enterprise` | `label, formula, scope, precision, prefix, suffix` | `manualValue` | `root` |
| `GroupFormTemplate` | `@svadmin/ui` | `title, description, groups, values, summaryItems, onsubmit` | `values` | `root` |
| `ImageCropModal` | `@svadmin/ui` | `src, aspectRatio, aspectPresets, outputType, onCrop` | `open, crop` | `root, canvas, toolbar` |
| `ImageUpload` | `@svadmin/editor` | `editor, onUpload, onclose` | `—` | `root` |
| `Input` | `@svadmin/ui` | `value, count, maxLength, errorOnly, textarea, showCount` | `value` | `root, input, count, clear` |
| `InputGroup` | `@svadmin/ui` | `addBefore, addAfter, compact, size, invalid, disabled` | `—` | `root, addon, control` |
| `InputPair` | `@svadmin/ui` | `id, values, defaultValue, separator, placeholder, disabled` | `values` | `input-pair, input-pair-start, input-pair-end` |
| `InputPassword` | `@svadmin/ui` | `id, visibility, defaultValue, value` | `value, visibility` | `root` |
| `InputSearch` | `@svadmin/ui` | `value, enterButton, loading, allowClear, status, size` | `value` | `root, input, clear, button` |
| `InputTextArea` | `@svadmin/ui` | `ref, value` | `ref, value` | `root` |
| `JsonSchemaForm` | `@svadmin/ui` | `schema, columns, steps, current, onStepChange, stepsRender` | `current, value, open, collapsed` | `root` |
| `LinkPopover` | `@svadmin/editor` | `editor, onclose` | `—` | `root` |
| `LoginForm` | `@svadmin/ui` | `subTitle, submitText, submitter, initialValues, disabled, containerStyle` | `activeTab, phoneCountry` | `root` |
| `LoginFormPage` | `@svadmin/ui` | `backgroundImageUrl, backgroundVideoUrl, mainStyle, activityConfig, containerStyle, activeTab` | `activeTab` | `root` |
| `MentionsInput` | `@svadmin/ui` | `value, defaultValue, placeholder, triggers, prefix, prefixOptions` | `value` | `root` |
| `MoneyInput` | `@svadmin/ui` | `value, minorUnits, locale, currency, min, max` | `value` | `root` |
| `MultiSelectField` | `@svadmin/ui` | `value, options, maxTagCount` | `—` | `root` |
| `NativeCustomizableSelect` | `@svadmin/ui` | `options, placeholder, disabled, required` | `value` | `native-customizable-select` |
| `NumberInput` | `@svadmin/ui` | `value, min, max, step, precision, mode` | `value` | `root, input, controls` |
| `NumericInput` | `@svadmin/ui` | `value, mode, currency, scale, locale, min` | `value, stringValue` | `numeric-prefix, numeric-suffix, numeric-stepper` |
| `OtpInput` | `@svadmin/ui` | `length, value, defaultValue, type, mask, disabled` | `value` | `root` |
| `PasswordInput` | `@svadmin/ui` | `value, visibilityToggle, visible, capsLockIndicator, showStrength, status` | `value, visible` | `root, input, toggle, capslock, strength` |
| `PercentInput` | `@svadmin/ui` | `value, locale, scale, min, max, step` | `value` | `root` |
| `PhoneInput` | `@svadmin/ui` | `country, nationalNumber, countries, id, name, placeholder` | `country, nationalNumber` | `phone-input` |
| `ProForm` | `@svadmin/ui` | `initialValues, values, request, params, onRequestError, readonly` | `values` | `root` |
| `ProFormCaptcha` | `@svadmin/ui` | `value, phoneName, countDown, onGetCaptcha, captchaTextRender, size` | `value` | `root` |
| `ProFormCascader` | `@svadmin/ui` | `name, label, tooltip, placeholder, value, options` | `value` | `root` |
| `ProFormCheckbox` | `@svadmin/ui` | `name, label, tooltip, value, options, valueEnum` | `value` | `root` |
| `ProFormColorPicker` | `@svadmin/ui` | `name, label, tooltip, value, showText, showAlpha` | `value` | `root` |
| `ProFormDatePicker` | `@svadmin/ui` | `name, label, tooltip, placeholder, value, picker` | `value` | `root` |
| `ProFormDateRangePicker` | `@svadmin/ui` | `name, label, tooltip, value, required, rules` | `value` | `root` |
| `ProFormDateTimePicker` | `@svadmin/ui` | `name, label, tooltip, placeholder, value, showSecond` | `value` | `root` |
| `ProFormDateTimeRangePicker` | `@svadmin/ui` | `name, label, tooltip, value, showTime, required` | `value` | `root` |
| `ProFormDependency` | `@svadmin/ui` | `name, values, clearOnChange, onClearFields, loadOptions, debounce` | `—` | `root` |
| `ProFormDigit` | `@svadmin/ui` | `name, label, tooltip, placeholder, value, min` | `value` | `root` |
| `ProFormDigitRange` | `@svadmin/ui` | `name, label, tooltip, value, min, max` | `value` | `root` |
| `ProFormFieldSet` | `@svadmin/ui` | `label, type, direction, size, disabled, readonly` | `value` | `root` |
| `ProFormFieldShell` | `@svadmin/ui` | `name, label, tooltip, help, required, rules` | `—` | `root` |
| `ProFormGroup` | `@svadmin/ui` | `title, subTitle, grid, rowProps, colProps, disabled` | `—` | `root` |
| `ProFormList` | `@svadmin/ui` | `name, items, value, initialValue, label, description` | `items, value` | `root` |
| `ProFormMoney` | `@svadmin/ui` | `name, label, tooltip, placeholder, value, currency` | `value` | `root` |
| `ProFormOtp` | `@svadmin/ui` | `name, label, tooltip, value, length, type` | `value` | `root` |
| `ProFormPassword` | `@svadmin/ui` | `name, label, tooltip, placeholder, value, required` | `value` | `root` |
| `ProFormRadio` | `@svadmin/ui` | `name, label, tooltip, value, options, valueEnum` | `value` | `root` |
| `ProFormRate` | `@svadmin/ui` | `name, label, tooltip, value, count, allowHalf` | `value` | `root` |
| `ProFormSegmented` | `@svadmin/ui` | `name, label, ariaLabel, tooltip, value, options` | `value` | `root` |
| `ProFormSelect` | `@svadmin/ui` | `name, label, tooltip, placeholder, value, options` | `value` | `root` |
| `ProFormSlider` | `@svadmin/ui` | `name, label, tooltip, value, min, max` | `value` | `root` |
| `ProFormSwitch` | `@svadmin/ui` | `name, label, tooltip, checked, checkedChildren, unCheckedChildren` | `checked` | `root` |
| `ProFormTags` | `@svadmin/ui` | `name, label, tooltip, value, placeholder, maxItems` | `value` | `root` |
| `ProFormText` | `@svadmin/ui` | `name, label, ariaLabel, tooltip, placeholder, value` | `value` | `root` |
| `ProFormTextArea` | `@svadmin/ui` | `name, label, tooltip, placeholder, value, rows` | `value` | `root` |
| `ProFormTimePicker` | `@svadmin/ui` | `name, label, tooltip, placeholder, value, showSecond` | `value` | `root` |
| `ProFormTimeRangePicker` | `@svadmin/ui` | `name, label, tooltip, value, showSecond, use12Hours` | `value` | `root` |
| `ProFormTransfer` | `@svadmin/ui` | `name, label, tooltip, dataSource, options, value` | `value` | `root` |
| `ProFormTreeSelect` | `@svadmin/ui` | `name, label, tooltip, placeholder, value, treeData` | `value` | `root` |
| `ProFormUploadButton` | `@svadmin/ui` | `name, label, tooltip, fileList, accept, multiple` | `fileList` | `root` |
| `ProFormUploadDragger` | `@svadmin/ui` | `name, label, tooltip, fileList, accept, multiple` | `fileList` | `root` |
| `QueryBuilder` | `@svadmin/ui` | `fields, initialValue, maxDepth, readOnly, onchange` | `—` | `root` |
| `RadioGroup` | `@svadmin/ui` | `value, options, buttonStyle, indicator, disabled, orientation` | `value` | `root, item, indicator, label` |
| `RadioItem` | `@svadmin/ui` | `value, checked, disabled, name, label, card` | `checked` | `radio-indicator` |
| `RangeSlider` | `@svadmin/ui` | `value, defaultValue, min, max, step, minName` | `value` | `slider-track, slider-range, slider-tooltip, slider-ticks, slider-marks` |
| `Rate` | `@svadmin/ui` | `value, count, allowHalf, allowClear, grading, character` | `value` | `root, item, icon` |
| `RateLimitPolicyPanel` | `@svadmin/ui-enterprise` | `config, title, subtitle, onsave, onresetCircuitBreaker` | `—` | `root` |
| `RichSelect` | `@svadmin/ui` | `options, multiple, searchable, virtual, fallbackLabels, resolveMissingLabels` | `value, open` | `root, trigger, listbox, option` |
| `RoleSwitcher` | `@svadmin/ui-enterprise` | `roles, activeRole, title, triggerText, compact, onroleswitch` | `—` | `root` |
| `RuleExpressionBuilder` | `@svadmin/ui-enterprise` | `fields, rootGroup, title, description, onChange` | `—` | `root` |
| `SegmentedControl` | `@svadmin/ui` | `value, options, size, shape, block, disabled` | `value` | `root, thumb, item, icon, label` |
| `Select` | `@svadmin/ui` | `value, defaultValue, options, fieldNames, mode, multiple` | `ref, value, open` | `select` |
| `SelectField` | `@svadmin/ui` | `value, options` | `—` | `root` |
| `SignaturePad` | `@svadmin/ui-enterprise` | `value, width, height, strokeColor, strokeWidth, disabled` | `value` | `root` |
| `SkeletonForm` | `@svadmin/ui` | `fields, columns, showActions, active, animation, ref` | `ref` | `skeleton-form, skeleton-form-field, skeleton-form-actions` |
| `SkeletonInput` | `@svadmin/ui` | `size, block, active, animation, ref` | `ref` | `skeleton-input` |
| `Slider` | `@svadmin/ui` | `value, defaultValue, range, draggableTrack, vertical, showTicks` | `value` | `slider-track, slider-range, slider-tooltip, slider-ticks, slider-marks` |
| `SliderCaptcha` | `@svadmin/ui` | `width, height, puzzleSize, tolerance, minTimeMs, maxTimeMs` | `verified` | `root` |
| `Switch` | `@svadmin/ui` | `checked, defaultChecked, value, checkedValue, uncheckedValue, type` | `ref, checked, value` | `switch, switch-text, switch-thumb` |
| `TableMenu` | `@svadmin/editor` | `editor, onclose` | `—` | `root` |
| `TagSelect` | `@svadmin/ui` | `options, value, label, expandable, defaultExpanded, hideCheckAll` | `value` | `root` |
| `TagsInput` | `@svadmin/ui` | `value, editableTags, draggableTags, maxTags, delimiters, allowDuplicate` | `value` | `root, input, tag, list` |
| `TenantContextSwitcher` | `@svadmin/ui-enterprise` | `currentTenantId, tenants, recentTenantIds, userRole, isSwitching, allowCreate` | `currentTenantId` | `root` |
| `TenantSwitcher` | `@svadmin/ui` | `tenants, currentTenantId, collapsed, onSwitch` | `currentTenantId` | `root` |
| `TimePicker` | `@svadmin/ui` | `value, defaultValue, panel, disableConfirm, allowClear, showSecond` | `value` | `root` |
| `TimePickerPanel` | `@svadmin/ui` | `value, showSecond, hourStep, minuteStep, secondStep, use12Hours` | `—` | `root` |
| `TimeRangePicker` | `@svadmin/ui` | `value, panel, disableConfirm, showSecond, hourStep, minuteStep` | `value` | `root` |
| `ToolbarButton` | `@svadmin/editor` | `active, disabled, title, onclick` | `—` | `root` |
| `ToolbarGroup` | `@svadmin/editor` | `—` | `—` | `root` |
| `ToolbarSelect` | `@svadmin/editor` | `value, options, title, onchange` | `—` | `root` |
| `Transfer` | `@svadmin/ui` | `id, labelledby, describedby, invalid, status, selectAllLabels` | `targetKeys, selectedKeys` | `root` |
| `TreeSelect` | `@svadmin/ui` | `treeData, multiple, checkable, virtual, fallbackLabels, resolveMissingLabels` | `value, expandedKeys` | `root, trigger, dropdown, node` |
| `TreeTransfer` | `@svadmin/ui` | `dataSource, data, treeData, treeDataSimpleMode, targetKeys, defaultTargetKeys` | `targetKeys` | `tree-transfer` |
| `TreeTransferSelect` | `@svadmin/ui-enterprise` | `treeData, targetKeys, sourceTitle, targetTitle, onChange` | `targetKeys` | `root` |
| `UploadField` | `@svadmin/ui` | `value, multiple, accept, maxSizeBytes, path, disabled` | `value` | `root` |
| `VirtualTreeSelect` | `@svadmin/ui` | `options, value, multiple, placeholder, ariaLabel, disabled` | `value` | `root` |

## generative-surface (66)

| Component | Import Path | Key Props | Bindables | Anatomy Slots |
| --- | --- | --- | --- | --- |
| `A2UIBridge` | `@svadmin/surface/openui` | `version, createA2UIBridge, spec, onAction, encode, decode` | `—` | `bridge` |
| `Carousel` | `@svadmin/surface/openui` | `items, activeIndex, autoplay, indicators, onChange` | `activeIndex` | `surface, carousel, track, item` |
| `CertCronMigrationRiskWidgets` | `@svadmin/surface/rich` | `CertificateExpiryTable, CronJobScheduleCard, MigrationHistoryTable, RiskMatrixCard, certificates, daysRemaining` | `—` | `surface, certificate-expiry-table, cron-job-schedule-card, migration-history-table, risk-matrix-card` |
| `CodeBlock` | `@svadmin/surface/openui` | `code, language, title, highlight, copyable, lineNumbers` | `—` | `surface, code-block, header, pre` |
| `ControlInspectionWidgets` | `@svadmin/surface/rich` | `SearchBox, ToggleCard, CodeDiff, TreeOutline, param, placeholder` | `—` | `surface, search-box, toggle-card, code-diff, tree-outline` |
| `DesignA11yBundleHandoffWidgets` | `@svadmin/surface/rich` | `DesignTokenAuditCard, A11yContrastMatrixTable, CssBundleBudgetCard, AgentHandoffTopologyCard, packages, pairs` | `—` | `surface, design-token-audit-card, a11y-contrast-matrix-table, css-bundle-budget-card, agent-handoff-topology-card` |
| `evaluateOpenUIGoldenSuite` | `@svadmin/surface/openui` | `cases, evaluate, snapshot, telemetry, report` | `—` | `suite, case, report` |
| `ExecutiveSummaryWidgets` | `@svadmin/surface/rich` | `DescriptionList, StatGroup, ConversionFunnel, ProgressList, computeFunnelStageMetrics` | `—` | `surface, description-list, stat-group, conversion-funnel, progress-list` |
| `extendSurfaceCatalog` | `@svadmin/surface` | `add, override, remove, version, openuiChatSurfaceCatalog, generateOpenUIAgentGuide` | `—` | `surface, catalog` |
| `FinOpsTraceDecisionWidgets` | `@svadmin/surface/rich` | `QuotaUsageCard, TraceSpanWaterfall, DecisionMatrixCard, DatePresetBar, items, spans` | `—` | `surface, quota-usage-card, trace-span-waterfall, decision-matrix-card, date-preset-bar` |
| `GanttTransferDiffPermissionWidgets` | `@svadmin/surface/rich` | `GanttMilestoneTrack, TransferBucketCard, DiffStatSummary, PermissionMatrixCard, tasks, horizonDays` | `—` | `surface, gantt-milestone-track, transfer-bucket-card, diff-stat-summary, permission-matrix-card` |
| `GatewayMeshVectorRetentionWidgets` | `@svadmin/surface/rich` | `ApiGatewayRouteCard, ServiceMeshMtlsCard, VectorIndexHealthCard, AuditRetentionPolicyTable, routes, error5xxPercent` | `—` | `surface, api-gateway-route-card, service-mesh-mtls-card, vector-index-health-card, audit-retention-policy-table` |
| `ImageGallery` | `@svadmin/surface/openui` | `images, columns, gap, lightbox, captions, onSelect` | `activeIndex` | `surface, gallery, item, preview` |
| `IncidentGovernanceWidgets` | `@svadmin/surface/rich` | `MultiSelectFilter, ApprovalGate, SloBurnCard, RunbookStepList, param, options` | `—` | `surface, multi-select-filter, approval-gate, slo-burn-card, runbook-step-list` |
| `InteractiveFilterWidgets` | `@svadmin/surface/rich` | `SegmentedFilter, FilterPills, RankedList, StatusTimeline, computeRankedListMetrics` | `—` | `surface, segmented-filter, filter-pills, ranked-list, status-timeline` |
| `K8sCdnLineageRlsWidgets` | `@svadmin/surface/rich` | `K8sWorkloadCard, CdnCacheAnalyticsCard, DataLineageCard, RowLevelPolicyTable, workloads, readyReplicas` | `—` | `surface, k8s-workload-card, cdn-cache-analytics-card, data-lineage-card, row-level-policy-table` |
| `KanbanPostmortemFlagApiWidgets` | `@svadmin/surface/rich` | `KanbanSwimlane, IncidentPostmortemCard, FeatureFlagTable, ApiEndpointCatalog, lanes, wipLimit` | `—` | `surface, kanban-swimlane, incident-postmortem-card, feature-flag-table, api-endpoint-catalog` |
| `LiveOpenUISurfaceBridge` | `@svadmin/surface/svelte` | `dsl, rootName, persistedMessage, initialState, baseProgram, streaming` | `paramValues` | `root` |
| `MarkdownBlock` | `@svadmin/surface/openui` | `content, streaming, sanitize, headingAnchor` | `—` | `surface, markdown-block` |
| `OpenUICertCronRiskStdlib` | `@svadmin/surface/openui` | `@RiskBand, @FormatCron, @CertStatus, @ChecksumShort, @StreakCount, @GroupAvg` | `—` | `surface, expression` |
| `OpenUIConsumerChannels` | `@svadmin/surface/channels` | `compileSurfaceToDiscordComponentsV2, compileSurfaceToTelegramMessage, compileSurfaceToWhatsAppInteractive, parseSurfaceChannelCallback, applyStatefulChannelCallback` | `—` | `surface, channel` |
| `OpenUIDateCollectionStdlib` | `@svadmin/surface/openui` | `@FormatDate, @RelativeTime, @Upper, @Lower, @Join, @Slice` | `—` | `surface, expression` |
| `OpenUIDesignA11yPerfStdlib` | `@svadmin/surface/openui` | `@ContrastRatio, @WcagComplianceGrade, @TokenCoveragePct, @BundleBudgetPct, @StyleZeroScore, @RemToPx` | `—` | `surface, expression` |
| `OpenUIDevtools` | `@svadmin/surface/svelte` | `dsl, policy, catalog, chunkMode, chunkSize, mockDatasets` | `—` | `root` |
| `OpenUIEach` | `@svadmin/surface/openui` | `rows, itemName, widget, key, emptyFallback` | `—` | `surface, widget` |
| `OpenUIEmailCompiler` | `@svadmin/surface/openui` | `program, spec, inlineCss, sanitizeUrls, subject` | `—` | `email` |
| `OpenUIFinanceFuzzyStdlib` | `@svadmin/surface/openui` | `@Npv, @Pmt, @Histogram, @Pareto, @RankBy, @EditDistance` | `—` | `surface, expression` |
| `OpenUIGatewayVectorStdlib` | `@svadmin/surface/openui` | `@ErrorRatePct, @RecallGapPct, @RetentionCompliant, @CompressionRatio, @ThroughputRps, @MtlsStrictPct` | `—` | `surface, expression` |
| `OpenUIGroupDateStdlib` | `@svadmin/surface/openui` | `@CountBy, @SumBy, @IndexBy, @PluckUnique, @DateDiff, @FormatSigned` | `—` | `surface, expression` |
| `OpenUIHashPointerStdlib` | `@svadmin/surface/openui` | `@Fnv1aHash, @JsonPointer, @EstimateTokens, @FormatRate, @HumanizeBytesDelta, @GroupSum` | `—` | `surface, expression` |
| `OpenUIK8sCdnLineageStdlib` | `@svadmin/surface/openui` | `@CacheHitRatio, @ReplicaHealthPct, @FreshnessStatus, @BandwidthSavedGb, @HpaHeadroomPct, @PolicyCoveragePct` | `—` | `surface, expression` |
| `OpenUIMathTextStdlib` | `@svadmin/surface/openui` | `@WeightedAvg, @Normalize, @Cagr, @Jaccard, @ZipObject, @Initials` | `—` | `surface, expression` |
| `OpenUINetworkSchemaStdlib` | `@svadmin/surface/openui` | `@CidrContains, @IsValidEmail, @IsValidUuid, @ShannonEntropy, @ByteLength, @Base64UrlEncode` | `—` | `surface, expression` |
| `OpenUIObjectSetStdlib` | `@svadmin/surface/openui` | `@Keys, @Values, @Entries, @Has, @Compact, @Reverse` | `—` | `surface, expression` |
| `OpenUIPoolReplicaFinOpsStdlib` | `@svadmin/surface/openui` | `@PoolSaturation, @LagSeverity, @SpendVariancePct, @FormatWalLag, @ApdexScore, @GroupCount` | `—` | `surface, expression` |
| `OpenUIQualityTelemetry` | `@svadmin/surface/openui` | `createOpenUIQualityTelemetry, onEvent, repairCount, fallbackRate, latencyMs` | `—` | `telemetry` |
| `OpenUIRecordMetricStdlib` | `@svadmin/surface/openui` | `—` | `—` | `surface, expression` |
| `OpenUISemverSecurityStdlib` | `@svadmin/surface/openui` | `@SemverCompare, @Irr, @PaybackPeriod, @MinMaxScale, @FreqTable, @KeyJoin` | `—` | `surface, expression` |
| `OpenUISetWindowStdlib` | `@svadmin/surface/openui` | `@Partition, @Difference, @Intersect, @StdDev, @ZScore, @WindowDelta` | `—` | `surface, expression` |
| `OpenUIStatArrayStdlib` | `@svadmin/surface/openui` | `@Median, @Percentile, @Rate, @Range, @Chunk, @Flatten` | `—` | `surface, expression` |
| `OpenUIStatefulCallbacks` | `@svadmin/surface/openui` | `channel, in_place, callbackBridge, stateKey, onCallback` | `—` | `surface, card` |
| `OpenUIStdlibFunctions` | `@svadmin/surface/openui` | `@FormatNumber, @FormatCurrency, @FormatPercent, @FormatCompact, @Coalesce, @If` | `—` | `surface, expression` |
| `OpenUIStreamingHydration` | `@svadmin/surface/openui` | `streaming, partialHydration, positionalArgs, chartPlaceholder, program` | `—` | `surface, widget, skeleton` |
| `OpenUIStreamSelfHealPlayground` | `@svadmin/surface/svelte` | `dsl, policy, catalog, dataProvider, paramOverrides, stepIntervalMs` | `—` | `root` |
| `OpenUIStringPredicateStdlib` | `@svadmin/surface/openui` | `@Trim, @Replace, @Split, @StartsWith, @EndsWith, @PadStart` | `—` | `surface, expression` |
| `OpenUISurfaceElement` | `@svadmin/surface/openui` | `spec, program, catalog, registerOpenUISurfaceCustomElement, context` | `—` | `surface` |
| `OpenUITenantExperimentStdlib` | `@svadmin/surface/openui` | `@LiftPercent, @ConfidenceBand, @RpoStatus, @TtlHumanize, @FormatStorageGb, @GroupMedian` | `—` | `surface, expression` |
| `OpenUITimeseriesUrlStdlib` | `@svadmin/surface/openui` | `@Ema, @Outliers, @Correlation, @CosineSim, @GroupCountPct, @ExtractDomain` | `—` | `surface, expression` |
| `OpenUIUriSemverHhiStdlib` | `@svadmin/surface/openui` | `@ParseUri, @SemverSatisfies, @FormatRatio, @HhiIndex, @TopN, @CoalesceEmpty` | `—` | `surface, expression` |
| `OpenUIValidationAst` | `@svadmin/surface/openui` | `ast, expression, validationRules, context, hydrateContext, rules` | `—` | `surface, form` |
| `OpenUIWebhookQueueComplianceStdlib` | `@svadmin/surface/openui` | `@DrainEtaMinutes, @DaysUntil, @IsExpired, @HttpStatusClass, @MaskSecret, @GroupMax` | `—` | `surface, expression` |
| `OperationalMatrixWidgets` | `@svadmin/surface/rich` | `RangeFilter, KeyValueGrid, StatusMatrix, CommandSnippet, param, min` | `—` | `surface, range-filter, key-value-grid, status-matrix, command-snippet` |
| `OpsCohortTopologyWidgets` | `@svadmin/surface/rich` | `FilterChipBar, CohortHeatmapCard, DependencyGraphCard, AnomalyAlertCard, chips, columns` | `—` | `surface, filter-chip-bar, cohort-heatmap-card, dependency-graph-card, anomaly-alert-card` |
| `PivotCheckCascaderSlaWidgets` | `@svadmin/surface/rich` | `CheckCardGroup, PivotCrossTab, CascaderPathBar, SlaCountdownCard, options, columns` | `—` | `surface, check-card-group, pivot-cross-tab, cascader-path-bar, sla-countdown-card` |
| `RolloutSchemaCostBreadcrumbWidgets` | `@svadmin/surface/rich` | `BreadcrumbBar, SchemaFieldTable, ReleaseRolloutCard, CostBreakdownCard, items, fields` | `—` | `surface, breadcrumb-bar, schema-field-table, release-rollout-card, cost-breakdown-card` |
| `SsoPoolReplicaFinOpsWidgets` | `@svadmin/surface/rich` | `SsoFederationCard, ConnectionPoolGauge, ReplicationTopologyTable, FinopsAnomalyCard, connections, protocol` | `—` | `surface, sso-federation-card, connection-pool-gauge, replication-topology-table, finops-anomaly-card` |
| `StructuredFeedbackWidgets` | `@svadmin/surface/rich` | `title, description, tone, actionLabel, actionParam, param` | `—` | `surface, widget` |
| `SurfaceEditPreview` | `@svadmin/surface/svelte` | `revision, proposal, streaming, policy, catalog, dataProvider` | `—` | `root` |
| `SurfaceFormWidget` | `@svadmin/surface/openui` | `formValues, validationRules, context, onSubmit, onChange, fields` | `formValues` | `surface, form, field, error` |
| `SurfaceRenderer` | `@svadmin/surface/svelte` | `spec, catalog, policy, dataProvider, paramController, onAction` | `—` | `surface, widget` |
| `SurfaceRootProgram` | `@svadmin/surface/openui` | `program, root, catalog, policy, context, streaming` | `—` | `surface, widget` |
| `TelemetryControlWidgets` | `@svadmin/surface/rich` | `SelectFilter, LogStream, ScoreGauge, PropertyCard, param, options` | `—` | `surface, select-filter, log-stream, score-gauge, property-card` |
| `TenantBackupDnsAbTestWidgets` | `@svadmin/surface/rich` | `TenantIsolationCard, BackupSnapshotTable, DnsRecordTable, AbExperimentCard, tenants, isolationMode` | `—` | `surface, tenant-isolation-card, backup-snapshot-table, dns-record-table, ab-experiment-card` |
| `TimelineAuditRateLimitEnvWidgets` | `@svadmin/surface/rich` | `TimelineFeed, AuditDiffCard, RateLimitGauge, EnvironmentMatrix, events, changes` | `—` | `surface, timeline-feed, audit-diff-card, rate-limit-gauge, environment-matrix` |
| `WebhookSecretQueueComplianceWidgets` | `@svadmin/surface/rich` | `WebhookDeliveryTable, SecretRotationCard, QueueBacklogCard, ComplianceControlTable, deliveries, statusCode` | `—` | `surface, webhook-delivery-table, secret-rotation-card, queue-backlog-card, compliance-control-table` |
| `WorkflowComparisonWidgets` | `@svadmin/surface/rich` | `ActionBar, MetricDiff, StepTracker, QuoteCallout, actions, items` | `—` | `surface, action-bar, metric-diff, step-tracker, quote-callout` |

## overlay-feedback (60)

| Component | Import Path | Key Props | Bindables | Anatomy Slots |
| --- | --- | --- | --- | --- |
| `Alert` | `@svadmin/ui` | `type, title, description, showIcon, closable, onClose` | `open` | `root, icon, content, close` |
| `AsyncExportModal` | `@svadmin/ui-enterprise` | `open, defaultFileName, resourceName, selectedCount, filteredCount, totalCount` | `—` | `root` |
| `AuditLogDrawer` | `@svadmin/ui` | `open, resource, recordId, loadEntries, title, description` | `open` | `root` |
| `BillingInvoiceDrawer` | `@svadmin/ui-enterprise` | `open, invoice, onclose, onrequestinvoice, ondownload` | `—` | `root` |
| `ConcurrentConflictModal` | `@svadmin/ui` | `open, title, description, conflictFields, modifiedBy, modifiedAt` | `open` | `root` |
| `ConfirmDialog` | `@svadmin/ui` | `open, title, message, confirmText, okText, cancelText` | `open` | `root` |
| `ConfirmDialogHost` | `@svadmin/ui` | `—` | `—` | `root` |
| `ContextMenu` | `@svadmin/ui` | `items, disabled, portal, openDelay, closeDelay, classNames` | `—` | `root` |
| `DetailDrawer` | `@svadmin/ui` | `open, title, titleId, description, descriptionId, closeLabel` | `open, ref` | `root` |
| `Drawer` | `@svadmin/ui` | `id, open, visible, placement, side, width` | `open` | `root` |
| `DropdownButton` | `@svadmin/ui` | `items, variant, size, trigger, popupMaxHeight, disabled` | `—` | `root` |
| `EmptyState` | `@svadmin/ui` | `title, image, imgSrc, imageAlt, imgStyle, layout` | `—` | `root` |
| `ErrorBoundary` | `@svadmin/ui` | `inline` | `—` | `root` |
| `FeatureAnnouncementModal` | `@svadmin/ui-enterprise` | `open, version, releaseDate, title, description, features` | `open` | `root` |
| `FilterDropdown` | `@svadmin/ui` | `title, open, active, value, options, placeholder` | `open, value` | `root` |
| `HotkeysHelpModal` | `@svadmin/ui-enterprise` | `open, hotkeys, title, description, enableGlobalTrigger, platform` | `open` | `root` |
| `IncidentWarRoomDrawer` | `@svadmin/ui-enterprise` | `open, incidentId, title, severity, impactUsers, startedAt` | `open` | `root` |
| `IpWhitelistDrawer` | `@svadmin/ui-enterprise` | `open, onClose, onModeChange, rules, mode, currentClientIp` | `open, rules, mode` | `root` |
| `KeyboardShortcutsModal` | `@svadmin/ui` | `open, shortcuts, includeBuiltins, includeRegistered, enableGlobalTrigger, title` | `open` | `root` |
| `LockScreen` | `@svadmin/ui` | `locked, user, idleTimeout, showTrigger, onUnlock, onLock` | `locked` | `root` |
| `MediaLibraryModal` | `@svadmin/ui` | `open, title, multiple, selectedUrls, mediaItems, categories` | `open, selectedUrls` | `root` |
| `Modal` | `@svadmin/ui` | `id, open, visible, okText, cancelText, confirmLoading` | `open, fullscreen` | `root` |
| `ModalContextHolder` | `@svadmin/ui` | `controller` | `—` | `root` |
| `NotificationCenter` | `@svadmin/ui` | `items, title, emptyText, markAllText, unreadCount, showFilters` | `category, open` | `root` |
| `NotificationDrawer` | `@svadmin/ui` | `open, items, dndEnabled, hasMore, loadingMore, loadMore` | `open, items, dndEnabled` | `root` |
| `NotificationHost` | `@svadmin/ui` | `—` | `—` | `root` |
| `NotificationsSettings` | `@svadmin/ui` | `preferencesProvider, headingLevel` | `—` | `root` |
| `PageSkeleton` | `@svadmin/ui` | `type, rows, ariaLabel` | `—` | `root` |
| `Popconfirm` | `@svadmin/ui` | `okText, cancelText, okType, risk, placement, okLoading` | `—` | `root` |
| `PrintPreviewModal` | `@svadmin/ui-enterprise` | `open, config, data, items, onClose` | `open` | `root` |
| `Progress` | `@svadmin/ui` | `value, percent, max, variant, type, indeterminate` | `—` | `root` |
| `ProSkeleton` | `@svadmin/ui` | `type, active, animation, loading, rows, columns` | `—` | `root` |
| `QuotaProgressBar` | `@svadmin/ui-enterprise` | `label, used, total, unit, warningThreshold, criticalThreshold` | `—` | `root` |
| `RecordCompareModal` | `@svadmin/ui-enterprise` | `open, title, description, records, fields, benchmarkIndex` | `open, benchmarkIndex` | `root` |
| `RecordDetailDrawer` | `@svadmin/ui` | `resourceName, rendering, open, recordId, onClose` | `open` | `root` |
| `RegisterResultPage` | `@svadmin/ui` | `title, email, heading, description, mailboxUrl, resendCooldownSeconds` | `—` | `root` |
| `ResponsiveOverflowTagsPopover` | `@svadmin/ui` | `items, disabled, badgeClass, badgeStyle, removeAriaLabel, onRemove` | `—` | `root` |
| `Result` | `@svadmin/ui` | `status, classNames, styles` | `—` | `result-extra` |
| `ResultPage` | `@svadmin/ui` | `status, title, description, primaryActionText, onPrimaryAction, secondaryActionText` | `—` | `root` |
| `ResultTemplate` | `@svadmin/ui` | `status, title, subtitle, detailItems, failureReasons, failureReasonsTitle` | `—` | `root` |
| `SafeDeleteConfirm` | `@svadmin/ui` | `open, targetName, title, description, impactList, preventPaste` | `open` | `root` |
| `SkeletonAvatar` | `@svadmin/ui` | `size, shape, active, animation, ref` | `ref` | `skeleton-avatar` |
| `SkeletonButton` | `@svadmin/ui` | `size, shape, block, active, animation, ref` | `ref` | `skeleton-button` |
| `SkeletonImage` | `@svadmin/ui` | `size, shape, active, animation, ref` | `ref` | `skeleton-image` |
| `SkeletonNode` | `@svadmin/ui` | `size, shape, active, animation, ref` | `ref` | `skeleton-node` |
| `Spin` | `@svadmin/ui` | `loading, spinning, fullscreen, maskBlur, percent, size` | `—` | `root` |
| `StepUpAuthModal` | `@svadmin/ui-enterprise` | `open, title, subtitle, operationName, riskLevel, clientIp` | `open` | `root` |
| `TaskProgressBar` | `@svadmin/ui` | `value, label, showLabel` | `—` | `root` |
| `TaskQueueDrawer` | `@svadmin/ui` | `open, taskProvider, title, initialTab` | `open` | `root` |
| `ThemeSettingsDrawer` | `@svadmin/ui` | `open, showTrigger, showSettingsTrigger, showHeader, showMenu, onShowHeaderChange` | `open, showHeader, showMenu` | `root` |
| `ThreadedCommentDrawer` | `@svadmin/ui-enterprise` | `open, recordId, recordTitle, comments, title, onAddComment` | `open` | `root` |
| `Toast` | `@svadmin/ui` | `placement, classNames, styles` | `—` | `root` |
| `TooltipButton` | `@svadmin/ui` | `tooltip, href, target, rel, variant, size` | `—` | `root` |
| `TooltipSingletonGroup` | `@svadmin/ui` | `openDelayMs, closeDelayMs, warmGraceMs, offsetPx, placement, transitionDurationMs` | `—` | `root` |
| `TopProgressBar` | `@svadmin/ui` | `value, indeterminate, height, fixed, ariaLabel` | `—` | `top-progress` |
| `Tour` | `@svadmin/ui` | `steps, open, current, beforeStepChange, onFinish, persistenceKey` | `open, current` | `root, spotlight, popover` |
| `Trigger` | `@svadmin/ui` | `placement, trigger, alignPoint, nestedPopupGuard, flipFallbacks, popoverType` | `open` | `trigger, popup` |
| `UndoableNotification` | `@svadmin/ui` | `message, duration, embedded, managedExternally, onUndo, onTimeout` | `—` | `root` |
| `Watermark` | `@svadmin/ui` | `content, font, gap, rotate, opacity, tamperProof` | `—` | `root, layer` |
| `WatermarkContainer` | `@svadmin/ui` | `content, image, width, height, rotate, fontSize` | `—` | `root` |

## pro-crud (29)

| Component | Import Path | Key Props | Bindables | Anatomy Slots |
| --- | --- | --- | --- | --- |
| `AutoForm` | `@svadmin/ui` | `resource, action, id, fields, layout, omitNil` | `values` | `root, group, item, actions` |
| `BatchEditModal` | `@svadmin/ui` | `open, selectedCount, resourceName, fields, onconfirm, onclose` | `—` | `root` |
| `BetaSchemaForm` | `@svadmin/ui` | `schema, layoutType, fields, initialValues, onFinish, asyncValidator` | `values, open` | `root, form, item, actions` |
| `CreateInferencer` | `@svadmin/ui` | `resourceName` | `—` | `root` |
| `CreatePage` | `@svadmin/ui` | `resourceName, rendering, title, columns, onSuccess` | `—` | `root` |
| `DrawerForm` | `@svadmin/ui` | `title, width, placement, fields, tableActionRef, onFinish` | `open` | `root, header, body, footer` |
| `EditInferencer` | `@svadmin/ui` | `resourceName, id` | `—` | `root` |
| `EditPage` | `@svadmin/ui` | `resourceName, rendering, id, title, columns, canDelete` | `—` | `root` |
| `ExcelImportWizard` | `@svadmin/ui-enterprise` | `fields, title, description, templateUrl, onimport, oncancel` | `—` | `root` |
| `FormEditableTableField` | `@svadmin/ui` | `name, columns, minRows, maxRows, defaultRow, validateRow` | `value` | `root, table, row` |
| `ImportWizard` | `@svadmin/ui` | `resourceName, open, batchSize, maxRows, maxBytes, taskName` | `open` | `root` |
| `InferencerPanel` | `@svadmin/ui` | `—` | `—` | `root` |
| `LightFilter` | `@svadmin/ui` | `items, data, values, value, defaultValue, onchange` | `values, value` | `root` |
| `ListInferencer` | `@svadmin/ui` | `resourceName` | `—` | `root` |
| `ListPage` | `@svadmin/ui` | `resourceName, rendering, title, canCreate, selectable, allowSelectAllMatching` | `—` | `root` |
| `ModalForm` | `@svadmin/ui` | `title, width, fields, tableActionRef, onFinish, initialValues` | `open` | `root, header, body, footer` |
| `ModalStepsForm` | `@svadmin/ui` | `open, defaultOpen, title, description, triggerText, triggerVariant` | `open, fullscreen` | `root` |
| `ProList` | `@svadmin/ui` | `metas, dataSource, request, viewMode, grid, showViewToggle` | `viewMode, keyword` | `root, toolbar, search, alert, list` |
| `QueryFilter` | `@svadmin/ui` | `cols, defaultCollapsed, collapsed, oncollapse, onsubmit, onSearch` | `collapsed` | `root` |
| `ResourceInferencer` | `@svadmin/ui` | `resourceName` | `—` | `root` |
| `ResourceOperationsPage` | `@svadmin/ui` | `resourceName, rendering, eyebrow, title, description, actionLabel` | `—` | `root` |
| `ShowInferencer` | `@svadmin/ui` | `resourceName, rendering, id` | `—` | `root` |
| `ShowPage` | `@svadmin/ui` | `resourceName, rendering, id, layout, columns, bordered` | `—` | `root` |
| `StepForm` | `@svadmin/ui` | `steps, currentStep, onstepchange, onfinish, oncancel, submitText` | `currentStep` | `root` |
| `StepFormTemplate` | `@svadmin/ui` | `title, description, steps, currentStep, stepFields, values` | `currentStep, values` | `root` |
| `StepsForm` | `@svadmin/ui` | `current, onFinish, stepsProps` | `current` | `root, steps, content, actions` |
| `StepsFormIndicators` | `@svadmin/ui` | `steps, currentStep, disabled, stepsProps, stepPropsList, onSelectStep` | `—` | `root` |
| `StepsFormStepForm` | `@svadmin/ui` | `name, title, description, stepProps, initialValues, onFinish` | `—` | `root` |
| `TableDropdownAndProFormControls` | `@svadmin/ui/pro` | `TableDropdown, menus, onSelect, onCopy, ProFormOtp, ProFormVerificationCode` | `value` | `root, trigger, menu, item` |

## shell-layout (62)

| Component | Import Path | Key Props | Bindables | Anatomy Slots |
| --- | --- | --- | --- | --- |
| `AdminApp` | `@svadmin/ui` | `dataProvider, authProvider, accessControlProvider, resources, routes, i18nProvider` | `—` | `root, sider, header, content, tabBar` |
| `Affix` | `@svadmin/ui` | `top, offsetTop, bottom, offsetBottom, target, targetContainer` | `—` | `root` |
| `Anchor` | `@svadmin/ui` | `items, direction, lineless, affix, offset, boundary` | `—` | `root, title, link` |
| `AnchorLink` | `@svadmin/ui` | `href, id, title, label, level` | `—` | `anchor-link` |
| `AppFooter` | `@svadmin/ui` | `copyright, links, columns, ariaLabel` | `—` | `app-footer` |
| `Breadcrumbs` | `@svadmin/ui` | `items, routes, menu, maxItems, maxCount` | `—` | `root` |
| `Col` | `@svadmin/ui` | `span, offset, push, pull, flex, xs` | `—` | `root` |
| `Collapse` | `@svadmin/ui` | `items, openIds, activeKey, defaultActiveKey, multiple, accordion` | `openIds` | `root` |
| `CollapseItemPanel` | `@svadmin/ui` | `id, key, name, title, description, disabled` | `open` | `collapse-item` |
| `ConfigProvider` | `@svadmin/ui` | `locale, direction, size, theme, componentSize, csp` | `—` | `root` |
| `ContentPageHeader` | `@svadmin/ui` | `title, eyebrow, description, breadcrumbs, backIcon, onback` | `—` | `root` |
| `ContentPageShell` | `@svadmin/ui` | `title, eyebrow, description, breadcrumbs, backIcon, onback` | `—` | `root` |
| `convertExternalDsmThemeToConfig` | `@svadmin/ui/theme-algorithm` | `tokens, mode, density, colorPrimary, borderRadiusPx` | `—` | `root` |
| `DashboardLayoutStorage` | `@svadmin/ui-enterprise` | `currentPresetId, presets, currentLayout, storageKey, onSelectPreset, onSaveCurrentAsPreset` | `currentPresetId, presets` | `root` |
| `Divider` | `@svadmin/ui` | `type, direction, orientation, orientationMargin, dashed, plain` | `—` | `root` |
| `DockLayout` | `@svadmin/dock` | `panels, layout, storageKey, locale, ariaLabel, onlayout` | `—` | `root` |
| `DockWorkspace` | `@svadmin/dock` | `panels, locale, title, description, storageKey, layout` | `—` | `root` |
| `DraggableHeader` | `@svadmin/ui` | `draggable, ondragstart, ondragover, ondrop, ondragend, data-dragging` | `—` | `root` |
| `EditableTabs` | `@svadmin/ui` | `items, value, variant, type, size, tabPosition` | `items, value` | `root` |
| `Flex` | `@svadmin/ui` | `vertical, direction, wrap, justify, align, gap` | `—` | `flex` |
| `Header` | `@svadmin/ui` | `src, alt, fallback, size, shape, title` | `—` | `root` |
| `Layout` | `@svadmin/ui` | `maximized` | `maximized` | `root` |
| `LayoutContent` | `@svadmin/ui` | `—` | `—` | `root` |
| `LayoutFooter` | `@svadmin/ui` | `—` | `—` | `root` |
| `LayoutHeader` | `@svadmin/ui` | `—` | `—` | `root` |
| `LayoutKeepAliveViewport` | `@svadmin/ui` | `id, keepAlive, unfixedLayout, flushHeader, activePath, activePaths` | `—` | `root` |
| `LayoutPrimitive` | `@svadmin/ui` | `hasSider` | `—` | `root` |
| `LayoutSider` | `@svadmin/ui` | `collapsed, width, collapsedWidth, minWidth, maxWidth, collapsible` | `collapsed, width` | `root` |
| `LayoutTabBar` | `@svadmin/ui` | `currentPath, menu, pageRoutes, maxTabs, maximized, tabStorageKey` | `—` | `root` |
| `Menu` | `@svadmin/ui` | `items, mode, theme, accordion, selected, openKeys` | `selected, openKeys` | `root` |
| `MenuItem` | `@svadmin/ui` | `id, key, name, title, label, href` | `—` | `menu-item` |
| `MenuItemGroup` | `@svadmin/ui` | `label` | `—` | `menu-item-group` |
| `MenuManagementTemplate` | `@svadmin/ui` | `title, description, items, onSave, onDelete, onToggleVisible` | `items` | `root` |
| `MultiTabKeepAlive` | `@svadmin/ui` | `tabs, activeTabId, maxTabs, onselect, onclose, onbeforeclose` | `tabs, activeTabId` | `root` |
| `PageContainer` | `@svadmin/ui` | `breadcrumbs, breadcrumb, backIcon, onback, onBack, tags` | `activeTab, tabActiveKey` | `page-extra-content, tab-bar-extra, page-footer` |
| `PageHeader` | `@svadmin/ui` | `onBack, backLabel, showBreadcrumbs, headerStyle, classNames, styles` | `—` | `root` |
| `PagePattern` | `@svadmin/ui` | `kind, title, description, eyebrow, width, density` | `—` | `root` |
| `PrintableReportLayout` | `@svadmin/ui-enterprise` | `title, subtitle, reportNo, companyName, paperSize, orientation` | `—` | `root` |
| `ProCardDivider` | `@svadmin/ui` | `type` | `—` | `root` |
| `ResizableSplitter` | `@svadmin/ui-enterprise` | `direction, initialSizes, minSizes, maxSizes, storageKey, collapsible` | `—` | `root` |
| `Row` | `@svadmin/ui` | `gutter, align, justify, wrap` | `—` | `root` |
| `SavedViewsMenu` | `@svadmin/ui` | `savedViews, disabled` | `—` | `root` |
| `SectionHeader` | `@svadmin/ui` | `title, description, id, classNames` | `—` | `root` |
| `SemanticSlotContract` | `@svadmin/ui` | `classNames, styles, data-slot, data-svadmin-component` | `—` | `root` |
| `SettingsFieldRow` | `@svadmin/ui` | `label, description, controlId, separated, classNames` | `—` | `root` |
| `SettingsSidebarPage` | `@svadmin/ui` | `—` | `—` | `root` |
| `Sidebar` | `@svadmin/ui` | `collapsed, identity, title, onToggle, onLogout, menu` | `—` | `root` |
| `Space` | `@svadmin/ui` | `direction, size, align, justify, wrap, inline` | `—` | `root` |
| `SpaceCompact` | `@svadmin/ui` | `direction, block, size, focusGroup, classNames, styles` | `—` | `root` |
| `SplitPane` | `@svadmin/dock` | `panes, direction, autoSaveId, keyboardResizeBy, resizerLabel, onlayout` | `—` | `root` |
| `SplitPaneLayout` | `@svadmin/ui` | `direction, initialRatio, minRatio, maxRatio` | `—` | `root` |
| `Splitter` | `@svadmin/ui` | `layout, lazy, snapCollapse, snapThreshold, onResize, onResizeEnd` | `size` | `root, panel, bar, collapseTrigger` |
| `SplitterPanel` | `@svadmin/ui` | `size, defaultSize, min, max, collapsible, resizable` | `size` | `splitter-panel, splitter-bar, splitter-collapse-trigger` |
| `StatusTabs` | `@svadmin/ui` | `items, value, variant, onchange` | `value` | `root` |
| `Steps` | `@svadmin/ui` | `current, items, direction, labelPlacement, type, size` | `—` | `root` |
| `SubMenu` | `@svadmin/ui` | `id, key, name, label, disabled, defaultOpen` | `—` | `sub-menu` |
| `WorkspaceActionBar` | `@svadmin/ui` | `title, description, status, statusTone` | `—` | `root` |
| `WorkspaceInspector` | `@svadmin/ui` | `title, description, open, ontoggle, openLabel, closeLabel` | `—` | `root` |
| `WorkspaceLayout` | `@svadmin/ui` | `secondaryWidth, secondaryCollapsed, secondaryCollapsedWidth, mobileOrder, label, classNames` | `—` | `root` |
| `WorkspaceSplitPane` | `@svadmin/ui` | `secondaryWidth, reverse` | `—` | `root` |
| `WorkspaceStageStepper` | `@svadmin/ui` | `stages, activeId, onselect, ariaLabel, statusLabels, getStageAriaLabel` | `—` | `root` |
| `WorkspaceTabBar` | `@svadmin/ui` | `items, activeId, onselect, variant, ariaLabel` | `—` | `root` |
