// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/svelte";
import { get } from "svelte/store";

vi.mock("../utils/settingsPersistence", () => ({
  saveSettings: vi.fn(async () => {}),
}));

const { default: FeedbackDialog } =
  await import("../lib/components/dialogs/FeedbackDialog.svelte");
const { default: RatingDialog } =
  await import("../lib/components/dialogs/RatingDialog.svelte");
const { FEEDBACK_URL } =
  await import("../lib/components/dialogs/webhookSubmission.svelte");
const { showFeedbackDialog, showRatingDialog, ratingDialogAutoOpened } =
  await import("../stores");
const { settingsStore } = await import("../lib/projectStore");
const { DEFAULT_SETTINGS } = await import("../config/defaults");
const { default: pkg } = await import("../../package.json");

const fetchMock = vi.fn();

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true, status: 200 });
  vi.stubGlobal("fetch", fetchMock);
  settingsStore.set({ ...DEFAULT_SETTINGS });
  showFeedbackDialog.set(false);
  showRatingDialog.set(false);
  ratingDialogAutoOpened.set(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const sentBody = () => JSON.parse(fetchMock.mock.calls[0][1].body);

describe("FeedbackDialog", () => {
  const open = () => {
    showFeedbackDialog.set(true);
    render(FeedbackDialog);
  };
  const submit = () =>
    fireEvent.click(screen.getByRole("button", { name: "Submit Feedback" }));
  const describeIt = (text: string) =>
    fireEvent.input(screen.getByLabelText(/Describe the issue/), {
      target: { value: text },
    });

  it("asks for a description before sending anything", async () => {
    open();
    await submit();
    expect(screen.getByText("Please enter a description.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the description and version to the relay, then thanks the user", async () => {
    open();
    await describeIt("The ruler is off by one");
    await submit();

    await waitFor(() =>
      expect(screen.getByText(/Feedback sent successfully/)).toBeTruthy(),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(FEEDBACK_URL);
    expect(sentBody()).toEqual({
      kind: "issue",
      version: pkg.version,
      description: "The ruler is off by one",
      contact: "",
    });
  });

  it("sends the contact info", async () => {
    open();
    await describeIt("Something");
    await fireEvent.input(screen.getByLabelText(/Optional Contact Info/), {
      target: { value: "  me@example.com " },
    });
    await submit();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(sentBody().contact).toBe("  me@example.com ");
  });

  it("remembers when it was sent, to limit how often it can be sent", async () => {
    open();
    await describeIt("Something");
    await submit();
    await waitFor(() =>
      expect(get(settingsStore).lastFeedbackSubmit).toBeTruthy(),
    );
  });

  it("shows the relay's refusal", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });
    open();
    await describeIt("Something");
    await submit();
    await waitFor(() =>
      expect(screen.getByText("Failed to send: 500")).toBeTruthy(),
    );
    expect(get(settingsStore).lastFeedbackSubmit).toBeFalsy();
  });

  it("shows a network failure", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    open();
    await describeIt("Something");
    await submit();
    await waitFor(() => expect(screen.getByText("offline")).toBeTruthy());
  });

  it("closes on Escape, but not while sending", async () => {
    let finish: (value: unknown) => void = () => {};
    fetchMock.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    open();
    await describeIt("Something");
    await submit();
    await waitFor(() => expect(screen.getByText("Submitting...")).toBeTruthy());

    await fireEvent.keyDown(document, { key: "Escape" });
    expect(get(showFeedbackDialog)).toBe(true);

    finish({ ok: true, status: 200 });
    await waitFor(() =>
      expect(screen.getByText(/Feedback sent successfully/)).toBeTruthy(),
    );
    await fireEvent.keyDown(document, { key: "Escape" });
    expect(get(showFeedbackDialog)).toBe(false);
  });

  it("closes itself shortly after a successful send", async () => {
    open();
    await describeIt("Something");
    await submit();
    await waitFor(() =>
      expect(screen.getByText(/Feedback sent successfully/)).toBeTruthy(),
    );
    await vi.advanceTimersByTimeAsync(2000);
    expect(get(showFeedbackDialog)).toBe(false);
  });

  it("closes when the backdrop is clicked, but not the dialog itself", async () => {
    open();
    await fireEvent.click(screen.getByRole("dialog"));
    expect(get(showFeedbackDialog)).toBe(true);
    await fireEvent.click(screen.getByRole("presentation"));
    expect(get(showFeedbackDialog)).toBe(false);
  });

  it("makes the user wait out the cooldown after sending", async () => {
    settingsStore.set({
      ...DEFAULT_SETTINGS,
      lastFeedbackSubmit: Date.now().toString(),
    });
    open();
    const button = await screen.findByRole("button", { name: /Wait \d+m/ });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("RatingDialog", () => {
  const open = () => {
    showRatingDialog.set(true);
    render(RatingDialog);
  };
  const submit = () =>
    fireEvent.click(screen.getByRole("button", { name: "Submit Feedback" }));
  const rate = (stars: number) =>
    fireEvent.click(screen.getByLabelText(`${stars} star rating`));

  it("asks for a rating before sending anything", async () => {
    open();
    await submit();
    expect(screen.getByText("Please select a rating.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the stars and remembers this version was rated", async () => {
    open();
    await rate(5);
    await submit();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0][0]).toBe(FEEDBACK_URL);
    expect(sentBody()).toEqual({
      kind: "rating",
      version: pkg.version,
      rating: 5,
      description: "",
    });
    expect(get(settingsStore).submittedRatings).toEqual({
      [pkg.version]: true,
    });
  });

  it("sends written feedback", async () => {
    open();
    await rate(3);
    await fireEvent.input(screen.getByLabelText(/What could we improve/), {
      target: { value: "Needs dark mode" },
    });
    await submit();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(sentBody().description).toBe("Needs dark mode");
  });

  it("shows the relay's refusal and doesn't mark the version as rated", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 429 });
    open();
    await rate(4);
    await submit();
    await waitFor(() =>
      expect(screen.getByText("Failed to send: 429")).toBeTruthy(),
    );
    expect(get(settingsStore).submittedRatings ?? {}).toEqual({});
  });

  it("closes on Escape", async () => {
    open();
    await fireEvent.keyDown(document, { key: "Escape" });
    expect(get(showRatingDialog)).toBe(false);
  });

  it("closing an automatic prompt means it isn't shown again for this version", async () => {
    ratingDialogAutoOpened.set(true);
    open();
    await fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(get(settingsStore).dismissedRatings).toEqual({
      [pkg.version]: true,
    });
    expect(get(ratingDialogAutoOpened)).toBe(false);
  });

  it("'Never ask again' dismisses it for good", async () => {
    ratingDialogAutoOpened.set(true);
    open();
    await fireEvent.click(
      screen.getByRole("button", { name: "Never ask again" }),
    );
    expect(get(settingsStore).dismissedRatings?.all).toBe(true);
    expect(get(showRatingDialog)).toBe(false);
  });

  it("doesn't open for a version that has been rated", async () => {
    settingsStore.set({
      ...DEFAULT_SETTINGS,
      submittedRatings: { [pkg.version]: true },
    });
    open();
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(get(showRatingDialog)).toBe(false));
  });
});
