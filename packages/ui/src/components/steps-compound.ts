import type { Component, ComponentProps } from 'svelte';
import StepsBase, { type StepItem } from './Steps.svelte';

export type StepsStepProps = StepItem & { class?: string };

const StepsStep = ((anchorOrPayload: unknown, props: StepsStepProps = {} as StepsStepProps) => {
  const proxiedProps = new Proxy(props ?? ({} as StepsStepProps), {
    get(target, key, receiver) {
      if (key === 'items') {
        const existing = Reflect.get(target, 'items', receiver);
        if (Array.isArray(existing)) return existing;
        return [
          {
            id: target.id,
            title: target.title ?? '',
            subTitle: target.subTitle,
            subtitle: target.subtitle,
            description: target.description,
            icon: target.icon,
            disabled: target.disabled,
            status: target.status,
          },
        ];
      }
      if (key === 'current') {
        const existing = Reflect.get(target, 'current', receiver);
        if (existing !== undefined) return existing;
        return target.status === 'finish' ? 1 : 0;
      }
      return Reflect.get(target, key, receiver);
    },
    has(target, key) {
      return key === 'items' || key === 'current' || key in target;
    },
  });
  return (StepsBase as unknown as (a: unknown, p: ComponentProps<typeof StepsBase>) => unknown)(
    anchorOrPayload,
    proxiedProps as unknown as ComponentProps<typeof StepsBase>,
  );
}) as unknown as Component<StepsStepProps>;

type StepsBaseComponent = Component<ComponentProps<typeof StepsBase>>;

export const Steps: StepsBaseComponent & {
  Step: Component<StepsStepProps>;
} = Object.assign(StepsBase as StepsBaseComponent, {
  Step: StepsStep,
});
