// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { pedroConstants } from "./pedroConstants";
import type { CodeLanguage, Line, SequenceItem } from "../../types";
import { validSpeed } from "../../utils/timeCalculator/speedCap";
import { toUser, type CoordinateSystem } from "../../utils/coordinates";
import pkg from "../../../package.json";

export type CodeUnits = "imperial" | "metric";

/**
 * A length (stored in inches) as a Java expression. Metric exports show
 * centimetres wrapped in cmToInches() so the numbers match what the user
 * sees in the app.
 */
export function javaLength(inches: number, units: CodeUnits): string {
  return units === "metric"
    ? `cmToInches(${(inches * 2.54).toFixed(3)})`
    : inches.toFixed(3);
}

/**
 * Formats generated Java with prettier. Prettier and its Java plugin are
 * large, so they are loaded on first use rather than with the app. If
 * formatting fails the unformatted source is returned.
 */
export async function formatJava(source: string): Promise<string> {
  try {
    const [{ default: prettier }, { default: javaPlugin }] = await Promise.all([
      import("prettier"),
      import("prettier-plugin-java"),
    ]);
    return await prettier.format(source, {
      parser: "java",
      plugins: [javaPlugin],
    });
  } catch (error) {
    console.error("Code formatting error:", error);
    return source;
  }
}

/** The sequence with every macro replaced by its own steps, recursively. */
export function flattenMacros(sequence: SequenceItem[]): SequenceItem[] {
  return sequence.flatMap((item) =>
    item.kind === "macro" ? flattenMacros(item.sequence ?? []) : [item],
  );
}

/** Comment block placed at the top of generated Java files. */
export const AUTO_GENERATED_FILE_WARNING_MESSAGE: string = `
/* ============================================================= *
 *                 Turtle Tracer — Auto-Generated                *
 *                                                               *
 *  Version: ${pkg.version}.                                              *
 *  Copyright (c) ${new Date().getFullYear()} Matthew Allen                             *
 *                                                               *
 *  THIS FILE IS AUTO-GENERATED — DO NOT EDIT MANUALLY.          *
 *  Changes will be overwritten when regenerated.                *
 * ============================================================= */
`;

export type FormatOptions = {
  coordinateSystem: CoordinateSystem;
  codeUnits: CodeUnits;
  /** Java when missing. */
  language?: CodeLanguage;
  /**
   * Alliance mirroring: every pose and heading written into the code goes
   * through the `ctx` AutoContext variable, so it is mirrored when the driver
   * picks the other alliance.
   */
  mirror?: boolean;
};

/**
 * The TurtleTracerLib classes mirrored code uses (Java form, without
 * semicolons): the alliance enum, the AutoContext that carries the driver's
 * choices, the mirror policy it sets on it, and AutoSelection, which it
 * records the result in.
 */
export const MIRRORING_IMPORTS = [
  "import com.turtletracerlib.auto.Alliance",
  "import com.turtletracerlib.auto.AutoContext",
  "import com.turtletracerlib.auto.AutoSelection",
  "import com.turtletracerlib.auto.MirrorPolicy",
];

/**
 * The TurtleTracerLib classes an auto that only records its alliance uses
 * (Java form, without semicolons): one drawn for an alliance, not mirrored.
 */
export const RECORD_ALLIANCE_IMPORTS = [
  "import com.turtletracerlib.auto.Alliance",
  "import com.turtletracerlib.auto.AutoSelection",
];

/** "red" or "blue", for comments. */
const allianceWord = (drawnFor: string) =>
  drawnFor === "BLUE" ? "blue" : "red";

/**
 * The statement that tells TurtleTracerLib an auto that isn't mirrored runs
 * for its own alliance and never mirrors, so TeleOp can read both from
 * AutoSelection.
 */
export function recordAllianceCode(drawnFor: string, kotlin: boolean): string {
  return `// Drawn for the ${allianceWord(drawnFor)} alliance and never mirrored. TeleOp can read both from AutoSelection.
        AutoSelection.record(Alliance.${drawnFor}, false)${kotlin ? "" : ";"}`;
}

/**
 * The statement a mirrored auto records what its context decided with: the
 * alliance it runs for and whether it is mirrored, for TeleOp.
 */
