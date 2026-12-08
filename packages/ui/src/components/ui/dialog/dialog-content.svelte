<script lang="ts">
	import { Dialog as DialogPrimitive } from "bits-ui";
	import { useTranslation } from '@svadmin/core/i18n';
	import DialogPortal from "./dialog-portal.svelte";
	import type { Snippet } from "svelte";
	import DialogOverlay from "./dialog-overlay.svelte";
	import { cn, type WithoutChildrenOrChild } from "../../../utils.js";
	import type { ComponentProps } from "svelte";
	import { Button } from "../../ui/button/index.js";
	import { useComponentConfig } from "../../ConfigProvider.svelte";
	import { componentText } from "../../component-messages.js";
	import { Maximize2, Minimize2 } from '@lucide/svelte';
	import XIcon from '@lucide/svelte/icons/x';

	const config = useComponentConfig();
	const modalDefaults = $derived((config.componentDefaults?.Modal ?? {}) as Record<string, unknown>);

	let {
		ref = $bindable(null),
		class: className,
		style: styleProp,
		portalProps,
		children,
		showCloseButton = true,
		closeOnOverlayClick,
		size,
		width,
		loading = false,
		draggable,
		fullscreenable,
		fullscreen = $bindable(false),
		alignCenter,
		top,
		mask,
		escToClose,
		simple,
		...restProps
	}: WithoutChildrenOrChild<DialogPrimitive.ContentProps> & {
		portalProps?: WithoutChildrenOrChild<ComponentProps<typeof DialogPortal>>;
		children: Snippet;
		showCloseButton?: boolean;
		/** 信息展示可点遮罩关闭。录入表单应传 false。 */
		closeOnOverlayClick?: boolean;
		/** 建议宽度：400 / 520 / 720。不传则保持现有默认宽度。 */
		size?: 'sm' | 'md' | 'lg';
		/** 自定义宽度（支持 number px 或 CSS 长度字符串） */
		width?: number | string;
		/** 加载中时正文区保持最小高度，避免标题和按钮跳动。 */
		loading?: boolean;
		/** 允许拖动标题栏移动弹窗位置 */
		draggable?: boolean;
		/** 显示全屏切换按钮 */
		fullscreenable?: boolean;
		/** 受控/双向绑定的全屏状态 */
		fullscreen?: boolean;
		/** 是否垂直居中（默认 true） */
		alignCenter?: boolean;
		/** 非垂直居中时的顶部偏移（如 '100px' 或 80） */
		top?: number | string;
		/** 是否显示遮罩层（默认 true） */
		mask?: boolean;
		/** 是否允许 ESC 键关闭（默认 true） */
		escToClose?: boolean;
		/** 简洁弹窗模式 */
		simple?: boolean;
	} = $props();

	const i18n = useTranslation();
	const effectiveCloseOnOverlay = $derived(
		closeOnOverlayClick ?? (typeof modalDefaults['closeOnOverlayClick'] === 'boolean' ? modalDefaults['closeOnOverlayClick'] : true),
	);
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
		escToClose ?? (typeof modalDefaults['escToClose'] === 'boolean' ? modalDefaults['escToClose'] : true),
	);
	const effectiveSimple = $derived(
		simple ?? (typeof modalDefaults['simple'] === 'boolean' ? modalDefaults['simple'] : false),
	);
	const effectiveWidth = $derived(
		width ?? (typeof modalDefaults['width'] === 'number' || typeof modalDefaults['width'] === 'string' ? modalDefaults['width'] : undefined),
	);

	let offsetX = $state(0);
	let offsetY = $state(0);

	const mergedStyle = $derived.by(() => {
		const parts: string[] = [];
		if (effectiveWidth !== undefined && !fullscreen) {
			parts.push(`width: ${typeof effectiveWidth === 'number' ? `${effectiveWidth}px` : effectiveWidth}; max-width: calc(100vw - 2rem);`);
		}
		if (!effectiveAlignCenter && !fullscreen) {
			const topVal = effectiveTop !== undefined
				? (typeof effectiveTop === 'number' ? `${effectiveTop}px` : effectiveTop)
				: '64px';
			parts.push(`top: ${topVal}; transform: translate(-50%, 0);`);
		}
		if (typeof styleProp === 'string' && styleProp.trim()) parts.push(styleProp.trim());
		if (effectiveDraggable && !fullscreen && (offsetX !== 0 || offsetY !== 0)) {
			const yAnchor = effectiveAlignCenter ? '-50%' : '0px';
			parts.push(`transform: translate(calc(-50% + ${offsetX}px), calc(${yAnchor} + ${offsetY}px));`);
		}
		return parts.join(' ') || undefined;
	});

	function handlePointerDown(event: PointerEvent) {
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

		function onMove(moveEvent: PointerEvent) {
			offsetX = originX + (moveEvent.clientX - startX);
			offsetY = originY + (moveEvent.clientY - startY);
		}

		function onUp() {
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
		}

		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
	}
</script>

<DialogPortal {...portalProps}>
	{#if effectiveMask}
		<DialogOverlay />
	{/if}
	<DialogPrimitive.Content
		bind:ref
		data-slot="dialog-content"
		data-dialog-size={effectiveSize}
		data-close-on-overlay={effectiveCloseOnOverlay ? 'true' : 'false'}
		data-loading={loading ? 'true' : undefined}
		data-draggable={effectiveDraggable ? 'true' : undefined}
		data-fullscreen={fullscreen ? 'true' : undefined}
		data-simple={effectiveSimple ? 'true' : undefined}
		aria-busy={loading ? 'true' : undefined}
		interactOutsideBehavior={effectiveCloseOnOverlay ? 'close' : 'ignore'}
		escapeKeydownBehavior={effectiveEscToClose ? 'close' : 'ignore'}
		style={mergedStyle}
		onpointerdown={handlePointerDown}
		class={cn(
			"svadmin-dialog-content",
			className
		)}
		{...restProps}
	>
		{@render children?.()}
		{#if effectiveFullscreenable}
			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				class="svadmin-dialog-fullscreen"
				data-dialog-fullscreen-toggle
				aria-label={componentText(i18n, i18n.locale, fullscreen ? 'dialog.exitFullscreen' : 'dialog.fullscreen', config.localeMessages)}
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
		{#if showCloseButton}
			<DialogPrimitive.Close data-slot="dialog-close">
				{#snippet child({ props })}
					<Button variant="ghost" class="svadmin-dialog-dismiss absolute top-2 end-2" size="icon-sm" {...props}>
						<XIcon  />
						<span class="svadmin-sr-only">{i18n.t('common.close')}</span>
					</Button>
				{/snippet}
			</DialogPrimitive.Close>
		{/if}
	</DialogPrimitive.Content>
</DialogPortal>
