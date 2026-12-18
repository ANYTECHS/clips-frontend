import { afterEach, describe, expect, it, vi } from "vitest";

function mockBrowser(storedTheme: string | null = "dark") {
  const storageListeners: Array<(event: StorageEvent) => void> = [];
  const localStorage = {
    getItem: vi.fn(() => storedTheme),
    setItem: vi.fn(),
  };
  const windowMock = {
    localStorage,
    matchMedia: vi.fn(() => ({ matches: false })),
    addEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === "storage" && typeof listener === "function") {
        storageListeners.push(listener as (event: StorageEvent) => void);
      }
    }),
    dispatchEvent: vi.fn(),
  };
  const documentMock = {
    documentElement: {
      classList: { toggle: vi.fn() },
      style: { colorScheme: "" },
    },
  };
  vi.stubGlobal("window", windowMock);
  vi.stubGlobal("document", documentMock);
  return { localStorage, storageListeners };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("theme memoization", () => {
  it("reads localStorage only once for the initial theme", async () => {
    const { localStorage } = mockBrowser();
    const { getTheme } = await import("../../lib/theme");

    expect(getTheme()).toBe("dark");
    expect(getTheme()).toBe("dark");
    expect(localStorage.getItem).toHaveBeenCalledTimes(1);
  });

  it("updates the cached theme when another tab changes storage", async () => {
    const { localStorage, storageListeners } = mockBrowser();
    const { getTheme } = await import("../../lib/theme");

    expect(getTheme()).toBe("dark");
    storageListeners[0]({
      key: "clipcash_theme",
      newValue: "light",
    } as StorageEvent);

    expect(getTheme()).toBe("light");
    expect(localStorage.getItem).toHaveBeenCalledTimes(1);
  });
});
