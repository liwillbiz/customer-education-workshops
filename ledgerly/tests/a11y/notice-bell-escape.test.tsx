import { beforeEach, describe, expect, it, vi } from "vitest";

// No DOM library is installed, so run the component's hooks against a small stub
// and drive the keydown listener it registers on `document`.
const harness = vi.hoisted(() => ({
  open: false,
  setOpen: undefined as unknown as (value: unknown) => void,
  refs: [] as { current: unknown }[],
  cleanups: [] as (() => void)[],
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: () => [harness.open, harness.setOpen],
    useRef: (initial: unknown = null) => {
      const ref = { current: initial };
      harness.refs.push(ref);
      return ref;
    },
    useEffect: (effect: () => void | (() => void)) => {
      const cleanup = effect();
      if (cleanup) harness.cleanups.push(cleanup);
    },
  };
});

const { NoticeBell } = await import("@/components/notice-bell");

type Listener = (event: unknown) => void;

let listeners: Record<string, Listener>;
let removed: string[];
let setOpen: ReturnType<typeof vi.fn>;
let trigger: { focus: ReturnType<typeof vi.fn> };
let panelLink: object;
let active: unknown;
let outside: object;

function mount(open: boolean) {
  harness.open = open;
  harness.refs.length = 0;
  harness.cleanups.length = 0;
  setOpen = vi.fn();
  harness.setOpen = setOpen as unknown as (value: unknown) => void;
  trigger = { focus: vi.fn() };
  NoticeBell({ openDisputeCount: 0, openDisputes: [] });
  // Refs are created in order: root, then the trigger button.
  // The root "contains" the trigger and the panel link, not the outside element.
  harness.refs[0].current = {
    contains: (node: unknown) => node === trigger || node === panelLink,
  };
  harness.refs[1].current = trigger;
}

beforeEach(() => {
  listeners = {};
  removed = [];
  panelLink = {};
  outside = {};
  active = null;
  vi.stubGlobal("document", {
    get activeElement() {
      return active;
    },
    addEventListener: (type: string, listener: Listener) => {
      listeners[type] = listener;
    },
    removeEventListener: (type: string) => {
      removed.push(type);
    },
  });
});

describe("NoticeBell Escape handling", () => {
  it("closes the panel and returns focus to the exceptions button when focus was in the panel", () => {
    mount(true);
    active = panelLink;
    listeners.keydown({ key: "Escape" });
    expect(setOpen).toHaveBeenCalledWith(false);
    expect(trigger.focus).toHaveBeenCalledTimes(1);
  });

  it("keeps focus on the button when Escape is pressed while the button is focused", () => {
    mount(true);
    active = trigger;
    listeners.keydown({ key: "Escape" });
    expect(setOpen).toHaveBeenCalledWith(false);
    expect(trigger.focus).toHaveBeenCalledTimes(1);
  });

  it("closes the panel without moving focus when focus is elsewhere on the page", () => {
    mount(true);
    active = outside;
    listeners.keydown({ key: "Escape" });
    expect(setOpen).toHaveBeenCalledWith(false);
    expect(trigger.focus).not.toHaveBeenCalled();
  });

  it("does not steal focus when Escape is pressed while the panel is closed", () => {
    mount(false);
    active = panelLink;
    listeners.keydown({ key: "Escape" });
    expect(setOpen).not.toHaveBeenCalled();
    expect(trigger.focus).not.toHaveBeenCalled();
  });

  it("ignores other keys", () => {
    mount(true);
    active = panelLink;
    listeners.keydown({ key: "Enter" });
    expect(setOpen).not.toHaveBeenCalled();
    expect(trigger.focus).not.toHaveBeenCalled();
  });

  it("removes both document listeners on cleanup", () => {
    mount(true);
    harness.cleanups.forEach((cleanup) => cleanup());
    expect(removed.sort()).toEqual(["keydown", "pointerdown"]);
  });
});