export function recordContextCode(kotlin: boolean): string {
  return `AutoSelection.record(ctx)${kotlin ? "" : ";"} // The alliance it runs for, and whether it's mirrored, for TeleOp`;
}

/**
 * The mirror policy a class says it has in its @TurtleAuto, so the auto
 * selector's menu shows what the code will do: following the alliance when
 * it mirrors, never otherwise.
 */
export function annotationMirrorArgs(mirror: boolean): string {
  return `, mirror = MirrorPolicy.${mirror ? "FOLLOW_ALLIANCE" : "NEVER"}, overrideMirror = true`;
}

/**
 * The `ctx` a mirrored class works with: the driver's choices, for paths
 * drawn for `drawnFor`. Each project says which alliance it is drawn for, so
 * each decides for itself whether it is mirrored.
 */
export function contextForDrawnFor(drawnFor: string): string {
  return `autoContext.drawnFor(Alliance.${drawnFor}).mirroring(MirrorPolicy.FOLLOW_ALLIANCE)`;
}

/** A Pose expression, mirrored through `ctx` when the export mirrors. */
export function mirroredPose(code: string, mirror?: boolean): string {
  return mirror ? `ctx.pose(${code})` : code;
}

/** A heading expression in radians, mirrored through `ctx` when the export mirrors. */
export function mirroredHeading(code: string, mirror?: boolean): string {
  return mirror ? `ctx.heading(${code})` : code;
}

/**
 * A number for a `double` parameter. Java widens `90` itself; Kotlin
 * doesn't, so Kotlin gets `90.0`.
 */
export function doubleCode(value: number, language?: CodeLanguage): string {
  const text = String(value);
  return language === "kotlin" && /^-?\d+$/.test(text) ? `${text}.0` : text;
}

/**
 * A speed as a `double` argument. It has to be written with a decimal point:
 * Pedro's `at(...)` takes a boxed `Double`, which Java won't make from `30`.
 */
function speedLiteral(speed: number): string {
  return Number.isInteger(speed) ? speed.toFixed(1) : String(speed);
}

/**
 * The import line for the team's Pedro constants class (which the speed limits
 * read `foresightConfig` from), without its semicolon; empty for a class in no
 * package, which can't be imported.
 */
export function constantsImport(): string {
  const { qualifiedName } = pedroConstants();
  return qualifiedName.includes(".") ? `import ${qualifiedName}` : "";
}

/**
 * What to tell the user about the speed limits in the code, in the place they
 * start: they only compile if the user's Constants has `foresightConfig`.
 */
export function speedLimitNote(language: CodeLanguage | undefined): string {
  const kotlin = language === "kotlin";
  return `// Max speeds are set through Constants.foresightConfig (Pedro's "Modifying Constants").
      // If the build fails with ${
        kotlin
          ? `"Unresolved reference 'foresightConfig'"`
          : `"cannot find symbol ... foresightConfig"`
      }, your Constants ${kotlin ? "object" : "class"} needs ${
        kotlin
          ? "a @JvmField var foresightConfig"
          : "a public static ForesightConfig foresightConfig"
      } that your Follower is built from.`;
}

/** The Pedro modifier that limits a path or chain to `speed` in/s. */
const speedModifier = (speed: number) =>
  `.with(${pedroConstants().className}.foresightConfig.maxVelocityConstraint.at(${speedLiteral(speed)}))`;

/** The speed limits to write for each line, and whether there are any. */
export interface SpeedCodes {
  /** For the line's own path. */
  own: string[];
  /** For the chain that starts at the line; empty for a line that continues one. */
  chain: string[];
  any: boolean;
}

export function speedCodes(lines: Line[]): SpeedCodes {
  const own = lines.map((line) => {
    const speed = validSpeed(line.maxSpeed);
    return speed === undefined ? "" : speedModifier(speed);
  });
  const chain = lines.map((line, idx) => {
    const speed = validSpeed(line.chainMaxSpeed);
    return idx > 0 && line.isChain === true
      ? ""
      : speed === undefined
        ? ""
        : speedModifier(speed);
  });
  return {
    own,
    chain,
    any: own.some(Boolean) || chain.some(Boolean),
  };
}

/** A heading as stored on a point, a piecewise segment or a chain. */
export type HeadingConfig = {
  heading?: string;
  degrees?: number;
  startDeg?: number;
  endDeg?: number;
  targetX?: number;
  targetY?: number;
  reverse?: boolean;
  segments?: HeadingConfig[];
  tEnd?: number;
};

