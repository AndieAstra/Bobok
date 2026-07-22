import type { Dir } from "./types";

type DirHandler = (dir: Dir) => void;

export class Input {
  private queue: Dir[] = [];
  private onDir: DirHandler | null = null;
  private swipeStart: { x: number; y: number } | null = null;
  private readonly minSwipe = 28;

  constructor() {
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("touchstart", this.onTouchStart, { passive: true });
    window.addEventListener("touchend", this.onTouchEnd, { passive: true });

    const pad = document.getElementById("touch-pad");
    pad?.querySelectorAll<HTMLButtonElement>("[data-dir]").forEach((btn) => {
      const fire = (e: Event) => {
        e.preventDefault();
        const dir = btn.dataset.dir as Dir;
        this.push(dir);
      };
      btn.addEventListener("pointerdown", fire);
    });

    if (window.matchMedia("(pointer: coarse)").matches) {
      document.getElementById("touch-pad")?.classList.add("visible");
    }
  }

  setHandler(handler: DirHandler | null): void {
    this.onDir = handler;
  }

  consume(): Dir | null {
    return this.queue.shift() ?? null;
  }

  clear(): void {
    this.queue.length = 0;
  }

  dispose(): void {
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("touchstart", this.onTouchStart);
    window.removeEventListener("touchend", this.onTouchEnd);
  }

  private push(dir: Dir): void {
    if (this.queue.length < 2) this.queue.push(dir);
    this.onDir?.(dir);
  }

  private onKey = (e: KeyboardEvent): void => {
    const map: Record<string, Dir> = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
      w: "up",
      W: "up",
      s: "down",
      S: "down",
      a: "left",
      A: "left",
      d: "right",
      D: "right",
    };
    const dir = map[e.key];
    if (!dir) return;
    e.preventDefault();
    this.push(dir);
  };

  private onTouchStart = (e: TouchEvent): void => {
    const t = e.changedTouches[0];
    if (!t) return;
    // Ignore pad buttons (they have their own handlers)
    const target = e.target as HTMLElement | null;
    if (target?.closest?.(".touch-btn, .cta, .overlay")) return;
    this.swipeStart = { x: t.clientX, y: t.clientY };
  };

  private onTouchEnd = (e: TouchEvent): void => {
    if (!this.swipeStart) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - this.swipeStart.x;
    const dy = t.clientY - this.swipeStart.y;
    this.swipeStart = null;
    if (Math.hypot(dx, dy) < this.minSwipe) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.push(dx > 0 ? "right" : "left");
    } else {
      this.push(dy > 0 ? "down" : "up");
    }
  };
}
