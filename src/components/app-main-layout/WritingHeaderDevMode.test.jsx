import React from "react";
import "@testing-library/jest-dom/vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { mockInvoke } = vi.hoisted(() => {
  const invoke = vi.fn().mockResolvedValue({ isDev: false, env: "PROD" });
  if (typeof window !== "undefined") {
    window.__TAURI_INTERNALS__ = { invoke };
  }
  return { mockInvoke: invoke };
});

import WritingHeader from "./WritingHeader";

vi.mock("./WindowControls", () => ({
  default: () => <div data-testid="window-controls" />,
}));

describe("WritingHeader Dev Mode styling", () => {
  beforeEach(() => {
    mockInvoke.mockReset();
    window.__TAURI_INTERNALS__ = { invoke: mockInvoke };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("applies muted gray background, DEV badge, and hides app icon in Tauri Dev mode", async () => {
    mockInvoke.mockResolvedValue({
      isDev: true,
      env: "DEV",
      vaultPath: "C:\\Users\\Test\\Documents\\RavenStudio-Dev",
    });

    const { container } = render(<WritingHeader activeTab="canvas" />);

    await waitFor(() => {
      expect(screen.getByTestId("dev-mode-badge")).toBeInTheDocument();
    });
    const header = container.querySelector("header");
    expect(header).toHaveAttribute("data-dev-mode", "true");
    expect(header.className).toContain("bg-[#2c2c30]");
    expect(screen.queryByAltText("Raven Studio")).not.toBeInTheDocument();
  });

  it("keeps standard dark header when running in Prod mode", async () => {
    mockInvoke.mockResolvedValue({
      isDev: false,
      env: "PROD",
      vaultPath: "C:\\Users\\Test\\Documents\\RavenStudio-Prod",
    });

    const { container } = render(<WritingHeader activeTab="writing" />);

    await waitFor(() => {
      expect(mockInvoke).toHaveBeenCalledWith(
        "raven_ipc_command",
        expect.objectContaining({ channel: "system:get-env" })
      );
    });
    expect(screen.queryByTestId("dev-mode-badge")).not.toBeInTheDocument();
    const header = container.querySelector("header");
    expect(header).toHaveAttribute("data-dev-mode", "false");
    expect(header.className).toContain("bg-[#0d0d0d]");
  });
});
