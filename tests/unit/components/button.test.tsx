import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";

describe("Button", () => {
  it("defaults to type=button and primary styles", () => {
    render(<Button>Save</Button>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn).toHaveAttribute("type", "button");
    expect(btn.className).toContain("bg-pad-deep");
  });

  it("renders as the child element with asChild", () => {
    render(
      <Button asChild variant="secondary">
        <a href="/host">List your place</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "List your place" });
    expect(link).toHaveAttribute("href", "/host");
    expect(link.className).toContain("border-pond-ink");
  });
});
