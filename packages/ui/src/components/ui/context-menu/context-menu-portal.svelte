<script lang="ts">
	import { ContextMenu as ContextMenuPrimitive } from "bits-ui";
	import PopupPortal from "../popup-portal.svelte";

	let { ...restProps }: ContextMenuPrimitive.PortalProps = $props();
</script>

<PopupPortal {...restProps} />