/**
 * FTC coordinates for generated code. The generated buildPose() converts back
 * with 72.0 (a standard 144" field) whatever field the app shows, so these
 * must use the standard field too.
 */
export const STANDARD_FTC = {
  coordinateSystem: "FTC",
  fieldWidth: 144,
  fieldHeight: 144,
} as const;

/**
 * A pose literal. With FTC coordinates it goes through the generated
 * buildPose() helper, which converts to Pedro coordinates.
 */
export function poseCode(
  pt: { x: number; y: number },
  opts: FormatOptions,
  degrees?: number,
): string {
  const { codeUnits } = opts;
  if (opts.coordinateSystem === "FTC") {
    const u = toUser(pt, STANDARD_FTC);
    const heading = (degrees ?? 0).toFixed(3);
    return mirroredPose(
      `buildPose(${javaLength(u.x, codeUnits)}, ${javaLength(u.y, codeUnits)}, ${heading})`,
      opts.mirror,
    );
  }
  const heading = degrees === undefined ? "0.0" : degrees.toFixed(3);
  return mirroredPose(
    `p.of(${javaLength(pt.x, codeUnits)}, ${javaLength(pt.y, codeUnits)}, ${heading})`,
    opts.mirror,
  );
}

export function angleCode(degrees: number, opts: FormatOptions): string {
  return mirroredHeading(
    opts.coordinateSystem === "FTC"
      ? `Math.toRadians(${degrees.toFixed(3)})`
      : `Math.toRadians(${doubleCode(degrees, opts.language)})`,
    opts.mirror,
  );
}

/**
 * One state of an OpMode's state machine, `body` being its statements: a
 * `case` in Java, and a `when` branch in Kotlin (which doesn't fall through).
 */
export function stateCase(
  step: number,
  body: string,
  language?: CodeLanguage,
): string {
  return language === "kotlin"
    ? `\n        ${step} -> {\n          ${body}\n        }`
    : `\n        case ${step}:\n          ${body}\n          break;`;
}

/** Writes the arguments of an interpolator, e.g. the two angles of a linear one. */
export type InterpolatorArgs = (h: HeadingConfig) => string;

/**
 * e.g. `Interpolator.tangent.reverse()`. Pedro's `.reverse()` adds 180° to
 * any interpolator, but a reversed linear heading turns the long way round,
 * which Pedro calls `longLinear`.
 */
function interpolatorCode(h: HeadingConfig, args: InterpolatorArgs): string {
  if (h.heading === "linear" && h.reverse) {
    return `Interpolator.longLinear(${args(h)})`;
  }
  let base: string;
  switch (h.heading) {
    case "constant":
    case "linear":
    case "facingPoint":
      base = `Interpolator.${h.heading}(${args(h)})`;
      break;
    case "tangential":
      base = "Interpolator.tangent";
      break;
    default:
      return "";
  }
  return h.reverse ? `${base}.reverse()` : base;
}

/** The path builder call that sets its heading, e.g. `.linear(a, b)`. */
export function headingMethodCode(
  h: HeadingConfig,
  args: InterpolatorArgs,
  language?: CodeLanguage,
): string {
  if (h.heading === "piecewise") {
    const segments = h.segments ?? [];
    if (segments.length === 0) return ".tangent()";
    const until = segments
      .map(
        (seg) =>
          `.until(${doubleCode(seg.tEnd as number, language)}, ${interpolatorCode(seg, args)})`,
      )
      .join("\n          ");
    // Reverse is set per segment; a piecewise heading has no toggle of its own.
    return `.heading(Interpolator.piecewise()\n          ${until}\n        )`;
  }

  if (h.reverse) {
    if (h.heading === "tangential") return ".reverseTangent()";
    const code = interpolatorCode(h, args);
    return code ? `.heading(${code})` : "";
  }

  switch (h.heading) {
    case "constant":
      return `.constant(${args(h)})`;
    case "linear":
      return `.linear(${args(h)})`;
    case "tangential":
      return ".tangent()";
    case "facingPoint":
      return `.facingPoint(${args(h)})`;
    default:
      return "";
  }
}

