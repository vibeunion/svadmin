<script lang="ts">
	import { Dialog as DialogPrimitive } from "bits-ui";
	import { useTranslation } from '@svadmin/core/i18n';
	import DialogPortal from "./dialog-portal.svelte";
	import type { Snippet } from "svelte";
	import DialogOverlay from "./dialog-overlay.svelte";
	import { cn, type WithoutChildrenOrChild } from "../../../utils.js";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { dialogRecipe } from "../../../recipes.js";
	import type { ComponentProps } from "svelte";
	import { Button } from "../../ui/button/index.js";
	import { hasComponentConfig, useComponentConfig } from "../../component-config.js";
	import { componentText, resolveComponentLocale } from "../../component-messages.js";
	import { Maximize2, Minimize2, Loader2 } from '@lucide/svelte';
	import XIcon from '@lucide/svelte/icons/x';
	import { buildWatermarkOverlayStyle, getWatermarkContext } from "../../watermark-context.js";
	import { createDragSafeBackdropGuard } from "../../../backdrop-dismiss-guard.js";
	import {
		acquireBodyScrollLock,
		isTopmostOverlayLayer,
		markSuppressedLowerEscape,
		pushOverlayEscapeLayer,
		subscribeOverlayEscapeLayers,
	} from "../../scroll-lock.js";

	const config = useComponentConfig();
	const configActive = hasComponentConfig();
	const watermarkGetter = getWatermarkContext();
	const watermarkOverlayStyle = $derived(buildWatermarkOverlayStyle(watermarkGetter?.()));
	const modalDefaults = $derived((config.componentDefaults?.Modal ?? {}) as Record<string, unknown>);

	let {
		ref = $bindable(null),
		class: className,
		style: styleProp,
		portalProps,
		children,
		showCloseButton,
		closeOnOverlayClick,
		maskClosable,
		destroyOnClose,
		unmountOnExit,
		size,
		width,
		loading = false,
		draggable,
		fullscreenable,
		fullscreen = $bindable(false),
		alignCenter,
		top,
		zIndex,
		mask,
		escToClose,
		closedBy,
		simple,
		afterOpen,
		afterClose,
		preventScroll: preventScrollProp = undefined,
		onEscapeKeydown: userOnEscapeKeydown = undefined,
		onInteractOutside: userOnInteractOutside = undefined,
		classNames,
		styles: slotStyles,
		...restProps
	}: WithoutChildrenOrChild<DialogPrimitive.ContentProps> & {
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Modal">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Modal">> | undefined;
		portalProps?: WithoutChildrenOrChild<ComponentProps<typeof DialogPortal>> | undefined;
		children: Snippet;
		showCloseButton?: boolean | undefined;
		/** 信息展示可点遮罩关闭。录入表单应传 false。 */
		closeOnOverlayClick?: boolean | undefined;
		/** `closeOnOverlayClick` 的别名 */
		maskClosable?: boolean | undefined;
		/** 关闭时是否销毁弹窗内容（默认 true） */
		destroyOnClose?: boolean | undefined;
		/** `destroyOnClose` 的别名 */
		unmountOnExit?: boolean | undefined;
		/** 建议宽度：400 / 520 / 720。不传则保持现有默认宽度。 */
		size?: 'sm' | 'md' | 'lg' | undefined;
		/** 自定义宽度（支持 number px 或 CSS 长度字符串） */
		width?: number | string | undefined;
		/** 加载中时正文区保持最小高度，避免标题和按钮跳动。 */
		loading?: boolean | undefined;
		/** 允许拖动标题栏移动弹窗位置 */
		draggable?: boolean | undefined;
		/** 显示全屏切换按钮 */
		fullscreenable?: boolean | undefined;
		/** 受控/双向绑定的全屏状态 */
		fullscreen?: boolean | undefined;
		/** 是否垂直居中（默认 true） */
		alignCenter?: boolean | undefined;
		/** 非垂直居中时的顶部偏移（如 '100px' 或 80） */
		top?: number | string | undefined;
		/** 自定义层级 */
		zIndex?: number | undefined;
		/** 是否显示遮罩层（默认 true） */
		mask?: boolean | undefined;
		/** 是否允许 ESC 键关闭（默认 true） */
		escToClose?: boolean | undefined;
		/** W3C Open UI `<dialog closedby>` 渐进关闭策略（'any' 遮罩+ESC | 'closerequest' 仅ESC/按钮 | 'none' 锁定必须显式按钮关闭）。 */
		closedBy?: 'any' | 'closerequest' | 'none' | undefined;
		/** 简洁弹窗模式 */
		simple?: boolean | undefined;
		/** 打开后的回调 */
		afterOpen?: (() => void) | undefined;
		/** 关闭后的回调 */
		afterClose?: (() => void) | undefined;
	} = $props();

	const i18n = useTranslation();
	const effectiveLocale = $derived(
		resolveComponentLocale({
			configLocale: configActive ? config.locale : undefined,
			i18nLocale: i18n.locale,
		}),
	);
	const effectiveShowCloseButton = $derived(
		showCloseButton ??
			(typeof modalDefaults['closable'] === 'boolean'
				? modalDefaults['closable']
				: typeof modalDefaults['showCloseButton'] === 'boolean'
					? modalDefaults['showCloseButton']
					: true),
	);
	const effectiveClosedBy = $derived<'any' | 'closerequest' | 'none' | undefined>(
		closedBy ??
			(modalDefaults['closedBy'] === 'any' || modalDefaults['closedBy'] === 'closerequest' || modalDefaults['closedBy'] === 'none'
				? modalDefaults['closedBy']
				: undefined),
	);
	const effectiveCloseOnOverlay = $derived(
		closeOnOverlayClick ??
			maskClosable ??
			(effectiveClosedBy !== undefined
				? effectiveClosedBy === 'any'
				: typeof modalDefaults['maskClosable'] === 'boolean'
					? modalDefaults['maskClosable']
					: typeof modalDefaults['closeOnOverlayClick'] === 'boolean'
						? modalDefaults['closeOnOverlayClick']
						: true),
	);
	const effectiveDestroyOnClose = $derived(
		destroyOnClose ??
			unmountOnExit ??
			(typeof modalDefaults['destroyOnClose'] === 'boolean'
				? modalDefaults['destroyOnClose']
				: typeof modalDefaults['unmountOnExit'] === 'boolean'
					? modalDefaults['unmountOnExit']
					: true),
	);
	let hasOpened = $state(false);
	let offsetX = $state(0);
	let offsetY = $state(0);
	let overlayStackTick = $state(0);
	const backdropGuard = createDragSafeBackdropGuard();
	const dialogLayerToken = Symbol('svadmin-dialog-layer');
	const effectivePreventScroll = $derived(preventScrollProp ?? true);
	const isDialogTopmost = $derived.by(() => {
		void overlayStackTick;
		return isTopmostOverlayLayer(dialogLayerToken);
	});

	$effect(() => {
		return subscribeOverlayEscapeLayers(() => {
			overlayStackTick += 1;
		});
	});

	function trackOpen(_node: HTMLElement, isOpen: boolean) {
		let prevOpen = isOpen;
		let releaseScrollLock: (() => void) | null = null;
		let releaseEscapeLayer: (() => void) | null = null;

		const syncLocks = (active: boolean) => {
			if (active) {
				if (effectivePreventScroll && !releaseScrollLock) {
					releaseScrollLock = acquireBodyScrollLock();
				}
				if (!releaseEscapeLayer) {
					releaseEscapeLayer = pushOverlayEscapeLayer(dialogLayerToken);
				}
			} else {
				releaseScrollLock?.();
				releaseScrollLock = null;
				releaseEscapeLayer?.();
				releaseEscapeLayer = null;
			}
		};

		syncLocks(isOpen);
		if (isOpen) {
			backdropGuard.markOpened();
			if (!hasOpened) hasOpened = true;
			queueMicrotask(() => {
				if (prevOpen) afterOpen?.();
			});
		}
		return {
			update(nextOpen: boolean) {
				syncLocks(nextOpen);
				if (nextOpen && !prevOpen) {
					prevOpen = true;
					backdropGuard.markOpened();
					if (!hasOpened) hasOpened = true;
					queueMicrotask(() => {
						afterOpen?.();
					});
				} else if (!nextOpen && prevOpen) {
					prevOpen = false;
					offsetX = 0;
					offsetY = 0;
					queueMicrotask(() => {
						afterClose?.();
					});
				}
			},
			destroy() {
				syncLocks(false);
				if (prevOpen) {
					prevOpen = false;
					offsetX = 0;
					offsetY = 0;
					queueMicrotask(() => {
						afterClose?.();
					});
				}
			},
		};
	}
	const effectiveSize = $derived(
		size ?? (modalDefaults['size'] === 'sm' || modalDefaults['size'] === 'md' || modalDefaults['size'] === 'lg' ? modalDefaults['size'] : undefined),
	);
	const effectiveDraggable = $derived(
		draggable ?? (typeof modalDefaults['draggable'] === 'boolean' ? modalDefaults['draggable'] : false),
	);
	const effectiveFullscreenable = $derived(
		fullscreenable ?? (typeof modalDefaults['fullscreenable'] === 'boolean' ? modalDefaults['fullscreenable'] : false),
	);
	const effectiveAlignCenter = $derived(
		alignCenter ?? (typeof modalDefaults['alignCenter'] === 'boolean' ? modalDefaults['alignCenter'] : true),
	);
	const effectiveTop = $derived(
		top ?? (typeof modalDefaults['top'] === 'number' || typeof modalDefaults['top'] === 'string' ? modalDefaults['top'] : undefined),
	);
	const effectiveMask = $derived(
		mask ?? (typeof modalDefaults['mask'] === 'boolean' ? modalDefaults['mask'] : true),
	);
	const effectiveEscToClose = $derived(
		escToClose ??
			(effectiveClosedBy !== undefined
				? effectiveClosedBy !== 'none'
				: typeof modalDefaults['escToClose'] === 'boolean'
					? modalDefaults['escToClose']
					: true),
	);
	const effectiveSimple = $derived(
		simple ?? (typeof modalDefaults['simple'] === 'boolean' ? modalDefaults['simple'] : false),
	);
	const effectiveWidth = $derived(
		width ?? (typeof modalDefaults['width'] === 'number' || typeof modalDefaults['width'] === 'string' ? modalDefaults['width'] : undefined),
	);
	$effect(() => {
		if (!ref) return;
		if (effectiveClosedBy) ref.setAttribute('closedby', effectiveClosedBy);
		else ref.removeAttribute('closedby');
	});

	const mergedStyle = $derived.by(() => {
		const parts: string[] = [];
		if (zIndex !== undefined) {
			parts.push(`z-index: ${zIndex};`);
		}
		if (effectiveWidth !== undefined && !fullscreen) {
			parts.push(`width: ${typeof effectiveWidth === 'number' ? `${effectiveWidth}px` : effectiveWidth}; max-width: calc(100vw - 2rem);`);
		}
		if (!effectiveAlignCenter && !fullscreen && effectiveTop !== undefined) {
			const topVal = typeof effectiveTop === 'number' ? `${effectiveTop}px` : effectiveTop;
			parts.push(`top: ${topVal};`);
		}
		if (typeof styleProp === 'string' && styleProp.trim()) parts.push(styleProp.trim());
		if (effectiveDraggable && !fullscreen && (offsetX !== 0 || offsetY !== 0)) {
			const yAnchor = effectiveAlignCenter ? '-50%' : '0px';
			parts.push(`transform: translate(calc(-50% + ${offsetX}px), calc(${yAnchor} + ${offsetY}px));`);
		}
		return parts.join(' ') || undefined;
	});

	function handlePointerDown(event: PointerEvent) {
		backdropGuard.onContentPointerDown();
		if (!effectiveDraggable || fullscreen || event.button !== 0) return;
		const target = event.target instanceof HTMLElement ? event.target : null;
		if (!target) return;
		const header = target.closest('[data-slot="dialog-header"]');
		if (!header) return;
		if (target.closest('button, a, input, select, textarea, [data-slot="dialog-close"]')) return;
		event.preventDefault();
		const startX = event.clientX;
		const startY = event.clientY;
		const originX = offsetX;
		const originY = offsetY;
		const startRect = ref?.getBoundingClientRect();

		function onMove(moveEvent: PointerEvent) {
			let dx = moveEvent.clientX - startX;
			let dy = moveEvent.clientY - startY;
			if (startRect && typeof window !== 'undefined' && (startRect.width > 0 || startRect.height > 0)) {
				const minDx = -startRect.left;
				const maxDx = Math.max(minDx, window.innerWidth - startRect.right);
				const minDy = -startRect.top;
				const maxDy = Math.max(minDy, window.innerHeight - startRect.bottom);
				dx = Math.max(minDx, Math.min(maxDx, dx));
				dy = Math.max(minDy, Math.min(maxDy, dy));
			}
			offsetX = originX + dx;
			offsetY = originY + dy;
		}

		function onUp() {
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			window.removeEventListener('pointercancel', onUp);
		}

		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
		window.addEventListener('pointercancel', onUp);
	}
	const recipeClasses = $derived(dialogRecipe());
	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: 'Modal',
			props: { size: effectiveSize, loading, draggable: effectiveDraggable, fullscreen, simple: effectiveSimple },
			baseClasses: recipeClasses,
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles: slotStyles,
		}),
	);
