<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { askConfirm } from "../utils/confirm";
  import { onMount, tick, untrack } from "svelte";
  import { fade } from "svelte/transition";
  import { get } from "svelte/store";
  import type { FileInfo, Settings } from "../types/index";
  import {
    fileManagerKeys,
    currentFilePath,
    isUnsaved,
    notification,
    fileManagerSessionState,
    fileManagerNewFileMode,
    currentDirectoryStore,
    gitStatusStore,
    showTelemetryDialog,
  } from "../stores";
  import {
    linesStore,
    loadMacro,
    loadProjectData,
    projectOpened,
    sequenceStore,
    shapesStore,
    startPointStore,
  } from "./projectStore";
  import { exportFile, exportFiles } from "../utils/exportFromFile";
  import { updateAllMacroReferences } from "./macroReferenceUpdater";
  import {
    autosaveBeforeLeaving,
    confirmLeaving,
    openFailedMessage,
    chooseSaveFolder,
    directoryOf,
    fileNameOf,
    joinPath,
    saveProject,
    writeProjectCopy,
  } from "../utils/fileHandlers";
  import {
    DEFAULT_PROJECT_EXTENSION,
    ensureDefaultProjectExtension,
    getProjectExtensionFromPath,
    isSupportedProjectFileName,
    stripProjectExtension,
    isCodeFileName,
    codeLanguageOfFile,
    stripCodeExtension,
  } from "../utils/fileExtensions";
  import { saveAutoPathsDirectory } from "../utils/directorySettings";
  import { saveSettings } from "../utils/settingsPersistence";
  import { mirrorPathData, reversePathData } from "../utils/pathTransform";
  import { scanEventsInDirectory } from "../utils/eventScanner";
  import { getElectronAPI } from "../utils/platform";
  import {
    githubPath,
    isGitHubPath,
    parseGitHubPath,
    repoKey,
  } from "../utils/github/paths";
  import {
    browsingRepo,
    githubRepos,
    type OpenedRepo,
    type UpdateResult,
  } from "../utils/github/repos";
  import { menuNavigation } from "./actions/menuNavigation";
  import FileManagerToolbar from "./components/filemanager/FileManagerToolbar.svelte";
  import FileManagerBreadcrumbs from "./components/filemanager/FileManagerBreadcrumbs.svelte";
  import FileList from "./components/filemanager/FileList.svelte";
  import FileGrid from "./components/filemanager/FileGrid.svelte";
  import GitHubOpenDialog from "./components/github/GitHubOpenDialog.svelte";
  import GitHubRepoBar from "./components/github/GitHubRepoBar.svelte";
  import LoadingSpinner from "./components/common/LoadingSpinner.svelte";
  import { followJavaFile } from "./javaFollow";
  import { importJavaProject } from "../utils/javaImporter";
  import {
    filePreviews,
    fileSections,
    type FileBrowserProps,
  } from "./components/filemanager/fileBrowser.svelte";
  import {
    clickSelect,
    pruneSelection,
    rubberSelect,
    selectAllIn,
    type Selection,
    selectedFiles,
  } from "./components/filemanager/fileSelection";
  import {
    FolderIcon,
    CloudArrowUpIcon,
    CloseIcon,
    PlusIcon,
    DocumentIcon,
    FolderPlusIcon,
    UploadIcon,
    CodeBracketSquareIcon,
    EyeIcon,
    ServerStackIcon,
    ArrowCircleIcon,
    GithubIcon,
  } from "./components/icons";
  import { ui } from "./ui";

  interface Props {
    isOpen?: boolean;
    settings: Settings;
  }

  let { isOpen = $bindable(false), settings = $bindable() }: Props = $props();

  const electronAPI = getElectronAPI();

  // Search, view and sort survive closing and reopening the panel.
  const session = get(fileManagerSessionState);
  let searchQuery = $state(session.searchQuery);
  let viewMode: "list" | "grid" = $state(session.viewMode);
  let sortMode: "name" | "date" = $state(
    settings.fileManagerSortMode ?? session.sortMode ?? "date",
  );
  let showJavaFiles = $state(session.showJavaFiles ?? false);

  /** The folder the user chose; browsing never goes above it. */
  let baseDirectory = $state("");
  let currentDirectory = $state("");
  let files: FileInfo[] = $state([]);
  let loading = $state(false);
  let errorMessage = $state("");
  /** The primary selection: the first file clicked. */
  let selectedFile: FileInfo | null = $state(null);
  /** The selection when the current rubber-band drag started. */
  let rubberBase: Selection = { primary: null, others: [] };
  /** Paths added to the selection with Shift or Ctrl/Cmd. */
  let otherSelected: string[] = $state([]);
  let renamingFile: FileInfo | null = $state(null);

  let creatingNewFile = $state(false);
  let newFileName = $state("");
  let creatingNewFolder = $state(false);
  let newFolderName = $state("");

  let showAddMenu = $state(false);
  let unimportableCount = $state(0);
  let isDraggingPath = $state(false);
  let sidebarWidth = $state(600);

  let fileInput: HTMLInputElement | undefined = $state();
  let javaInput: HTMLInputElement | undefined = $state();

  let showGitHubDialog = $state(false);
  /** The GitHub repository being browsed, if not this device's files. */
  let repo = $derived.by(() => {
    const parsed = parseGitHubPath(baseDirectory);
    return parsed && { owner: parsed.owner, repo: parsed.repo };
  });

  let visibleFiles = $derived.by(() => {
    const query = searchQuery.toLowerCase();
    return (
      files
        // .git and friends aren't projects, and deleting one does real damage.
        .filter((f) => f.name === ".." || !f.name.startsWith("."))
        .filter((f) => f.name.toLowerCase().includes(query))
        .sort((a, b) => {
          if (a.name === "..") return -1;
          if (b.name === "..") return 1;
          if (!!a.isDirectory !== !!b.isDirectory)
            return a.isDirectory ? -1 : 1;
          return sortMode === "name"
            ? a.name.localeCompare(b.name)
            : new Date(b.modified).getTime() - new Date(a.modified).getTime();
        })
    );
  });

  // While open, Select All and Escape work on the files. Escape steps down
  // from several files to the primary; two Escape bindings fire in the same
  // tick, so the second one must not also close the panel.
  let justCleared = false;
  $effect(() => {
    if (!isOpen) return;
    fileManagerKeys.set({
      selectAll: () => {
        const next = selectAllIn(
          { primary: selectedFile, others: otherSelected },
          displayOrder,
        );
        selectedFile = next.primary;
        otherSelected = next.others;
      },
      clear: () => {
        if (justCleared) return true;
        if (selectedList.length < 2) return false;
        otherSelected = [];
        justCleared = true;
        setTimeout(() => (justCleared = false));
        return true;
      },
    });
    return () => fileManagerKeys.set(null);
  });

  /** Every file in the order the view shows it, for Shift-click ranges. */
  let displayOrder = $derived(
    fileSections(visibleFiles, sortMode).flatMap((g) => g.files),
  );
  /** The primary first, then the rest in display order. */
  let selectedList = $derived(
    selectedFiles(
      { primary: selectedFile, others: otherSelected },
      displayOrder,
    ),
  );

  // Files that disappear drop out of the selection, and a new folder starts
  // a new one.
  $effect(() => {
    const kept = pruneSelection(
      { primary: null, others: untrack(() => otherSelected) },
      files,
    ).others;
    if (kept.length !== untrack(() => otherSelected).length)
      otherSelected = kept;
  });
  $effect(() => {
    void currentDirectory;
    otherSelected = [];
  });

  /** What the list and grid views show and tell us about. */
  let fileBrowserProps = $derived.by(
    (): FileBrowserProps => ({
      files: visibleFiles,
      selectedFilePath: selectedFile?.path ?? null,
      selectedPaths: selectedList.map((f) => f.path),
      sortMode,
      fieldImage: settings.fieldMap,
      showGitStatus: settings.gitIntegration || !!repo,
      renamingFile,
      onrubber: (paths, additive, first) => {
        if (first)
          rubberBase = { primary: selectedFile, others: otherSelected };
        const hit = displayOrder.filter((f) => paths.includes(f.path));
        const next = rubberSelect(rubberBase, hit, additive);
        selectedFile = next.primary;
        otherSelected = next.others;
      },
      onselect: (file, e) => {
        const next = clickSelect(
          { primary: selectedFile, others: otherSelected },
          file,
          displayOrder,
          { shift: e?.shiftKey, toggle: e?.ctrlKey || e?.metaKey },
        );
        selectedFile = next.primary;
        otherSelected = next.others;
      },
      onopen: (file) => handleOpen(file),
      onrenameStart: (file) =>
        (renamingFile =
          selectedList.length > 1 &&
          selectedList.some((f) => f.path === file.path)
            ? selectedList[0]
            : file),
      onrenameSave: (name) => renamingFile && renameFile(renamingFile, name),
      onrenameCancel: () => (renamingFile = null),
      onmenuAction: handleMenuAction,
      onmoveFile: moveFiles,
      lockFolders: !!repo,
    }),
  );

  $effect(() => {
    fileManagerSessionState.set({
      searchQuery,
      viewMode,
      sortMode,
      showJavaFiles,
    });
  });
  $effect(() => {
    if (currentDirectory) currentDirectoryStore.set(currentDirectory);
  });
  // Other parts of the app can ask for the "new file" form.
  $effect(() => {
    if ($fileManagerNewFileMode) {
      fileManagerNewFileMode.set(false);
      void startNewFile();
    }
  });

  /** Shows the new file form, first asking for a project folder if there isn't one. */
  async function startNewFile() {
    if (!currentDirectory.trim()) {
      if (!(await chooseSaveFolder())) return;
      await loadDirectory();
    }
    creatingNewFile = true;
  }

  onMount(loadDirectory);

  function notify(
    message: string,
    type: "success" | "error" | "warning" | "info" = "info",
  ) {
    notification.set({ message, type, timeout: 3000 });
  }

  const errorText = (error: unknown) =>
    error instanceof Error ? error.message : String(error);

  function setSortMode(mode: "name" | "date") {
    sortMode = mode;
    if (settings.fileManagerSortMode === mode) return;
    settings = { ...settings, fileManagerSortMode: mode };
    saveSettings(settings).catch((e) =>
      console.error("Failed to save file manager sort mode:", e),
    );
  }

  // --- Browsing ---

  async function loadDirectory() {
    if (!electronAPI) {
      errorMessage = "File system API is not available";
      return;
    }
    loading = true;
    errorMessage = "";
    try {
      if (await showOpenRepo()) return;
      const saved = (await electronAPI.getSavedDirectory?.())?.trim();
      const dir = saved || (await electronAPI.getDirectory?.()) || "";
      baseDirectory = currentDirectory = dir;
      await refreshDirectory();
    } catch (error) {
      console.error("Error loading directory:", error);
      errorMessage = `Failed to load directory: ${errorText(error)}`;
    } finally {
      loading = false;
    }
  }

  /** Shows the repository the file manager was showing last, if it's still open. */
  async function showOpenRepo(): Promise<boolean> {
    const key = get(browsingRepo);
    if (!key) return false;
    const [owner, name] = key.split("/");
    const record = await githubRepos.get({ owner, repo: name });
    if (!record) {
      browsingRepo.set(null);
      return false;
    }
    baseDirectory = githubPath(record);
    currentDirectory = githubRepos.startFolder(record);
    await refreshDirectory();
    return true;
  }

  const javaImportCache = new Map<
    string,
    { mtime: number; hasImportablePaths: boolean }
  >();

  function toggleShowJavaFiles() {
    showJavaFiles = !showJavaFiles;
    refreshDirectory();
  }

  async function refreshDirectory() {
    if (!electronAPI || !currentDirectory.trim()) return;

    try {
      const listed = await electronAPI.listFiles(currentDirectory);
      // Repositories opened from GitHub always show what's been edited.
      if (settings.gitIntegration || isGitHubPath(currentDirectory)) {
        gitStatusStore.update((statuses) => {
          const next = { ...statuses };
          for (const f of listed) {
            if (f.gitStatus && f.gitStatus !== "clean") {
              next[f.path] = f.gitStatus;
            } else {
              delete next[f.path];
            }
          }
          return next;
        });
      }

      const validFiles: FileInfo[] = [];
      let unimportable = 0;
      for (const f of listed) {
        if (f.isDirectory || isSupportedProjectFileName(f.name)) {
          validFiles.push(f);
        } else if (showJavaFiles && isCodeFileName(f.name)) {
          const mtime = new Date(f.modified).getTime();
          const cached = javaImportCache.get(f.path);
          let hasPaths = false;
          if (cached && cached.mtime === mtime) {
            hasPaths = cached.hasImportablePaths;
          } else {
            try {
              const content = await electronAPI.readFile?.(f.path);
              if (content) {
                const imported = importJavaProject(content, {
                  language: codeLanguageOfFile(f.name),
                });
                hasPaths = !!(imported.lines && imported.lines.length > 0);
              }
            } catch {
              hasPaths = false;
            }
            javaImportCache.set(f.path, {
              mtime,
              hasImportablePaths: hasPaths,
            });
          }
          if (hasPaths) {
            validFiles.push(f);
          } else {
            unimportable++;
          }
        }
      }

      files = validFiles;
      unimportableCount = unimportable;
      if (currentDirectory !== baseDirectory) {
        files.unshift({
          name: "..",
          path: directoryOf(currentDirectory),
          isDirectory: true,
          size: 0,
          modified: new Date(),
        });
      }
      errorMessage = "";
      scanEventsInDirectory(currentDirectory);
    } catch (error) {
      console.error("Error refreshing directory:", error);
      errorMessage = `Error accessing directory: ${errorText(error)}`;
      files = [];
    }
  }

  async function openDirectory(dir: string) {
    currentDirectory = dir;
    await refreshDirectory();
    if (isGitHubPath(dir)) void githubRepos.rememberFolder(dir);
  }

  async function showRepo({ record, folder, file }: OpenedRepo) {
    browsingRepo.set(repoKey(record));
    baseDirectory = githubPath(record);
    await openDirectory(folder);
    if (file) {
      await loadFile({
        name: fileNameOf(file),
        path: file,
        size: 0,
        modified: new Date(),
      });
    }
  }

  async function leaveRepo() {
    browsingRepo.set(null);
    await loadDirectory();
  }

  /** After a commit or an update from GitHub. */
  async function handleRepoChanged(update?: UpdateResult) {
    await refreshDirectory();
    if (update?.status !== "updated") return;

    const open = get(currentFilePath);
    if (!open || !update.changedOnGitHub.includes(open)) return;
    if (get(isUnsaved)) {
      notify(
        `${fileNameOf(open)} changed on GitHub. Your unsaved edits are still open; reopen the file to see GitHub's version.`,
        "warning",
      );
    } else if (await electronAPI?.fileExists(open)) {
      await loadFile({
        name: fileNameOf(open),
        path: open,
        size: 0,
        modified: new Date(),
      });
    }
  }

  async function chooseBaseDirectory() {
    if (!electronAPI?.setDirectory) {
      notify(
        "Directory selection is not supported in this environment",
        "error",
      );
      return;
    }
    try {
      const dir = await electronAPI.setDirectory();
      if (!dir) return;
      browsingRepo.set(null);
      baseDirectory = dir;
      await saveAutoPathsDirectory(dir);
      await openDirectory(dir);
      notify(`Directory changed to: ${fileNameOf(dir)}`, "success");
    } catch (error) {
      errorMessage = `Failed to change directory: ${errorText(error)}`;
    }
  }

  async function goUpDirectory() {
    if (currentDirectory === baseDirectory) return;
    const parent = directoryOf(currentDirectory);
    await openDirectory(
      parent.startsWith(baseDirectory) ? parent : baseDirectory,
    );
  }

  async function navigateTo(dir: string) {
    if (!dir) return;
    if (!dir.startsWith(baseDirectory)) {
      notify("Cannot navigate outside the base directory", "error");
      return;
    }
    await openDirectory(dir);
    if (!errorMessage) notify("Directory changed", "success");
  }

  async function handleRefresh() {
    await refreshDirectory();
    for (const f of files) {
      if (!f.isDirectory) filePreviews.reload(f.path);
    }
    notify("Refreshed files and previews", "success");
  }

  function handleOpen(file: FileInfo) {
    if (!file.isDirectory) loadFile(file);
    else if (file.name === "..") goUpDirectory();
    else openDirectory(file.path);
  }

  // --- Opening and importing ---

  // `asked`: the caller already dealt with the open project's unsaved changes.
  async function loadFile(file: FileInfo, { asked = false } = {}) {
    if (isCodeFileName(file.name)) {
      const ok = await followJavaFile(file.path);
      if (ok) {
        isOpen = false;
        selectedFile = file;
      }
      return;
    }
    if (!asked && !(await confirmLeaving())) return;
    try {
      if (!electronAPI?.readFile) {
        notify("File reading is not supported in this environment", "error");
        return;
      }
      const content = await electronAPI.readFile(file.path);
      if (!content) throw new Error("File is empty or could not be read");
      const data = JSON.parse(content);
      if (!data.startPoint || !data.lines) {
        throw new Error("Invalid file format");
      }

      await loadProjectData(data, file.path);
      currentFilePath.set(file.path);
      isUnsaved.set(false);
      selectedFile = file;
      notify(`Loaded: ${file.name}`, "success");
      filePreviews.reload(file.path);
    } catch (error) {
      notify(openFailedMessage(file.name, error), "error");
    }
  }

  /** Copies a project file into the current folder and opens it. */
  async function importProjectFile(file: File) {
    if (!isSupportedProjectFileName(file.name)) {
      notify("Please select a .turt or .pp file", "error");
      return;
    }
    if (!(await confirmLeaving())) return;

    try {
      const content = await file.text();
      const data = JSON.parse(content);
      if (!data.startPoint || !data.lines) {
        throw new Error("Invalid project file format");
      }

      // Without a folder (in the browser), just load it as unsaved work.
      if (!electronAPI || !currentDirectory) {
        await loadProjectData(data, undefined, { saved: false });
        currentFilePath.set(null);
        isUnsaved.set(true);
        selectedFile = null;
        notify(`Imported: ${file.name}`, "success");
        return;
      }

      const destination = joinPath(currentDirectory, file.name);
      if (
        (await electronAPI.fileExists?.(destination)) &&
        !(await askConfirm(
          `File "${file.name}" already exists in "${fileNameOf(currentDirectory)}". Overwrite it?`,
          { confirmLabel: "Overwrite", danger: true },
        ))
      ) {
        return;
      }
      await electronAPI.writeFile(destination, content);
      await refreshDirectory();
      const imported = files.find((f) => f.name === file.name);
      if (imported) await loadFile(imported, { asked: true });
      else notify("File imported but not found in list", "warning");
    } catch (error) {
      notify(`Import failed: ${errorText(error)}`, "error");
    }
  }

  /** Converts a Java or Kotlin auto file into a project, saved next to the others. */
  async function importJavaFile(file: File) {
    if (!isCodeFileName(file.name)) {
      notify("Please select a .java or .kt file", "error");
      return;
    }
    if (!(await confirmLeaving())) return;

    try {
      const imported = importJavaProject(await file.text(), {
        language: codeLanguageOfFile(file.name),
      });
      // Nothing may save this over the file that was open.
      currentFilePath.set(null);
      startPointStore.set(imported.startPoint);
      linesStore.set(imported.lines);
      shapesStore.set(imported.shapes || []);
      sequenceStore.set(imported.sequence);
      if (imported.extraData?.settings) {
        settings = imported.extraData.settings;
      }

      let saved = true;
      const projectName =
        stripCodeExtension(file.name) + DEFAULT_PROJECT_EXTENSION;
      if (electronAPI && currentDirectory) {
        saved = await saveProject({
          path: joinPath(currentDirectory, projectName),
          quiet: true,
        });
        await refreshDirectory();
      } else {
        currentFilePath.set(projectName);
        isUnsaved.set(false);
      }

      projectOpened.set({ saved });
      // A failed save has already said so.
      if (saved) notify(`Successfully imported ${file.name}`, "success");
      isOpen = false;
    } catch (error) {
      console.error("Error importing code file:", error);
      notify(`Error importing ${file.name}: ${errorText(error)}`, "error");
    }
  }

  function onFileChosen(e: Event, handle: (file: File) => void) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) handle(file);
    input.value = "";
  }

  // --- Creating and saving ---

  async function createNewFolder(name: string) {
    const folderName = name.trim();
    if (!folderName) return;
    if (!electronAPI?.createDirectory) {
      notify("Creating folders is not supported in this environment", "error");
      return;
    }

    const dirPath = joinPath(currentDirectory, folderName);
    try {
      if (await electronAPI.fileExists?.(dirPath)) {
        notify(`Folder "${folderName}" already exists.`, "error");
        return;
      }
      await electronAPI.createDirectory(dirPath);
      creatingNewFolder = false;
      newFolderName = "";
      await refreshDirectory();
      notify(`Created folder: ${folderName}`, "success");
    } catch (error) {
      notify(`Failed to create folder: ${errorText(error)}`, "error");
    }
  }

  /** Saves the current project as a new file in this folder and opens it. */
  async function createNewFile(name: string) {
    if (!name.trim()) return;
    if (!electronAPI?.writeFile) {
      notify("Creating files is not supported in this environment", "error");
      return;
    }

    const fileName = ensureDefaultProjectExtension(name.trim());
    const filePath = joinPath(currentDirectory, fileName);
    await autosaveBeforeLeaving();

    try {
      if (
        (await electronAPI.fileExists?.(filePath)) &&
        !(await askConfirm(`File "${fileName}" already exists. Overwrite it?`, {
          confirmLabel: "Overwrite",
          danger: true,
        }))
      ) {
        return;
      }
      if (!(await saveProject({ path: filePath, quiet: true }))) return;

      creatingNewFile = false;
      newFileName = "";
      await refreshDirectory();
      selectedFile = files.find((f) => f.path === filePath) ?? null;
      notify(`Created: ${fileName}`, "success");
      filePreviews.reload(filePath);
    } catch (error) {
      notify(`Failed to create: ${errorText(error)}`, "error");
    }
  }

  /** Writes the current project over `target`, keeping the open file as is. */
  async function saveCurrentToFile(target: FileInfo) {
    if (!electronAPI?.writeFile) {
      notify("Saving files is not supported in this environment", "error");
      return;
    }
    const open = get(currentFilePath);
    const ok =
      target.path === open ||
      (await askConfirm(
        `Replace "${target.name}" with ${open ? `"${fileNameOf(open)}"` : "the open project"}? What's in "${target.name}" now is lost.`,
        { confirmLabel: "Replace", danger: true },
      ));
    if (!ok) return;
    try {
      await writeProjectCopy(target.path);
      await refreshDirectory();
      if (target.path === get(currentFilePath)) isUnsaved.set(false);
      notify(`Saved to: ${target.name}`, "success");
      // Projects that use this file as a macro should see the new contents.
      loadMacro(target.path, true);
      filePreviews.reload(target.path);
    } catch (error) {
      notify(`Failed to save: ${errorText(error)}`, "error");
    }
  }

  const DUPLICATE_MODES = {
    copy: { suffix: "_copy", label: "Duplicated", transform: (d: any) => d },
    mirror: {
      suffix: "_mirrored",
      label: "Mirrored",
      transform: mirrorPathData,
    },
    reverse: {
      suffix: "_reversed",
      label: "Reversed",
      transform: reversePathData,
    },
  };

  /** Writes a transformed copy of `file` beside it and returns where it went. */
  async function duplicateOne(
    file: FileInfo,
    mode: keyof typeof DUPLICATE_MODES,
  ): Promise<FileInfo> {
    const { suffix, transform } = DUPLICATE_MODES[mode];
    const content = await electronAPI!.readFile(file.path);
    if (!content) throw new Error("File is empty or could not be read");
    const data = transform(JSON.parse(content));

    // name_copy.turt, then name_copy1.turt, name_copy2.turt, ...
    const base = stripProjectExtension(file.name) + suffix;
    let newName = base + DEFAULT_PROJECT_EXTENSION;
    for (
      let n = 1;
      await electronAPI!.fileExists?.(joinPath(currentDirectory, newName));
      n++
    ) {
      newName = `${base}${n}${DEFAULT_PROJECT_EXTENSION}`;
    }

    const newPath = joinPath(currentDirectory, newName);
    await electronAPI!.writeFile(newPath, JSON.stringify(data, null, 2));
    filePreviews.reload(newPath);
    return { ...file, name: newName, path: newPath };
  }

  /** Makes a copy of each file; one that fails doesn't stop the rest. */
  async function duplicateFiles(
    list: FileInfo[],
    mode: keyof typeof DUPLICATE_MODES,
  ) {
    if (!electronAPI?.readFile || !electronAPI.writeFile) {
      notify("File operations are not supported in this environment", "error");
      return;
    }
    const made: FileInfo[] = [];
    const failed: string[] = [];
    let lastError = "";
    for (const file of list) {
      try {
        made.push(await duplicateOne(file, mode));
      } catch (error) {
        failed.push(file.name);
        lastError = errorText(error);
      }
    }
    await refreshDirectory();

    if (list.length === 1) {
      return failed.length
        ? notify(`Failed to duplicate: ${lastError}`, "error")
        : notify(`${DUPLICATE_MODES[mode].label}: ${made[0].name}`, "success");
    }
    // Select the copies, the first one as primary.
    if (made.length) {
      selectedFile = files.find((f) => f.path === made[0].path) ?? null;
      otherSelected = made.slice(1).map((f) => f.path);
    }
    notify(
      `${DUPLICATE_MODES[mode].label} ${made.length} file${made.length === 1 ? "" : "s"}` +
        (failed.length ? `. Failed: ${failed.join(", ")}` : ""),
      failed.length ? "error" : "success",
    );
  }

  // --- Renaming, moving and deleting ---

  /**
   * Moves `from` to `to` on disk and updates everything that pointed at the
   * old location: the open file, the selection and macro references.
   */
  async function relocate(from: string, to: string): Promise<boolean> {
    if (!electronAPI?.renameFile) {
      notify("Moving files is not supported in this environment", "error");
      return false;
    }
    const result = await electronAPI.renameFile(from, to);
    if (!result.success) return false;

    // `from` may be the open file or a folder that contains it.
    const moved = (p: string) =>
      p === from || p.startsWith(from + "/") || p.startsWith(from + "\\")
        ? to + p.slice(from.length)
        : p;
    const openPath = get(currentFilePath);
    if (openPath) currentFilePath.set(moved(openPath));
    if (selectedFile) {
      selectedFile = {
        ...selectedFile,
        name: fileNameOf(moved(selectedFile.path)),
        path: moved(selectedFile.path),
      };
    }

    const { mainSequenceChanged } = await updateAllMacroReferences(from, to);
    // Save straight away so the open file doesn't keep a stale macro path.
    if (mainSequenceChanged) {
      isUnsaved.set(true);
      const current = get(currentFilePath);
      if (current) await saveProject({ path: current, quiet: true });
    }
    return true;
  }

  async function renameFile(file: FileInfo, newName: string) {
    renamingFile = null;
    const cleanName = newName.trim();
    if (!cleanName) return;

    // Keep the extension if the user leaves it off.
    const fileName =
      file.isDirectory ||
      isSupportedProjectFileName(cleanName) ||
      isCodeFileName(cleanName)
        ? cleanName
        : cleanName + getProjectExtensionFromPath(file.name);
    if (fileName === file.name) return;

    const newPath = joinPath(currentDirectory, fileName);
    try {
      if (await electronAPI?.fileExists?.(newPath)) {
        notify(`File "${fileName}" already exists`, "error");
        return;
      }
      if (await relocate(file.path, newPath)) {
        notify(`Renamed to: ${fileName}`, "success");
        await refreshDirectory();
      }
    } catch (error) {
      notify(`Failed to rename: ${errorText(error)}`, "error");
    }
  }

  async function moveFile({
    sourceFile,
    targetDir,
  }: {
    sourceFile: FileInfo;
    targetDir: FileInfo;
  }) {
    if (!targetDir.isDirectory || sourceFile.name === "..") return;
    if (sourceFile.path === targetDir.path) return;

    const isParent = targetDir.name === "..";
    const destination = isParent
      ? directoryOf(currentDirectory)
      : targetDir.path;
    try {
      if (
        await relocate(sourceFile.path, joinPath(destination, sourceFile.name))
      ) {
        notify(
          `Moved to ${isParent ? "parent folder" : targetDir.name}`,
          "success",
        );
        await refreshDirectory();
      }
    } catch (error) {
      notify(`Failed to move: ${errorText(error)}`, "error");
    }
  }

  /** Dragging one of several selected files moves them all. */
  async function moveFiles(data: {
    sourceFile: FileInfo;
    targetDir: FileInfo;
  }) {
    const { sourceFile, targetDir } = data;
    const group = selectedList.some((f) => f.path === sourceFile.path)
      ? selectedList
      : [sourceFile];
    if (group.length < 2 || !targetDir.isDirectory) return moveFile(data);

    const isParent = targetDir.name === "..";
    const destination = isParent
      ? directoryOf(currentDirectory)
      : targetDir.path;
    let moved = 0;
    const failed: string[] = [];
    for (const file of group) {
      if (file.path === targetDir.path) continue;
      try {
        if (await relocate(file.path, joinPath(destination, file.name))) {
          moved++;
        }
      } catch {
        failed.push(file.name);
      }
    }
    await refreshDirectory();
    notify(
      `Moved ${moved} file${moved === 1 ? "" : "s"} to ${isParent ? "parent folder" : targetDir.name}` +
        (failed.length ? `. Failed: ${failed.join(", ")}` : ""),
      failed.length ? "error" : "success",
    );
  }

  async function deleteFiles(list: FileInfo[]) {
    const names = list.map((f) => `"${f.name}"`);
    const what =
      list.length === 1
        ? names[0]
        : `${list.length} files (${names.slice(0, 5).join(", ")}${list.length > 5 ? ", ..." : ""})`;
    // Neither a repository copy nor the browser build has a Trash.
    const where = repo
      ? "It's removed from your copy of the repository. Files you never committed can't be recovered."
      : electronAPI?.isVirtual
        ? "This can't be undone."
        : "It goes to the Trash.";
    const folderNote = list.some((f) => f.isDirectory)
      ? " Everything inside a folder goes with it."
      : "";
    const ok = await askConfirm(`Delete ${what}? ${where}${folderNote}`, {
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;

    const deleted: FileInfo[] = [];
    const failed: string[] = [];
    let lastError = "";
    for (const file of list) {
      try {
        await electronAPI?.deleteFile?.(file.path);
        deleted.push(file);
      } catch (error) {
        failed.push(file.name);
        lastError = errorText(error);
      }
    }
    const gone = new Set(deleted.map((f) => f.path));
    if (
      (selectedFile && gone.has(selectedFile.path)) ||
      gone.has(get(currentFilePath) ?? "")
    ) {
      selectedFile = null;
      currentFilePath.set(null);
    }
    otherSelected = otherSelected.filter((p) => !gone.has(p));
    await refreshDirectory();

    if (list.length === 1) {
      return failed.length
        ? notify(`Failed to delete: ${lastError}`, "error")
        : notify(`Deleted: ${list[0].name}`, "success");
    }
    notify(
      `Deleted ${deleted.length} file${deleted.length === 1 ? "" : "s"}` +
        (failed.length ? `. Failed: ${failed.join(", ")}` : ""),
      failed.length ? "error" : "success",
    );
  }

  function handleMenuAction({
    action,
    file,
  }: {
    action: string;
    file: FileInfo;
  }) {
    // With several files selected, Open, Rename and Save Current apply to the
    // one that was clicked and everything else to the whole selection.
    const many =
      selectedList.length > 1 && selectedList.some((f) => f.path === file.path);
    const targets = many ? selectedList : [file];
    switch (action) {
      case "open":
        return handleOpen(file);
      case "rename-start":
        renamingFile = file;
        return;
      case "delete":
        return deleteFiles(targets);
      case "duplicate":
        return duplicateFiles(targets, "copy");
      case "mirror":
      case "reverse":
        return duplicateFiles(targets, action);
      case "save-to":
        return saveCurrentToFile(file);
      case "reveal":
        return void electronAPI?.revealFile?.(file.path);
    }
    if (action.startsWith("export:")) {
      return many
        ? exportFiles(targets, action.slice(7))
        : exportFile(file, action.slice(7));
    }
  }

  // --- Panel UI ---

  function startResize() {
    const resize = (e: MouseEvent) => {
      sidebarWidth = Math.max(250, Math.min(e.clientX, 800));
    };
    const stop = () => {
      globalThis.removeEventListener("mousemove", resize);
      globalThis.removeEventListener("mouseup", stop);
    };
    globalThis.addEventListener("mousemove", resize);
    globalThis.addEventListener("mouseup", stop);
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && isOpen && !creatingNewFile && !renamingFile) {
      // The shortcut system has already handled it when it prevented the default.
      if (e.defaultPrevented) return;
      if (selectedList.length > 1) otherSelected = [];
      else isOpen = false;
    }
  }

  let countLabel = $derived.by(() => {
    const listed = visibleFiles.filter((f) => f.name !== "..");
    const folders = listed.filter((f) => f.isDirectory).length;
    const count = (n: number, noun: string) =>
      `${n} ${noun}${n === 1 ? "" : "s"}`;
    const fileCount = count(listed.length - folders, "file");
    return folders ? `${count(folders, "folder")}, ${fileCount}` : fileCount;
  });

  function handleWindowClick(e: MouseEvent) {
    if (
      showAddMenu &&
      !(e.target as HTMLElement).closest(".floating-add-container")
    ) {
      showAddMenu = false;
    }
  }

  /** Focuses an input when it appears. */
  function autofocus(node: HTMLInputElement) {
    tick().then(() => node.focus());
  }
</script>

<svelte:window
  onkeydown={handleKeydown}
  onclickcapture={handleWindowClick}
  oncontextmenucapture={handleWindowClick}
/>

<div class="fixed inset-0 z-[1010] flex" class:pointer-events-none={!isOpen}>
  {#if isOpen}
    <div
      transition:fade={{ duration: 200 }}
      class="fixed inset-0 bg-black/50"
      onclick={() => (isOpen = false)}
      role="button"
      tabindex="0"
      aria-label="Close file manager"
      onkeydown={(e) => {
        if (e.key === "Escape") isOpen = false;
      }}
    ></div>
  {/if}

  {#if isOpen && isDraggingPath}
    <div
      class="fixed inset-0 pointer-events-none flex items-center justify-center bg-emerald-500/10 z-[1015]"
      style="left: {sidebarWidth}px;"
    >
      <div
        class="bg-white dark:bg-neutral-800 p-8 rounded-md shadow-2xl flex flex-col items-center border-4 border-dashed border-emerald-500 animate-pulse"
      >
        <CloudArrowUpIcon
          className="size-12 text-emerald-600 dark:text-emerald-400 mb-4"
        />
        <h2
          class="text-2xl font-bold mb-2 text-neutral-900 dark:text-neutral-100"
        >
          Drop Zone
        </h2>
        <p class="text-neutral-500 dark:text-neutral-400">
          Drop file to add as a macro
        </p>
      </div>
    </div>
  {/if}

  <div
    role="complementary"
    aria-label="File manager"
    class="relative flex flex-col h-full bg-white dark:bg-neutral-900 shadow-2xl transform transition-transform duration-300 ease-in-out border-r border-neutral-200 dark:border-neutral-700 pointer-events-auto"
    style="width: {isOpen ? sidebarWidth : 384}px"
    class:translate-x-0={isOpen}
    class:-translate-x-full={!isOpen}
    ondragstart={() => (isDraggingPath = true)}
    ondragend={() => (isDraggingPath = false)}
    ondragover={(e) => {
      e.stopPropagation();
      e.preventDefault();
    }}
    ondrop={(e) => {
      e.stopPropagation();
      e.preventDefault();
    }}
  >
    <button
      type="button"
      class="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-blue-500 z-50 transition-colors appearance-none bg-transparent"
      onmousedown={startResize}
      aria-label="Resize sidebar"
      title="Resize sidebar"
    ></button>

    <div class="{ui.dialogHeader} z-20">
      <h2 class="{ui.title} flex items-center gap-2">
        <FolderIcon className="size-5" />
        Files
      </h2>
      <span class="flex-1"></span>
      <button
        onclick={() => (showGitHubDialog = true)}
        class="{ui.iconBtnSm.neutral} mr-1"
        title="Open from GitHub"
        aria-label="Open from GitHub"
      >
        <GithubIcon className="size-5" />
      </button>
      <button
        onclick={() => (isOpen = false)}
        class={ui.iconBtnSm.neutral}
        aria-label="Close"
      >
        <CloseIcon className="size-5" />
      </button>
    </div>

    <div class="relative z-[60] overflow-visible">
      <FileManagerToolbar
        {searchQuery}
        {sortMode}
        {viewMode}
        {showJavaFiles}
        onsearch={(val) => (searchQuery = val)}
        onsortchange={setSortMode}
        onviewchange={(val) => {
          viewMode = val;
          filePreviews.reloadFailed();
        }}
        ontogglejava={toggleShowJavaFiles}
      />
    </div>

    <FileManagerBreadcrumbs
      currentPath={currentDirectory}
      isAtBase={currentDirectory === baseDirectory}
      onchangeDir={navigateTo}
      onchangeDirDialog={chooseBaseDirectory}
      ongoUp={goUpDirectory}
    />

    {#if repo}
      <GitHubRepoBar {repo} onleave={leaveRepo} onchanged={handleRepoChanged} />
    {/if}

    {#if errorMessage}
      <div
        class="px-4 py-2 bg-red-50 dark:bg-red-900/20 text-xs text-red-600 dark:text-red-400 border-b border-red-100 dark:border-red-900/30"
      >
        {errorMessage}
      </div>
    {/if}

    {#if creatingNewFolder}
      <div
        class="p-3 bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-700"
      >
        <div
          class="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1"
        >
          New Folder Name
        </div>
        <input
          bind:value={newFolderName}
          use:autofocus
          class="{ui.inputSm} w-full mb-2"
          placeholder="New Folder"
          onkeydown={(e) => {
            if (e.key === "Enter") createNewFolder(newFolderName);
            if (e.key === "Escape") creatingNewFolder = false;
          }}
        />

        <div class="flex gap-2">
          <button
            class="{ui.btnSm.primary} flex-1"
            onclick={() => createNewFolder(newFolderName)}>Create</button
          >
          <button
            class="{ui.btnSm.secondary} flex-1"
            onclick={() => (creatingNewFolder = false)}>Cancel</button
          >
        </div>
      </div>
    {/if}

    {#if creatingNewFile}
      <div
        class="p-3 bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-700"
      >
        <div
          class="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1"
        >
          Save the open project as
        </div>
        <input
          bind:value={newFileName}
          use:autofocus
          class="{ui.inputSm} w-full mb-2"
          placeholder="path_name.turt"
          onkeydown={(e) => {
            if (e.key === "Enter") createNewFile(newFileName);
            if (e.key === "Escape") creatingNewFile = false;
          }}
        />

        <div class="flex gap-2">
          <button
            class="{ui.btnSm.success} flex-1"
            onclick={() => createNewFile(newFileName)}>Save</button
          >
          <button
            class="{ui.btnSm.secondary} flex-1"
            onclick={() => (creatingNewFile = false)}>Cancel</button
          >
        </div>
      </div>
    {/if}

    <div class="relative flex-1 overflow-hidden flex flex-col">
      <div class="absolute top-4 right-4 z-[100] floating-add-container">
        <button
          onclick={() => (showAddMenu = !showAddMenu)}
          class="flex items-center justify-center p-1.5 text-neutral-500 hover:text-emerald-600 dark:text-neutral-400 dark:hover:text-emerald-400 bg-white dark:bg-neutral-800 rounded border border-neutral-200 dark:border-neutral-700 shadow-sm hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          title="Add / Import"
          aria-label="Add / Import"
          aria-haspopup="true"
          aria-expanded={showAddMenu}
        >
          <PlusIcon className="size-5" />
        </button>

        {#if showAddMenu}
          <div
            class="{ui.menu} absolute right-0 top-full mt-2 w-48 flex flex-col overflow-hidden"
            role="menu"
            tabindex="-1"
            use:menuNavigation
            onclose={() => (showAddMenu = false)}
          >
            <button
              onclick={() => {
                void startNewFile();
                showAddMenu = false;
              }}
              class={ui.menuItem}
            >
              <DocumentIcon
                className="size-4 text-emerald-600 dark:text-emerald-400"
              />
              Save As…
            </button>

            <button
              onclick={() => {
                creatingNewFolder = true;
                showAddMenu = false;
              }}
              class={ui.menuItem}
            >
              <FolderPlusIcon className="size-4 text-blue-500" />
              New Folder
            </button>

            <div
              class="h-px bg-neutral-200 dark:bg-neutral-700 my-1 w-full"
              role="presentation"
              aria-hidden="true"
            ></div>

            <button
              onclick={() => {
                fileInput?.click();
                showAddMenu = false;
              }}
              class={ui.menuItem}
            >
              <UploadIcon className="size-4 text-emerald-500" />
              Import File
            </button>

            <button
              onclick={() => {
                javaInput?.click();
                showAddMenu = false;
              }}
              class={ui.menuItem}
            >
              <CodeBracketSquareIcon className="size-4 text-orange-500" />
              Import Code
            </button>

            {#if electronAPI?.followJavaFile}
              <button
                onclick={async () => {
                  showAddMenu = false;
                  if (await followJavaFile()) isOpen = false;
                }}
                title="Show a Java or Kotlin file's paths on the field, updated each time you save it in your editor"
                class={ui.menuItem}
              >
                <EyeIcon className="size-4 text-emerald-600" />
                Follow Java/Kotlin File
              </button>
            {/if}

            <button
              onclick={() => {
                showGitHubDialog = true;
                showAddMenu = false;
              }}
              class={ui.menuItem}
            >
              <GithubIcon />
              Open from GitHub
            </button>

            <button
              onclick={() => {
                isOpen = false;
                showTelemetryDialog.set(true);
                showAddMenu = false;
              }}
              class={ui.menuItem}
            >
              <ServerStackIcon className="size-4 text-blue-500" />
              Import Telemetry
            </button>
          </div>
        {/if}
      </div>

      <input
        bind:this={javaInput}
        type="file"
        accept=".java,.kt"
        class="hidden"
        onchange={(e) => onFileChosen(e, importJavaFile)}
        tabindex="-1"
      />
      <input
        bind:this={fileInput}
        type="file"
        accept=".turt,.pp"
        class="hidden"
        onchange={(e) => onFileChosen(e, importProjectFile)}
        tabindex="-1"
      />

      {#if showJavaFiles && unimportableCount}
        <p class="px-3 py-1 text-xs text-neutral-600 dark:text-neutral-400">
          Not shown: {unimportableCount} Java/Kotlin
          {unimportableCount === 1 ? "file" : "files"} with no Pedro paths to import.
        </p>
      {/if}
      {#if loading}
        <div
          class="flex-1 flex items-center justify-center text-neutral-500 dark:text-neutral-400 text-sm h-full"
        >
          <LoadingSpinner />
        </div>
      {:else if visibleFiles.length === 0}
        <div
          class="flex-1 flex flex-col items-center justify-center text-neutral-500 dark:text-neutral-400 p-8 text-center h-full"
        >
          <DocumentIcon className="size-12 mb-2 opacity-30" />
          <p class="text-sm">No files found</p>
          {#if searchQuery}
            <button
              class="{ui.link} text-xs mt-2"
              onclick={() => (searchQuery = "")}>Clear search</button
            >
          {:else}
            <button class="{ui.link} text-xs mt-2" onclick={startNewFile}
              >Create a new file</button
            >
          {/if}
        </div>
      {:else if viewMode === "list"}
        <FileList {...fileBrowserProps} />
      {:else}
        <FileGrid {...fileBrowserProps} />
      {/if}
    </div>

    <div
      class="p-2 text-xs text-neutral-500 dark:text-neutral-400 border-t border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 flex justify-between items-center"
    >
      <div class="flex items-center gap-2">
        <button
          onclick={handleRefresh}
          class="{ui.iconBtnSm.neutral} shrink-0"
          title="Refresh"
          aria-label="Refresh"
        >
          <ArrowCircleIcon className="size-5" />
        </button>
        <span>{countLabel}</span>
      </div>
      {#if selectedList.length > 1}
        <span class="truncate max-w-[220px]"
          >{selectedList.length} selected · primary: {selectedFile?.name}</span
        >
      {:else if selectedFile}
        <span class="truncate max-w-[150px]">{selectedFile.name}</span>
      {/if}
    </div>
  </div>
</div>

<GitHubOpenDialog bind:show={showGitHubDialog} onopened={showRepo} />
