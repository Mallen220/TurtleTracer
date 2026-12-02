// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const handlers = vi.hoisted(() => new Map());
/** What `app.getPath("documents")` answers; the paths folder is inside it. */
const documents = vi.hoisted(() => ({ path: "/fake" }));

vi.mock("electron", () => ({
  ipcMain: { handle: (channel, fn) => handlers.set(channel, fn) },
  BrowserWindow: { fromWebContents: () => null },
  dialog: { showSaveDialog: vi.fn() },
  shell: { showItemInFolder: vi.fn() },
  app: { getPath: (name) => (name === "documents" ? documents.path : "/fake") },
}));

const { registerFileHandlers } = await import("./fileHandlers.js");
const { dialog } = await import("electron");

const call = (channel, ...args) =>
  handlers.get(channel)({ sender: {} }, ...args);

let dir;
beforeEach(async () => {
  handlers.clear();
  registerFileHandlers();
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "tt-files-"));
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(async () => {
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

describe("file:write and file:read", () => {
  it("round-trips a project and leaves no temporary file", async () => {
    const file = path.join(dir, "Auto.turt");
    expect(await call("file:write", file, '{"a":1}')).toBe(true);
    expect(await call("file:read", file)).toBe('{"a":1}');
    expect(await fs.readdir(dir)).toEqual(["Auto.turt"]);
  });

  it("keeps the old file when the new content can't be written", async () => {
    const file = path.join(dir, "Auto.turt");
    await fs.writeFile(file, "precious");
    // Not a string or buffer: the write fails before the file is replaced.
    await expect(call("file:write", file, { not: "text" })).rejects.toThrow();
    expect(await fs.readFile(file, "utf-8")).toBe("precious");
    expect(await fs.readdir(dir)).toEqual(["Auto.turt"]);
  });

  it("refuses a relative path", async () => {
    await expect(call("file:write", "Auto.turt", "x")).rejects.toThrow(
      "must be absolute",
    );
  });

  it("writes base64 data as bytes", async () => {
    const file = path.join(dir, "a.png");
    await call(
      "file:write-base64",
      file,
      Buffer.from([9, 8, 7]).toString("base64"),
    );
    expect([...(await fs.readFile(file))]).toEqual([9, 8, 7]);
  });

  it("exports a .pp file to the chosen place", async () => {
    const file = path.join(dir, "out.pp");
    dialog.showSaveDialog.mockResolvedValue({
      canceled: false,
      filePath: file,
    });
    expect(await call("export:pp", { content: "pp" })).toBe(file);
    expect(await fs.readFile(file, "utf-8")).toBe("pp");
    dialog.showSaveDialog.mockResolvedValue({ canceled: true });
    expect(await call("export:pp", { content: "pp" })).toBeNull();
  });
});

describe("file:list", () => {
  it("lists folders and project or code files, and nothing else", async () => {
    await fs.mkdir(path.join(dir, "Blue"));
    await fs.writeFile(path.join(dir, "a.turt"), "abc");
    await fs.writeFile(path.join(dir, "b.pp"), "");
    await fs.writeFile(path.join(dir, "Auto.java"), "");
    await fs.writeFile(path.join(dir, "notes.txt"), "");

    const entries = await call("file:list", dir);
    expect(entries.map((e) => e.name).sort()).toEqual([
      "Auto.java",
      "Blue",
      "a.turt",
      "b.pp",
    ]);
    const turt = entries.find((e) => e.name === "a.turt");
    expect(turt).toMatchObject({
      path: path.join(dir, "a.turt"),
      size: 3,
      isDirectory: false,
      gitStatus: "clean",
    });
    expect(entries.find((e) => e.name === "Blue")).toMatchObject({
      isDirectory: true,
      size: 0,
    });
  });

  it.skipIf(process.platform === "win32")(
    "still lists the rest when one entry is a broken link",
    async () => {
      await fs.writeFile(path.join(dir, "good.turt"), "x");
      await fs.symlink(path.join(dir, "gone"), path.join(dir, "broken.turt"));

      const entries = await call("file:list", dir);
      expect(entries.map((e) => e.name)).toEqual(["good.turt"]);
    },
  );

  it.each([undefined, "", "   ", "relative/dir", 42])(
    "gives an empty list for %j",
    async (directory) => {
      expect(await call("file:list", directory)).toEqual([]);
    },
  );

  it("gives an empty list for a folder that isn't there", async () => {
    expect(await call("file:list", path.join(dir, "nope"))).toEqual([]);
  });
});

describe("renaming, copying, deleting", () => {
  it("renames, and won't overwrite an existing file", async () => {
    const a = path.join(dir, "a.turt");
    const b = path.join(dir, "b.turt");
    await fs.writeFile(a, "A");
    await fs.writeFile(b, "B");
    await expect(call("file:rename", a, b)).rejects.toThrow("already exists");
    expect(await fs.readFile(b, "utf-8")).toBe("B");

    const c = path.join(dir, "c.turt");
    expect(await call("file:rename", a, c)).toEqual({
      success: true,
      newPath: c,
    });
    expect(await fs.readFile(c, "utf-8")).toBe("A");
  });

  it("copies a file", async () => {
    const a = path.join(dir, "a.turt");
    const b = path.join(dir, "b.turt");
    await fs.writeFile(a, "A");
    await call("file:copy", a, b);
    expect(await fs.readFile(b, "utf-8")).toBe("A");
  });

  it("deletes a file, and a folder with what's in it", async () => {
    documents.path = dir;
    const file = path.join(dir, "a.turt");
    await fs.writeFile(file, "A");
    await call("file:delete", file);
    expect(await call("file:exists", file)).toBe(false);

    const sub = path.join(dir, "AutoPaths", "sub");
    await fs.mkdir(sub, { recursive: true });
    await fs.writeFile(path.join(sub, "x.turt"), "x");
    await call("file:delete", sub);
    expect(await call("file:exists", sub)).toBe(false);
  });

  it("won't delete a folder outside the paths folder", async () => {
    documents.path = path.join(dir, "docs");
    const outside = path.join(dir, "elsewhere");
    await fs.mkdir(outside);
    await expect(call("file:delete", outside)).rejects.toThrow("outside");
    expect(await call("file:exists", outside)).toBe(true);
    // Nor the paths folder itself.
    const root = path.join(documents.path, "AutoPaths");
    await fs.mkdir(root, { recursive: true });
    await expect(call("file:delete", root)).rejects.toThrow("outside");
  });

  it("file:exists is false rather than an error for a bad path", async () => {
    expect(await call("file:exists", "relative")).toBe(false);
    expect(await call("file:exists", 5)).toBe(false);
  });
});

describe("kinds of file", () => {
  it("refuses files the app has no use for, such as shell profiles", async () => {
    const rc = path.join(dir, ".zshrc");
    await fs.writeFile(rc, "echo hi");
    const message = "can't be used";
    await expect(call("file:read", rc)).rejects.toThrow(message);
    await expect(call("file:write", rc, "x")).rejects.toThrow(message);
    await expect(call("file:write-base64", rc, "eA==")).rejects.toThrow(
      message,
    );
    await expect(call("file:delete", rc)).rejects.toThrow(message);
    await expect(
      call("file:copy", rc, path.join(dir, "a.txt")),
    ).rejects.toThrow(message);
    await expect(
      call("file:rename", path.join(dir, "a.txt"), rc),
    ).rejects.toThrow(message);
    expect(await fs.readFile(rc, "utf-8")).toBe("echo hi");
  });

  it("allows a file the user chose in a save dialog, whatever its name", async () => {
    const chosen = path.join(dir, "notes.weird");
    dialog.showSaveDialog.mockResolvedValue({
      canceled: false,
      filePath: chosen,
    });
    expect(await call("file:show-save-dialog", {})).toBe(chosen);
    await call("file:write", chosen, "ok");
    expect(await call("file:read", chosen)).toBe("ok");
  });
});

describe("relative paths", () => {
  it("resolves against the folder of the base file, and back", async () => {
    const base = path.join(dir, "Auto.turt");
    const target = path.join(dir, "sub", "Other.turt");
    const relative = await call("file:make-relative-path", base, target);
    expect(relative).toBe(path.join("sub", "Other.turt"));
    expect(await call("file:resolve-path", base, relative)).toBe(target);
  });
});
