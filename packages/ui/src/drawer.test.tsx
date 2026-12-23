import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it } from "vite-plus/test";
import { Drawer } from "./drawer.tsx";

/** A page with two things to open: closing gives the focus to "Heading", not to what opened it. */
function Page() {
  const [room, setRoom] = useState<HTMLDivElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div ref={setRoom}>
      <h1 ref={heading} tabIndex={-1}>
        Heading
      </h1>
      <button type="button" onClick={() => setOpened("First")}>
        Open first
      </button>
      <button type="button" onClick={() => setOpened("Second")}>
        Open second
      </button>
      <Drawer
        open={opened !== null}
        onClose={() => setOpened(null)}
        title={opened}
        closeLabel="Close"
        room={room}
        returnFocus={() => heading.current}
      >
        Details
      </Drawer>
    </div>
  );
}

const focused = () => document.activeElement;

describe("Drawer", () => {
  it("is a dialog named by its title, which takes the focus when it opens", async () => {
    render(<Page />);
    await userEvent.click(screen.getByRole("button", { name: "Open first" }));
    const drawer = screen.getByRole("dialog", { name: "First" });
    await waitFor(() => expect(focused()).toBe(drawer));
  });

  it("leaves the rest of the page in use, and stays open while it is", async () => {
    render(<Page />);
    await userEvent.click(screen.getByRole("button", { name: "Open first" }));
    await userEvent.click(screen.getByRole("heading", { name: "Heading" }));
    expect(screen.getByRole("dialog", { name: "First" })).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Open second" }));
    expect(screen.getByRole("dialog", { name: "Second" })).toBeTruthy();
  });

  it.each([
    ["Escape", () => userEvent.keyboard("{Escape}")],
    ["its button", () => userEvent.click(screen.getByRole("button", { name: "Close" }))],
  ])("closes with %s, and gives the focus where it is told", async (_, close) => {
    render(<Page />);
    await userEvent.click(screen.getByRole("button", { name: "Open first" }));
    await waitFor(() => expect(focused()).toBe(screen.getByRole("dialog")));
    await close();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(focused()).toBe(screen.getByRole("heading", { name: "Heading" })));
  });

  it("leaves the focus alone when it is already elsewhere on the page", async () => {
    render(<Page />);
    await userEvent.click(screen.getByRole("button", { name: "Open first" }));
    await waitFor(() => expect(focused()).toBe(screen.getByRole("dialog")));
    const other = screen.getByRole("button", { name: "Open second" });
    other.focus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(focused()).toBe(other);
  });
});