</script>

<DialogPortal {...portalProps}>
	{#if effectiveMask}
		<DialogOverlay
			class={anatomy.classes.overlay}
			style={joinInlineStyles(zIndex !== undefined ? `z-index: ${zIndex - 1}` : undefined, anatomy.styles.overlay)}
			onpointerdown={(e) => backdropGuard.onBackdropPointerDown(e)}
			onpointerup={(e) => backdropGuard.onBackdropPointerUp(e)}
		/>
	{/if}
	<DialogPrimitive.Content
		bind:ref
		data-slot="dialog-content"
		data-dialog-size={effectiveSize}
		data-closedby={effectiveClosedBy}
		data-close-on-overlay={effectiveCloseOnOverlay ? 'true' : 'false'}
		data-destroy-on-close={effectiveDestroyOnClose ? 'true' : 'false'}
		data-loading={loading ? 'true' : undefined}
		data-draggable={effectiveDraggable ? 'true' : undefined}
		data-fullscreen={fullscreen ? 'true' : undefined}
		data-simple={effectiveSimple ? 'true' : undefined}
		data-align-center={effectiveAlignCenter ? 'true' : 'false'}
		data-watermark-inherit={watermarkOverlayStyle ? 'true' : undefined}
		aria-busy={loading ? 'true' : undefined}
		preventScroll={false}
		interactOutsideBehavior={effectiveCloseOnOverlay ? 'close' : 'ignore'}
		onInteractOutside={(event) => {
			if (!backdropGuard.shouldAllowDismiss(event)) {
				event.preventDefault();
				return;
			}
			userOnInteractOutside?.(event);
		}}
		escapeKeydownBehavior={effectiveEscToClose || !isDialogTopmost ? 'close' : 'ignore'}
		onEscapeKeydown={(event) => {
			if (!isTopmostOverlayLayer(dialogLayerToken)) {
				event.preventDefault();
				markSuppressedLowerEscape();
				return;
			}
			userOnEscapeKeydown?.(event);
		}}
		trapFocus={restProps.trapFocus ?? config.focusLock ?? true}
		forceMount={restProps.forceMount ?? (!effectiveDestroyOnClose && hasOpened)}
		style={joinInlineStyles(mergedStyle, anatomy.styles.content)}
		onpointerdown={handlePointerDown}
		class={cn(anatomy.classes.content, className)}
		{...restProps}
	>
		{#snippet child({ props, open: dialogOpen })}
			<div
				{...props}
				use:trackOpen={dialogOpen}
				hidden={!dialogOpen || undefined}
				inert={!dialogOpen || undefined}
				aria-hidden={!dialogOpen || undefined}
				data-state={dialogOpen ? 'open' : 'closed'}
			>
				{@render children?.()}
				{#if loading}
					<div
						class={anatomy.classes.loading}
						style={anatomy.styles.loading}
						role="status"
						aria-live="polite"
						data-dialog-loading-spinner
					>
						<Loader2 class="size-5 animate-spin text-primary" aria-hidden="true" />
					</div>
				{/if}
				{#if watermarkOverlayStyle}
					<div
						data-svadmin-watermark
						data-svadmin-watermark-overlay="true"
						aria-hidden="true"
						class="pointer-events-none absolute inset-0 select-none"
						style={watermarkOverlayStyle}
					></div>
				{/if}
				{#if effectiveFullscreenable}
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						class={anatomy.classes.fullscreen}
						style={anatomy.styles.fullscreen}
						data-dialog-fullscreen-toggle
						aria-label={componentText(i18n, effectiveLocale, fullscreen ? 'dialog.exitFullscreen' : 'dialog.fullscreen', config.localeMessages)}
						aria-pressed={fullscreen}
						onclick={() => {
							fullscreen = !fullscreen;
						}}
					>
						{#if fullscreen}
							<Minimize2 class="size-4" />
						{:else}
							<Maximize2 class="size-4" />
						{/if}
					</Button>
				{/if}
				{#if effectiveShowCloseButton}
					<DialogPrimitive.Close data-slot="dialog-close">
						{#snippet child({ props: closeProps })}
							<Button variant="ghost" class={anatomy.classes.close} style={anatomy.styles.close} size="icon-sm" {...closeProps}>
								<XIcon />
								<span class="svadmin-sr-only">{componentText(i18n, effectiveLocale, 'common.close', config.localeMessages)}</span>
							</Button>
						{/snippet}
					</DialogPrimitive.Close>
				{/if}
			</div>
		{/snippet}
	</DialogPrimitive.Content>
</DialogPortal>
