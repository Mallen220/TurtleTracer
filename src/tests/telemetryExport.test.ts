// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { generateJavaCode } from "../lib/exporters/javaExporter";
import type { Point, Line } from "../types";

describe("generateJavaCode Telemetry Logic", () => {
  const startPoint: Point = {
    x: 0,
    y: 0,
    heading: "constant",
    degrees: 0,
  };
  const lines: Line[] = [
    {
      endPoint: { x: 10, y: 10, heading: "constant", degrees: 0 },
      controlPoints: [],
      color: "#000000",
    },
  ];

  it("should generate Panels telemetry by default", async () => {
    const code = await generateJavaCode(startPoint, lines, true, []);
    expect(code).toContain("import com.bylazar.telemetry.JoinedTelemetry;");
    expect(code).toContain("telemetry = new JoinedTelemetry(");
    expect(code).toContain("PanelsTelemetry.INSTANCE.getFtcTelemetry()");
    expect(code).toContain("telemetry.update();");
  });

  it("should generate Panels telemetry when explicitly requested", async () => {
    const code = await generateJavaCode(
      startPoint,
      lines,
      true,
      [],
      "org.test",
      "Panels",
    );
    expect(code).toContain("import com.bylazar.telemetry.JoinedTelemetry;");
    expect(code).toContain("telemetry = new JoinedTelemetry(");
    expect(code).toContain("PanelsTelemetry.INSTANCE.getFtcTelemetry()");
    expect(code).toContain("telemetry.update();");
  });

  it("should generate Dashboard telemetry when requested", async () => {
    const code = await generateJavaCode(
      startPoint,
      lines,
      true,
      [],
      "org.test",
      "Dashboard",
    );
    expect(code).toContain("import com.acmerobotics.dashboard.FtcDashboard;");
    expect(code).toContain("telemetry = new MultipleTelemetry(");
    expect(code).toContain("FtcDashboard.getInstance().getTelemetry()");
    expect(code).toContain("telemetry.update();");
    expect(code).not.toContain("panelsTelemetry");
  });

  it("should generate Standard telemetry when requested", async () => {
    const code = await generateJavaCode(
      startPoint,
      lines,
      true,
      [],
      "org.test",
      "Standard",
    );
    expect(code).toContain('telemetry.addData("Status", "Initialized");');
    expect(code).toContain("telemetry.update();");
    expect(code).not.toContain("panelsTelemetry");
    expect(code).not.toContain("FtcDashboard");
  });

  it("should generate no telemetry when requested", async () => {
    const code = await generateJavaCode(
      startPoint,
      lines,
      true,
      [],
      "org.test",
      "None",
    );
    expect(code).not.toContain("panelsTelemetry");
    expect(code).not.toContain("FtcDashboard");
    expect(code).not.toContain('telemetry.addData("Status"');
  });
});
