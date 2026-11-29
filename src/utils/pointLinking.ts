// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import type {
  Line,
  SequenceItem,
  SequenceWaitItem,
  SequenceRotateItem,
} from "../types";

// Update linked waypoints: shares endpoint x/y
export function updateLinkedWaypoints(
  allLines: Line[],
  changedLineId: string,
): Line[] {
  const changedLine = allLines.find((l) => l.id === changedLineId);
  if (!changedLine?.name) return allLines;

  // Find other lines with the same non-empty name
  const linkedLines = allLines.filter(
    (l) => l.id !== changedLineId && l.name === changedLine.name,
  );

  if (linkedLines.length === 0) return allLines;

  // Update their endpoints to match the changed line
  return allLines.map((l) => {
    if (l.id !== changedLineId && l.name === changedLine.name) {
      return {
        ...l,
        endPoint: {
          ...l.endPoint,
          x: changedLine.endPoint.x,
          y: changedLine.endPoint.y,
        },
      };
    }
    return l;
  });
}

// Handle renaming of a waypoint
export function handleWaypointRename(
  allLines: Line[],
  lineId: string,
  newName: string,
): Line[] {
  const lineToRename = allLines.find((l) => l.id === lineId);
  if (!lineToRename) return allLines;

  // If new name is empty, just rename and it is unlinked
  if (!newName) {
    return allLines.map((l) => (l.id === lineId ? { ...l, name: newName } : l));
  }

  // Check if there are existing lines with the new name
  const targetGroupLine = allLines.find(
    (l) => l.name === newName && l.id !== lineId,
  );

  let updatedLine: Line;

  if (targetGroupLine) {
    // Adopt the position of the group
    updatedLine = {
      ...lineToRename,
      name: newName,
      endPoint: {
        ...lineToRename.endPoint,
        x: targetGroupLine.endPoint.x,
        y: targetGroupLine.endPoint.y,
      },
    };
  } else {
    // Just rename, it starts a new group (or is unique)
    updatedLine = {
      ...lineToRename,
      name: newName,
    };
  }

  return allLines.map((l) => (l.id === lineId ? updatedLine : l));
}

// Update linked wait events: shares duration
export function updateLinkedWaits(
  sequence: SequenceItem[],
  changedWaitId: string,
): SequenceItem[] {
  const changedItem = sequence.find(
    (s) => s.kind === "wait" && s.id === changedWaitId,
  ) as SequenceWaitItem | undefined;

  if (!changedItem?.name) return sequence;

  return sequence.map((s) => {
    if (
      s.kind === "wait" &&
      s.id !== changedWaitId &&
      s.name === changedItem.name
    ) {
      return {
        ...s,
        durationMs: changedItem.durationMs,
      };
    }
    return s;
  });
}

// Handle renaming of a wait event
export function handleWaitRename(
  sequence: SequenceItem[],
  waitId: string,
  newName: string,
): SequenceItem[] {
  const waitToRename = sequence.find(
    (s) => s.kind === "wait" && s.id === waitId,
  ) as SequenceWaitItem | undefined;

  if (!waitToRename) return sequence;

  // If new name is empty, just rename
  if (!newName) {
    return sequence.map((s) =>
      s.kind === "wait" && s.id === waitId ? { ...s, name: newName } : s,
    );
  }

  // Check if there are existing waits with the new name
  const targetGroupWait = sequence.find(
    (s) => s.kind === "wait" && s.name === newName && s.id !== waitId,
  ) as SequenceWaitItem | undefined;

  let updatedWait: SequenceWaitItem;

  if (targetGroupWait) {
    // Adopt the duration of the group
    updatedWait = {
      ...waitToRename,
      name: newName,
      durationMs: targetGroupWait.durationMs,
    };
  } else {
    updatedWait = {
      ...waitToRename,
      name: newName,
    };
  }

  return sequence.map((s) =>
    s.kind === "wait" && s.id === waitId ? updatedWait : s,
  );
}

// Check if a line is linked
export function isLineLinked(allLines: Line[], lineId: string): boolean {
  const line = allLines.find((l) => l.id === lineId);
  if (!line?.name) return false;
  return allLines.some((l) => l.id !== lineId && l.name === line.name);
}

// Names that other items use, once each, leaving out `own`: what a name field can suggest
export function otherNames(items: { name?: string }[], own?: string): string[] {
  return [
    ...new Set(
      items.map((i) => i.name).filter((n): n is string => !!n && n !== own),
    ),
  ];
}

// Names suggested for a wait or a turn: only those of its own kind, as linking only joins like with like
export function otherStepNames(
  sequence: SequenceItem[],
  kind: "wait" | "rotate",
  own?: string,
): string[] {
  return otherNames(
    sequence.filter(
      (s): s is SequenceWaitItem | SequenceRotateItem => s.kind === kind,
    ),
    own,
  );
}

