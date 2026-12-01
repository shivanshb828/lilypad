import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/motion/use-prefers-reduced-motion", () => ({
  usePrefersReducedMotion: vi.fn(() => false),
}));

import { ClipReveal } from "@/components/motion/clip-reveal";
import { LineReveal } from "@/components/motion/line-reveal";
import { usePrefersReducedMotion } from "@/components/motion/use-prefers-reduced-motion";

describe("ClipReveal", () => {
  it("renders children and starts clipped when motion is allowed", () => {
    vi.mocked(usePrefersReducedMotion).mockReturnValue(false);
    render(
      <ClipReveal data-testid="reveal">
        <p>Hello</p>
      </ClipReveal>,
    );
    const el = screen.getByTestId("reveal");
    expect(screen.getByText("Hello")).toBeInTheDocument();
    // The observed wrapper is never clipped; the inner layer carries the clip-path.
    expect(el.style.clipPath).toBe("");
    const inner = el.firstElementChild as HTMLElement;
    expect(inner.style.clipPath).toMatch(/^inset\(100% 0%( 0%)?( 0%)?\)$/);
  });

  it("falls back to an opacity fade under reduced motion", () => {
    vi.mocked(usePrefersReducedMotion).mockReturnValue(true);
    render(
      <ClipReveal data-testid="reveal">
        <p>Hello</p>
      </ClipReveal>,
    );
    const el = screen.getByTestId("reveal");
    const inner = el.firstElementChild as HTMLElement;
    expect(inner.style.clipPath).toBe("");
    expect(inner.style.opacity).toBe("0");
  });
});

describe("LineReveal", () => {
  it("wraps every line in a mask", () => {
    vi.mocked(usePrefersReducedMotion).mockReturnValue(false);
    const { container } = render(<LineReveal as="h1" lines={["One", "Two", "Three"]} />);
    expect(container.querySelectorAll(".line-mask")).toHaveLength(3);
    expect(container.querySelector("h1")).toHaveTextContent("OneTwoThree");
  });
});
