<script lang="ts">
  import App from '../src/components/App.svelte';
  import { Modal } from '../src/components/modal-compound.js';
  import { Drawer } from '../src/components/drawer-compound.js';
  import DrawerForm from '../src/components/DrawerForm.svelte';
  import Button from '../src/components/ui/button/button.svelte';
  import Input from '../src/components/ui/input/input.svelte';
  import { useApp } from '../src/components/app-context.svelte.js';

  type StoryKind = 'modal-compound-static' | 'drawer-declarative-hooks';

  let { kind = 'modal-compound-static' }: { kind?: StoryKind } = $props();

  let declarativeModalOpen = $state(false);
  let compoundModalOpen = $state(false);
  let modalStatus = $state('Idle');

  let declarativeDrawerOpen = $state(false);
  let drawerPlacement = $state<'left' | 'right' | 'top' | 'bottom'>('right');
  let drawerStatus = $state('Idle');
  let formTitle = $state('');

  function HookDemoControls() {
    return null;
  }
  void HookDemoControls;
</script>

{#snippet innerDemo()}
  {@const app = useApp()}
  {#if kind === 'modal-compound-static'}
    <div class="space-y-4 p-4" data-story="modal-compound-static">
      <div class="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onclick={() => { declarativeModalOpen = true; }}>
          Declarative Modal
        </Button>
        <Button type="button" size="sm" variant="outline" onclick={() => { compoundModalOpen = true; }}>
          Compound Modal.Root
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onclick={() => {
            Modal.confirm({
              title: 'Static Modal.confirm',
              content: 'Proceed with production configuration sync?',
              onOk: async () => {
                await new Promise((r) => setTimeout(r, 150));
                modalStatus = 'Confirmed via Modal.confirm';
              },
              onCancel: () => {
                modalStatus = 'Cancelled static confirm';
              },
            });
          }}
        >
          Static Modal.confirm()
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onclick={() => {
            Modal.info({ title: 'Modal.info', content: 'Context-free info notification dialog.' });
          }}
        >
          Static Modal.info()
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onclick={() => {
            app.modal.warning({
              title: 'Scoped useApp().modal',
              content: 'Bound to the enclosing <App> queue.',
              onOk: () => { modalStatus = 'Acknowledged via useApp().modal'; },
            });
          }}
        >
          Hook useApp().modal
        </Button>
      </div>
      <div class="text-xs font-mono text-muted-foreground">Status: {modalStatus}</div>

      <Modal
        bind:open={declarativeModalOpen}
        title="Declarative Async Modal"
        draggable
        fullscreenable
        onOk={async () => {
          await new Promise((r) => setTimeout(r, 150));
          modalStatus = 'Saved declarative modal';
        }}
      >
        <p class="text-sm text-muted-foreground">
          Supports draggable header, fullscreen toggle, and async onOk loading state.
        </p>
      </Modal>

      <Modal.Root bind:open={compoundModalOpen}>
        <Modal.Content size="md">
          <Modal.Header>
            <Modal.Title>Compound Modal.Root + Modal.Content</Modal.Title>
            <Modal.Description>Composable primitive slots on top of Modal.</Modal.Description>
          </Modal.Header>
          <p class="py-2 text-sm">Fine-grained control over header, body, and footer.</p>
          <Modal.Footer>
            <Button type="button" variant="outline" onclick={() => { compoundModalOpen = false; }}>
              Close
            </Button>
          </Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    </div>
  {:else}
    <div class="space-y-4 p-4" data-story="drawer-declarative-hooks">
      <div class="flex flex-wrap items-center gap-2">
        {#each (['right', 'left', 'top', 'bottom'] as const) as side (side)}
          <Button
            type="button"
            size="sm"
            variant={drawerPlacement === side ? 'default' : 'outline'}
            onclick={() => {
              drawerPlacement = side;
              declarativeDrawerOpen = true;
            }}
          >
            Open {side} Drawer
          </Button>
        {/each}

        <DrawerForm
          title="Hooked DrawerForm"
          triggerText="Open DrawerForm"
          onFinish={async (values) => {
            drawerStatus = `Submitted: ${JSON.stringify(values)}`;
            app.message.success('DrawerForm submitted');
            return true;
          }}
        >
          <div class="space-y-2">
            <label class="text-xs font-medium" for="story-drawer-title">Workspace Name</label>
            <Input id="story-drawer-title" name="workspace" bind:value={formTitle} placeholder="Enter workspace name" />
          </div>
        </DrawerForm>
      </div>
      <div class="text-xs font-mono text-muted-foreground">Status: {drawerStatus}</div>

      <Drawer
        bind:open={declarativeDrawerOpen}
        title={`Declarative ${drawerPlacement} Drawer`}
        placement={drawerPlacement}
        resizable
        onOk={async () => {
          await new Promise((r) => setTimeout(r, 120));
          drawerStatus = `Confirmed ${drawerPlacement} drawer`;
        }}
      >
        {#snippet extra()}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onclick={() => {
              app.notification.info({ title: 'Drawer Hook', description: `Active placement: ${drawerPlacement}` });
            }}
          >
            Notify
          </Button>
        {/snippet}
        <p class="text-sm text-muted-foreground">
          Supports 4 placements (left/right/top/bottom), edge resizing, extra header actions, and app feedback hooks.
        </p>
      </Drawer>
    </div>
  {/if}
{/snippet}

<App>
  {@render innerDemo()}
</App>