/** The heading a chain's first line sets for the whole chain, if any. */
export function chainGlobalHeading(
  lines: Line[],
  idx: number,
): HeadingConfig | null {
  let root = idx;
  while (root > 0 && lines[root].isChain) root--;
  const line = lines[root];
  if (!line.globalHeading || line.globalHeading === "none") return null;
  return {
    heading: line.globalHeading,
    reverse: line.globalReverse,
    degrees: line.globalDegrees,
    startDeg: line.globalStartDeg,
    endDeg: line.globalEndDeg,
    targetX: line.globalTargetX,
    targetY: line.globalTargetY,
    segments: line.globalSegments,
  };
}

/**
 * Splits items (one per line) into chains: a line that isn't chained starts
 * a new group, and the chained lines after it join that group.
 */
export function groupChains<T>(lines: Line[], items: T[]): T[][] {
  const groups: T[][] = [];
  items.forEach((item, i) => {
    if (i > 0 && lines[i].isChain) groups.at(-1)!.push(item);
    else groups.push([item]);
  });
  return groups;
}

/**
 * Makes names unique by adding _1, _2, ... to repeats:
 * ["a", "a", "b"] -> ["a", "a_1", "b"].
 */
export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>();
  const repeats = new Map<string, number>();
  return names.map((name) => {
    let candidate = name;
    let n = repeats.get(name) ?? 0;
    // A suffixed name can already be taken by a name that was given as it is.
    while (used.has(candidate)) candidate = `${name}_${++n}`;
    repeats.set(name, n);
    used.add(candidate);
    return candidate;
  });
}

/** A line's name as a Java identifier, or `fallback` if it has none. */
export function identifierFor(name: string | undefined, fallback: string) {
  return name ? name.replaceAll(/[^a-zA-Z0-9]/g, "") : fallback;
}

const JAVA_KEYWORDS = new Set(
  (
    "abstract assert boolean break byte case catch char class const continue " +
    "default do double else enum extends final finally float for goto if " +
    "implements import instanceof int interface long native new package " +
    "private protected public return short static strictfp super switch " +
    "synchronized this throw throws transient try void volatile while true " +
    "false null var record yield"
  ).split(" "),
);

/** Kotlin's hard keywords that Java doesn't have, which can't name a class or variable. */
const KOTLIN_KEYWORDS = new Set(
  "as fun in is object typealias typeof val var when".split(" "),
);

const isKotlinKeyword = (name: string) =>
  KOTLIN_KEYWORDS.has(name) || JAVA_KEYWORDS.has(name);

/** A variable name for generated Kotlin, in backticks if it's a keyword there. */
function kotlinIdentifier(name: string): string {
  return isKotlinKeyword(name) ? `\`${name}\`` : name;
}

/**
 * A name from `identifierFor` as a variable in generated code. One that starts
 * with a digit, or is a Java keyword, gets an underscore in front; Kotlin
 * keywords go in backticks. Only for variables: the name in `pp.get()` stays
 * as it is, because the library works it out the same way.
 */
export function asVariable(name: string, kotlin: boolean): string {
  const needsPrefix = /^\d/.test(name) || (!kotlin && JAVA_KEYWORDS.has(name));
  const safe = needsPrefix ? `_${name}` : name;
  return kotlin ? kotlinIdentifier(safe) : safe;
}

/** A project file's name without its folder or extension ("" without one). */
export function projectBaseName(fileName: string | null | undefined): string {
  const name = (fileName ?? "").split(/[\\/]/).pop() ?? "";
  return name.replace(/\.(turt|pp)$/i, "");
}

/**
 * A valid Java class name for a project file. Java requires a public class
 * to share its file's name, so generated files are named after the project
 * and declare a class with the same name. Kotlin doesn't require it, but its
 * files are named the same way.
 */
export function javaClassName(
  fileName: string | null | undefined,
  fallback: string,
  language?: CodeLanguage,
): string {
  let name = projectBaseName(fileName).replaceAll(/[^a-zA-Z0-9]/g, "_");
  if (!/[a-zA-Z0-9]/.test(name)) return fallback;
  if (/^\d/.test(name)) name = `Auto${name}`;
  const reserved =
    language === "kotlin" ? isKotlinKeyword(name) : JAVA_KEYWORDS.has(name);
  if (reserved) name += "Auto";
  return name;
}