// "Path 2, Path 5": the other paths that share the name of the path at `idx`
export function linkedPathLabels(allLines: Line[], idx: number): string {
  const name = allLines[idx]?.name;
  if (!name) return "";
  return allLines
    .flatMap((l, i) => (i !== idx && l.name === name ? [`Path ${i + 1}`] : []))
    .join(", ");
}

// The tooltip text for a linked path, or "" when it is not linked
export function linkedPathNote(allLines: Line[], idx: number): string {
  const labels = linkedPathLabels(allLines, idx);
  return labels
    ? `Also used by ${labels}. These paths share one position (X/Y). Control points & events remain independent. Rename this path to unlink it.`
    : "";
}

// The tooltip text for a linked wait or turn, or "" when it is not linked
export function linkedStepNote(
  sequence: SequenceItem[],
  item: SequenceItem,
): string {
  if (item.kind === "wait" && isWaitLinked(sequence, item.id)) {
    return `Waits with the same name share their duration. This one shares it with others named '${item.name}'. Rename it to unlink it.`;
  }
  if (item.kind === "rotate" && isRotateLinked(sequence, item.id)) {
    return `Turns with the same name share their heading. This one shares it with others named '${item.name}'. Rename it to unlink it.`;
  }
  return "";
}

// Check if a wait is linked
export function isWaitLinked(
  sequence: SequenceItem[],
  waitId: string,
): boolean {
  const wait = sequence.find((s) => s.kind === "wait" && s.id === waitId) as
    | SequenceWaitItem
    | undefined;
  if (!wait?.name) return false;
  return sequence.some(
    (s) => s.kind === "wait" && s.id !== waitId && s.name === wait.name,
  );
}

// Update linked rotate events: shares degrees
export function updateLinkedRotations(
  sequence: SequenceItem[],
  changedRotateId: string,
): SequenceItem[] {
  const changedItem = sequence.find(
    (s) => s.kind === "rotate" && s.id === changedRotateId,
  ) as SequenceRotateItem | undefined;

  if (!changedItem?.name) return sequence;

  return sequence.map((s) => {
    if (
      s.kind === "rotate" &&
      s.id !== changedRotateId &&
      s.name === changedItem.name
    ) {
      return {
        ...s,
        degrees: changedItem.degrees,
      };
    }
    return s;
  });
}

// Handle renaming of a rotate event
export function handleRotateRename(
  sequence: SequenceItem[],
  rotateId: string,
  newName: string,
): SequenceItem[] {
  const rotateToRename = sequence.find(
    (s) => s.kind === "rotate" && s.id === rotateId,
  ) as SequenceRotateItem | undefined;

  if (!rotateToRename) return sequence;

  // If new name is empty, just rename
  if (!newName) {
    return sequence.map((s) =>
      s.kind === "rotate" && s.id === rotateId ? { ...s, name: newName } : s,
    );
  }

  // Check if there are existing rotates with the new name
  const targetGroupRotate = sequence.find(
    (s) => s.kind === "rotate" && s.name === newName && s.id !== rotateId,
  ) as SequenceRotateItem | undefined;

  let updatedRotate: SequenceRotateItem;

  if (targetGroupRotate) {
    // Adopt the degrees of the group
    updatedRotate = {
      ...rotateToRename,
      name: newName,
      degrees: targetGroupRotate.degrees,
    };
  } else {
    updatedRotate = {
      ...rotateToRename,
      name: newName,
    };
  }

  return sequence.map((s) =>
    s.kind === "rotate" && s.id === rotateId ? updatedRotate : s,
  );
}

// Check if a rotate is linked
export function isRotateLinked(
  sequence: SequenceItem[],
  rotateId: string,
): boolean {
  const rotate = sequence.find(
    (s) => s.kind === "rotate" && s.id === rotateId,
  ) as SequenceRotateItem | undefined;
  if (!rotate?.name) return false;
  return sequence.some(
    (s) => s.kind === "rotate" && s.id !== rotateId && s.name === rotate.name,
  );
}

/**
 * Waits and turns that share a name share their settings. After `changed` is
 * added or edited in `sequence`, brings the others that share its name into
 * line with it. Other kinds of step aren't linked.
 */
export function updateLinkedItems(
  sequence: SequenceItem[],
  changed: SequenceItem,
): SequenceItem[] {
  if (changed.kind === "wait") return updateLinkedWaits(sequence, changed.id);
  if (changed.kind === "rotate") {
    return updateLinkedRotations(sequence, changed.id);
  }
  return sequence;
}

// Rename a wait or a turn: joining a name adopts that group's value (not the reverse)
export function renameStep(
  sequence: SequenceItem[],
  item: SequenceItem,
  newName: string,
): SequenceItem[] {
  if (item.kind === "wait") return handleWaitRename(sequence, item.id, newName);
  if (item.kind === "rotate") {
    return handleRotateRename(sequence, item.id, newName);
  }
  return sequence;
}
