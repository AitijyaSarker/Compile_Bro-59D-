import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { AlgorithmVisualizer } from "../components/visualizer/AlgorithmVisualizer";

/* Mock Monaco Editor for App navigation test */
vi.mock("@monaco-editor/react", () => ({
  default: ({
    value,
    onChange,
  }: {
    value: string;
    onChange?: (val: string | undefined) => void;
  }) => (
    <textarea
      aria-label="Mini-language source code editor"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
}));

const originalFetch = globalThis.fetch;

afterEach(() => {
  vi.useRealTimers();
  globalThis.fetch = originalFetch;
  window.location.hash = "";
  vi.restoreAllMocks();
});

describe("App Navigation & Algorithm Visualizer (Milestone 3)", () => {
  it("switches between Compiler Studio and Algorithm Visualizer while preserving Compiler Studio state", () => {
    globalThis.fetch = vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ ok: true, compilerAvailable: true }), { status: 200 })
      )
    ) as typeof fetch;

    render(<App />);

    const compilerTab = screen.getByRole("tab", { name: /^Compiler Studio$/i });
    const visualizerTab = screen.getByRole("tab", { name: /^Algorithm Visualizer$/i });

    expect(compilerTab).toHaveAttribute("aria-selected", "true");
    const editor = screen.getByLabelText(/Mini-language source code editor/i) as HTMLTextAreaElement;
    fireEvent.change(editor, { target: { value: "int keepMe;" } });

    fireEvent.click(visualizerTab);
    expect(visualizerTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: /Algorithm Visualizer/i })).toBeInTheDocument();

    fireEvent.click(compilerTab);
    expect(compilerTab).toHaveAttribute("aria-selected", "true");
    expect(
      (screen.getByLabelText(/Mini-language source code editor/i) as HTMLTextAreaElement).value
    ).toBe("int keepMe;");
  });

  it("renders all seven algorithms and updates learning metadata on selection", () => {
    render(<AlgorithmVisualizer />);

    for (const name of [
      "Bubble Sort",
      "Selection Sort",
      "Insertion Sort",
      "Merge Sort",
      "Quick Sort",
      "Linear Search",
      "Binary Search",
    ]) {
      expect(screen.getByRole("button", { name: new RegExp(name, "i") })).toBeInTheDocument();
    }

    fireEvent.click(screen.getByRole("button", { name: /Merge Sort/i }));
    expect(screen.getByRole("heading", { name: "Merge Sort" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Complexity/i }));
    expect(screen.getAllByText("O(n log n)").length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText("O(n) auxiliary")).toBeInTheDocument();
  });

  it("supports Next, Previous, Reset, Play, Pause, and Speed controls", () => {
    vi.useFakeTimers();
    render(<AlgorithmVisualizer />);

    const prevBtn = screen.getByRole("button", { name: /Previous step/i });
    const nextBtn = screen.getByRole("button", { name: /Next step/i });
    const playBtn = screen.getByRole("button", { name: /^Play$/i });
    const resetBtn = screen.getByRole("button", { name: /^Reset$/i });

    expect(prevBtn).toBeDisabled();
    expect(resetBtn).toBeDisabled();

    fireEvent.click(nextBtn);
    expect(screen.getByText(/Comparing index 0/i)).toBeInTheDocument();
    expect(prevBtn).toBeEnabled();

    fireEvent.click(prevBtn);
    expect(screen.getByText(/Starting Bubble Sort/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Playback speed/i), { target: { value: "100" } });
    fireEvent.click(playBtn);
    expect(screen.getByRole("button", { name: /^Pause$/i })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.queryByText(/Starting Bubble Sort/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Pause$/i }));
    fireEvent.click(resetBtn);
    expect(screen.getByText(/Starting Bubble Sort/i)).toBeInTheDocument();
  });

  it("handles empty, single-element, and auxiliary values (Insertion Sort Key)", () => {
    render(<AlgorithmVisualizer />);

    fireEvent.click(screen.getByRole("button", { name: /Insertion Sort/i }));
    fireEvent.change(screen.getByLabelText(/Array \(comma/i), { target: { value: "5, 8, 3" } });
    fireEvent.click(screen.getByRole("button", { name: /^Apply$/i }));

    /* Step forward until Held Key appears */
    fireEvent.click(screen.getByRole("button", { name: /Next step/i }));
    expect(screen.getByLabelText(/Auxiliary temporary values/i)).toHaveTextContent("Key:8");

    /* Single-element array */
    fireEvent.change(screen.getByLabelText(/Array \(comma/i), { target: { value: "42" } });
    fireEvent.click(screen.getByRole("button", { name: /^Apply$/i }));
    expect(screen.getByTestId("array-bar-0")).toBeInTheDocument();

    /* Empty array */
    fireEvent.change(screen.getByLabelText(/Array \(comma/i), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /^Apply$/i }));
    expect(screen.getByText(/Array is empty\./i)).toBeInTheDocument();
  });

  it("handles Linear Search found/not-found and rejects unsorted input in Binary Search", () => {
    render(<AlgorithmVisualizer />);

    fireEvent.click(screen.getByRole("button", { name: /Linear Search/i }));
    fireEvent.change(screen.getByLabelText(/Array \(comma/i), { target: { value: "4, 9, 2, 7" } });
    fireEvent.change(screen.getByLabelText(/^Target$/i), { target: { value: "99" } });
    fireEvent.click(screen.getByRole("button", { name: /^Apply$/i }));

    /* Step to end */
    for (let i = 0; i < 6; i++) {
      const next = screen.getByRole("button", { name: /Next step/i });
      if (!next.hasAttribute("disabled")) fireEvent.click(next);
    }
    expect(screen.getByText(/not in the array/i)).toBeInTheDocument();

    /* Switch to Binary Search with unsorted array -> shows validation error */
    fireEvent.click(screen.getByRole("button", { name: /Binary Search/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      /Binary Search requires the input array to be sorted/i
    );
  });

  it("highlights the active pseudocode line in sync with the trace step", () => {
    render(<AlgorithmVisualizer />);

    fireEvent.click(screen.getByRole("tab", { name: /Pseudocode/i }));
    expect(screen.getByTestId("pseudocode-line-1")).toHaveAttribute("data-active", "true");

    fireEvent.click(screen.getByRole("button", { name: /Next step/i }));
    expect(screen.getByTestId("pseudocode-line-4")).toHaveAttribute("data-active", "true");
    expect(screen.getByTestId("pseudocode-line-1")).toHaveAttribute("data-active", "false");
  });
});
