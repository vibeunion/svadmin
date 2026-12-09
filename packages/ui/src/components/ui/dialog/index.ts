import Root from "./dialog.svelte";
import Portal from "./dialog-portal.svelte";
import Title from "./dialog-title.svelte";
import Footer from "./dialog-footer.svelte";
import Header from "./dialog-header.svelte";
import Overlay from "./dialog-overlay.svelte";
import Content from "./dialog-content.svelte";
import Description from "./dialog-description.svelte";
import Trigger from "./dialog-trigger.svelte";
import Close from "./dialog-close.svelte";
import { modalConfirm, useModal, createModalController } from "../../modal-confirm.svelte.js";

const confirm = modalConfirm.confirm;
const info = modalConfirm.info;
const success = modalConfirm.success;
const warning = modalConfirm.warning;
const error = modalConfirm.error;
const destroyAll = modalConfirm.destroyAll;

export {
	Root,
	Title,
	Portal,
	Footer,
	Header,
	Trigger,
	Overlay,
	Content,
	Description,
	Close,
	//
	Root as Dialog,
	Title as DialogTitle,
	Portal as DialogPortal,
	Footer as DialogFooter,
	Header as DialogHeader,
	Trigger as DialogTrigger,
	Overlay as DialogOverlay,
	Content as DialogContent,
	Description as DialogDescription,
	Close as DialogClose,
	// 命令式 Modal 静态命名空间与上下文钩子
	confirm,
	info,
	success,
	warning,
	error,
	destroyAll,
	useModal,
	createModalController,
};
