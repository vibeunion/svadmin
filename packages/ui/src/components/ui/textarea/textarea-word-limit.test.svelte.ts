import { describe, it, expect, afterEach } from "vitest";
import { render, fireEvent, screen } from "@testing-library/svelte";
import { setLocale } from "../../../../test/legacy-locale";
import TextareaWordLimitHarness from "../../../../test/fixtures/TextareaWordLimitHarness.svelte";

afterEach(() => {
  setLocale("en");
});

describe("Textarea Word Limit and Clear Enhancements", () => {
  it("renders character count limit and allows clearing text", async () => {
    const { container } = render(TextareaWordLimitHarness, {
      props: {
        value: "Hello world",
        maxLength: 50,
        showWordLimit: true,
        allowClear: true,
      },
    });

    const wrapper = container.querySelector('[data-slot="textarea-wrapper"]');
    expect(wrapper).not.toBeNull();

    const limitEl = container.querySelector('[data-slot="textarea-word-limit"]');
    expect(limitEl).not.toBeNull();
    expect(limitEl?.textContent?.trim()).toBe("11 / 50");

    const textarea = container.querySelector("textarea");
    expect(textarea?.value).toBe("Hello world");

    const clearBtn = screen.getByRole("button", { name: "Clear textarea" });
    expect(clearBtn).not.toBeNull();

    await fireEvent.click(clearBtn);
    expect(textarea?.value).toBe("");
  });

  it("supports standard HTML maxlength attribute for word limit and error state", () => {
    const { container } = render(TextareaWordLimitHarness, {
      props: {
        value: "12345",
        maxlength: 5,
        showWordLimit: true,
        allowClear: false,
      },
    });

    const textarea = container.querySelector("textarea");
    expect(textarea?.getAttribute("maxlength")).toBe("5");

    const limitEl = container.querySelector('[data-slot="textarea-word-limit"]');
    expect(limitEl?.textContent?.trim()).toBe("5 / 5");
    expect(limitEl?.getAttribute("data-limit-state")).toBe("error");
  });

  it("localizes clear button label and supports explicit clearLabel override", () => {
    setLocale("zh-CN");
    const localized = render(TextareaWordLimitHarness, {
      props: {
        value: "待清空",
        maxlength: 20,
        showWordLimit: true,
        allowClear: true,
      },
    });
    expect(screen.getByRole("button", { name: "清空输入" })).toBeTruthy();
    localized.unmount();

    render(TextareaWordLimitHarness, {
      props: {
        value: "待清空",
        maxlength: 20,
        showWordLimit: true,
        allowClear: true,
        clearLabel: "重置备注",
      },
    });
    expect(screen.getByRole("button", { name: "重置备注" })).toBeTruthy();
  });
});
