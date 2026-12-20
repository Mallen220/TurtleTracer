## 2.7.2 (2026-12-20)

- Remove Plugins. Clamp robot poses to rotated field bounds. Expand built-in themes and shortcut support. Clarify Path Linking capability. Move Settings around to be nicer. Wrap OpMode telemetry for Panels and Dashboard. Route feedback submissions through relay. Added the ability to not automatically check for updates. Cleanup update dialog. Correct reverse linear heading sweeps on 180 turns. Restrict file access to supported types. Update Electron. Fix FTC obstacle coordinates and trim dead code.

## 2.7.1 (2026-11-20)

- Add multi-file selection and export. Add exports from file manager. Show in Finder option. Add configurable strategy sheets. Modernize animation export options. Instead of scale, use actual resolutions for images and add custom resolution for animated. Fix optimizer sometimes going through obstacles. Improve search functionality for clarity and completeness. Improve the points exporter to be more meaningful and readable. Fixed history so that it actually works without deleting paths. Fix timeline hover alignment and disable dragging img assets. Fix robot features properties having the wrong name. Update CodeTab to use the current file name. When users have a custom typed class name, update it when the file name changes. Fix Browser icon. Removed Squared Corners interface option. Windows default folder now uses app.getPath("documents") instead of process.env.HOME. Telemetry keeps one connection per window, and a replaced socket's late close event is ignored. A closed window drops its connection. Used atomic saving via rename to prevent files being lost of power failure. file:list skips an unreadable entry, such as a broken symlink, instead of returning an empty folder. Turning a plugin on now asks first, saying it can read, change and delete any file and use the saved GitHub sign-in. The updater runs the install.sh from the release tag (…/v2.7.1/install.sh) instead of main. The .. substring check in validateArbitraryPath is gone, so names like Red..v2.turt work. The updater strips only a leading v from the version tag. Bundled plugins now update, but only if you haven't edited them. Telemetry drops a line over 1 MB, validates the host and port, and times out connecting after 10 seconds.

## 2.7.0 (2026-11-04)

- Add alliance mirroring support (Requires TurtleTracerLib 3.1.x+). This lets users remember alliance from Auto->TeleOp and use one OpMode for all their autos with an AutoChooser. Teams that already have a solution their happy with don't need to use this, it's totally optional but they should still upgrade. Add configurable command registrar export for OP Modes. Add control points and paths where the mouse is. Added the T value to the field page. Bump the node versions.

## 2.6.1 (2026-10-27)

- Add event markers in the paths tab. Change robot defaults to be more realistic for most teams. Added "Previous" heading support, delete the start heading in a constant or linear path to check it out. Import Pedro constants into settings. Fix a bunch of old v2 simulation logic regarding the heading. Fixed optimizer over penalizing. Stop suggesting changing P when the robot can't change p. Possible fixed leaking paths that invalidated some session. Fix Linux window and app icons. Fixed bug on some OS's where toggle profiles led to stale states. Security Updates.

## 2.6.0 (2026-10-25)

- Added experimental Kotlin code export and import support. Please report bugs involving Kotlin as they are currently unlikely to be independently tested. Simulate path overshooting on sharp turns. Added warning for piecewise angles being unreachable and suggest fixes. Telemetry now automatically watches robot behavior to correct visualizer settings. Support for Feedforward tuned values making the simulation substantially more accurate. Support added for the updated .pp format. Older .pp files are still supported. Allow snapping without forcing users to enable the grid. Both still rely on the same global sizing scheme. Updated the documentation and made it easier to maintain. Make the path chaining button more explicitly clear by adding it during the onboarding tutorial and hinting on hover. Fixed Bug where obstacles were sometimes ignores. Each path or chain can have its own max speed, and it's included in exported code. Bends the robot can't follow at speed are shown running wide, with a warning and a one-click speed fix. The desktop app reads your robot project (constants class, Pedro version, command library) and uses it in exported code. The path optimizer is better at leaving paths that are already good alone.

## 2.5.1 (2026-10-18)

- Code cleanup. Recursively check for heading changes within piecewise heading types to ensure the UI doesn't become stale. Insert after on a path was not working in some cases. It should be fixed now. The robot overlay for custom parts now scales with the robot and zoom engine.

## 2.5.0 (2026-10-12)

- Allow users to import paths directly from github and commit to the project from Browser or desktop. Allow users to watch Java files similar to MeepMeep. Updated the control point UI and fixed history and drag/drop test. The stats panel now responds to mouse clicks. Change default accent color to emerald and path color to purple. Added a new install script with better support for rate limiting and windows devices. Add project folder prompt for first saves not on app boot. Fixed a bug on some linux distros while installing. Added experimental support for Ivy and made it easier to add or edit command libraries in the future. Major performance improvements fixing poor frame rate on many lower end laptops. Fix the velocity heatmap colouring every path like the first. Name generated Java classes after their project instead of a default name. Cleanup rendering of long paths. Show .pp and .java files in the file manager. Fixed bug with speed spiking. Make rounded-md the standard. Added a lib/ui.ts to dramatically decrease css in-line duplication overhead. Fixed event marker box getting cut off. Improved contrast and accessibility.

## 2.4.0 (2026-10-02)

- New settings for motion profiling. "Stop to Turn" is now false by default. Accepts a Translational P for simulation. Users can use PP v3 or v2. Better explainations for updating motion settings. Allow users to setup complex braking rates. Added simulation for chained paths around corners. New warning type for sharp corners and high overshooting. Added new setting to optimizer to handle chained paths and overshoot calculations. Robot profiles carry more robot data. Forward and strafe velocity are labeled as such. Slow Down for Curves and Heading Response Time were removed because they changed the results very little. New interface setting to give everything square corners. Collision markers now line up with the robot's actual position. Angled robots are checked with the correct orientation, and thin obstacles crossing the robot are detected. Distance on curved paths is now measured along the curve instead of as straight segments. Large heading changes no longer rotate the long way around. Before its first path, the robot now faces the way that path starts. Transformed macros now move their heading targets with them. Facing-point and piecewise paths are tracked better in macros. Faster check against infinite macro recursion. "Save To" no longer marks the open project as saved. More stable project saving. Files opened through the system file picker are tracked correctly, including on Windows, where they could be written to the root of the drive. Renaming a file that is only selected no longer changes which project is open. The project-data preview in the export dialog shows exactly what saving will write, including unsaved changes. Updating a moved macro no longer rewrites other macro files with absolute paths. Robot profiles, plugin settings, and command palette history are kept between launches. Projects created by older versions no longer override the robot image you selected. Deleting control points in the waypoint table is more responsive. Shortcuts for reverse path, snap selection, and moving items up or down had stopped working. They work again. Adding a path, wait, or turn with the keyboard now matches the menu. The new item goes after your selection, and new paths start in a sensible position and direction. Clearing a start or end angle resets it to `0`, invalid values are no longer saved as `NaN`, and negative durations are rejected. Focusing a facing-point heading now moves straight to Target X. Dropping a marker onto an automatic turn on the timeline no longer deletes the turn. Pressing Escape in the playback time box now cancels your edit instead of committing it, and F2 "Rename" works on a path in the Paths tab. Java imports now read raw radians and common heading expressions such as `pose.getHeading()` and `turnTo(Math.toRadians(...))` correctly. SVG export includes the built-in robot when no robot image is set. GIF export no longer makes an extra PNG copy of every frame, so it does less work. Export tools load only when you use them, so the app loads about a quarter less script. The field panel no longer animates into place on startup, and the default field image is preloaded. Our desktop Lighthouse performance score went from about 78 to 96 in testing. Update information is fetched when you open Settings instead of on every launch, and timing is no longer recalculated several times for each edit. Plugin context-menu icons no longer break the field's right-click menu. For plugins, the `onSave` hook now runs for every save, however the user saves a project. It used to run only for saves from the file manager. Major code cleanup, increate in tests, and deduplication.

## 2.3.0 (2026-09-16)

- Fixed minor bug were text said "Found Issues" when only one issue was found. Updated field map and obstacles to BioBuzz. FIX: Optimization preview line should always update when calculating, not just on the first iteration. Change default safety margin to two inches from six inches. Code exporter now supports TurtleTracerLib Events since PedroPathing deprecated callbacks and updated code exporter for Pedro 3.0.0

## 2.2.1 (2026-07-24)

- Fix accessibility issues for icon-only buttons. More developer friendly. Use dynamic field dimensions instead of static variables. Added a setting. Fix control point deletion reactivity. Code cleanup.

## 2.2.0 (2026-05-24)

- Add live timeline hover scrubbing preview with Ghost Robot. Add Customizable Robot Features to robot image. Add Lock Field View shortcut. Shift+Drag Box Selection in FieldRenderer. Overhauled event marker logic for support on FTC SDK, SolversLib, and NextFTC (Runnable only). Users must update to newest TurtleTracerLib version for proper support. Added Velocity Tooltip setting (off by default) that shows Velocity, Time, and distance traveled at any point in a path. Improved Java code importer support for commands. Add select all keybinding. Add Toggle Field View Lock shortcut. New Toast when library updates are available. Improved MS update notification. Added new robot image option 🐢. Replace sidebar Github with Discord. Code cleanup.

## 2.1.2 (2026-04-17)

- Add piecewise heading & global chain heading! New keybinds for chains, piecewise, and Global Chain Heading. Add setting to lock field view zoom and drag. Improved accessibility. Fixed stale keyboard shortcuts. Add local coverage badge to README. Moved from Codacy to SonarQube cloud and tons of code cleanup. More Svelte 4 -> 5 migration.

## 2.1.1 (2026-04-08)

- Added chaining feature to create path chains! Corrected field image to match 141.5x141.5 real size. Included field walls in image to maintain 144x144 compatibility. Added new config settings to the advanced tab for users wanting to modify the draw tool. Moved onion skin to the interface section. Make rating dialog less intrusive (Sorry). Remove false event markers from basic Java exports. Fixed broken code exporting for certain features. Added Google Analytics for browser users. Major backend updates for Svelte 5. Fixed lag when opening dialogs on certain browsers. Added new developer tests. Bug fixes for several edge cases. Optimize path collision checking. Context Menus show keybinds. Several minor browser fixes. Several general bugfixes.

## 2.1.0 (2026-04-03)

- Added browser support! Force export animation regeneration on setting changes for onry users. Fix .pp and .turt icons for mac! Synchronize settings between Export Code Dialog and the Code Tab settings. Java autonomous importing!! Uses AST parsing for lots of support! Improve accessibility. Better simulation of reverse heading and scale motion profiles. Fixed facing point export for sequential commands. Heading simulation fix in some cases. Overhaul optimization dialog. File Manager improvements and UI cleanup. Minimized validate button to a smart navbar icon. Better edge case testing. URL protection against blind plugins. Tons of icon refactoring. Performance improvements. Lots of Macro Safety features, preventing recursive usage. Return "No valid path found" error immediately if optimizer can never succeed. Add small right-click context menu to timeline event markers. Added alignment and distribution context menu for multiple selected points. Scrollable icon menu picker for sidebar. Add keybind support to browser. Add 0.5" grid size, removed axis labels. Add browser support for file manager. Add ability to export robot profiles to JSON files. Major icon changes. Security improvements. Lots of small fixes/changes.

## 2.0.1 (2026-03-24)

- Prevent onboarding while setup dialog open. Adjust onboarding popover positions. Add ability to unlink macros. ARIA labeling to the left sidebar. Add preview support for Points, Turt, and future Custom formats. Support shift-click multi-select and batch actions. Easier deselect all points on empty field click. Remove former name for future releases. Lots of backend cleanup work. Snap to object for ruler. Added Draw Path function allowing users to draw a path with a pencil and automatically create a rough path. Changed keybinds to delete control point and added 'd' to toggle draw tool. Security updates.

## 2.0.0 (2026-03-17)

- Changed the name to Turtle Tracer to better distinguish this program as non-affiliated with the Pedro Pathing Developers. Updates will continue here! Be sure to update code to now use the new TurtleTracerLib instead of PedroPathingPlus. Added Left Sidebar which is scalable, and fully customizable. Minimized Navbar. Edits to save icon. Better scalability on smaller devices. Rating dialog will not open for at least five minutes after application starts. Removed built in docs in favor of web docs. Updated What's new menu. New Icons! Refresh setup dialog.

## 1.8.1 (2026-03-14)

- Preparing for name change to "Turtle Tracer". Officially added the Telemetry tab! Watch robot movements as they happen! See the PedroPathingPlus Documentation to implement correctly. Add contextual path segment statistics in WaypointTable. Security Updates. Fix Onion Skinning and Facing Point header not appearing. Add showRobotArrows setting separate from Holonomic/Swerve. Robots NavBar dropdown cycles between Robot+Arrows, Robot, Old Robot Image. Ratings waits 10 hours not 5. Add github helpful links to settings about section & Lonely Discord. Add individual reset buttons for settings. Optimize timeline lookup with binary search. Add drag and drop to file manager folders. Redo Custom Field Map Wizard to use bounding box for field calibration. Overhauled show Debug Sequence with logs. Remove extra 0° label from protractor SVG. Add Hide/Show visibility toggle for paths and sequence items. Added Experimental Metric support.

## 1.8.0 (2026-03-06)

- Add folder support to file manager. Enforce base directory constraint in file manager. Track and persist total usage time for ratings: fixes annoying requests. Add view options toggles for Robot, Onion Skin, and Velocity Heatmap in the NavBar. Add keybindings for small value modifications. Add facingPoint heading support and universal reverse flag! Add sectional timeline looping! Should restart playback on path change. Don't stop playback on UI interactions. Add digital strategy notes to strategy sheet. Field rendering optimizations for weaker OS's. Changed default robot image. Added heading arrow toggle. Added arrow for drivetrain showing wheel directions for holonomic and swerve drivetrains. Preserve endpoint headings on new path creation. Add git status updates during runtime.

## 1.7.5 (2026-02-28)

- Add toggleable coordinate system (Pedro/FTC). Allow deleting the last path segment to reveal empty state and empty state fixes. Major fixes for Sequential NextFTC code exporter. Optimize analyzePathSegment with adaptive sampling. Add visual heading indicator to angle inputs in paths tab. Add Delta X/Y and Angle to Ruler. Trigger code auto-export on more project changes. Add feedback and rating dialogs. Fix for Microsoft update deleting user settings.

## 1.7.4 (2026-02-20)

- New UI for the update prompt and add ms store support. Add manual update check. Add ability to optimize individual paths. Several critical fixes to code exporting. Add ability to import and export settings. Fix start position data being written incorrectly. Show actual .pp file content in Export dialog. Better playback controls. Add export image option. Fixed Plugins icon.

## 1.7.3 (2026-02-10)

- Add Sticky Notes plugin, disabled by default. Add Telemetry documentation page. Redesign Plugin Manager UI for better usability and descriptions. More keybinds and fixed conflicts. Users can drag Timeline Event Markers. Remove Discord for now. Add header info to saved .pp files. Prevent dragging on action names. Add heading normalization for Rotate and Path commands. Fix file renaming in FileManager. Fix correctly handling initial rotation in path time calculation. Update LICENSE and Privacy Policy. Add confirmation for obstacle deletion. Add Split Path keybind (K). Add MSIX windows 11 autopackager. Add Windows tile assets and generation tooling. FIX: Should add ".pp" in sequentially exported code. Remove settings from .pp file save. Added hard coded position toggle for sequential commands.

## 1.7.2 (2026-02-04)

- Quick Fix: Rename to turtle-tracer across project. Add live code preview tab when auto export is enabled (recommended). Changed default port from 34567 to 17218. Several critical security fixes. Added keybind hints. Add Follow Robot toggle to settings and field renderer. Configurable Telemetry Export within exported code. Telemetry support for Panels, Standard FTC, FtcDashboard + Standard, future support for PPP visualizer. Add keybindings for copying code/table and downloading java when in certain tabs. Add smart object snapping for field waypoints, can be disabled in settings interface.

## 1.7.1 (2026-01-29)

- Improve download count fetch robustness. Refactor action types to use a dynamic registry system for increased plugin support. Add Auto Export Code feature, disabled by default in settings. Implement History Panel and enhance undo/redo visibility. Preparation for stable release. Added Strategy Sheet export option. Rename to Turtle Tracer to better distinguish between the original program.

## 1.7.0 (2026-01-23)

- Added new Discord server link to Navbar! Join new and be one of the first members! Added Presentation Mode (Option/Alt + P). Added Plugin Manager. Add Git Status checker and diff view (Can be disabled in settings). Add Custom Field Map Import Wizard. Always more key binds, now supporting Copy, Cut, Paste. Add Keep-In Zones (opposite of Obstacles) and shape visibility controls. Add interactive onboarding tutorial to help new users. Command Palette now searches for paths, events, and waits in current file. Validation checks now works in ranges instead of points. Added continuous validation checker (disabled in settings by default). Add path analysis graphs to statistics dialog. Add Telemetry Data Import & Visualization (Will be expanded in future versions). Added file macros allowing users to pass auto sequences into other files (Drag and drop from file manager). Macros support path transformations and basic recursion. Added setting to change font size. Overhauled settings UI for cleaner interface.

## 1.6.2 (2026-01-15)

- Fixed faulty Linux support. Add setting to show onion skins only on current path. Add drag-and-drop support for .pp files. Fix linked points rotation logic. Implement initial directory setup dialog. Added Autosave functionality. Remove ghost path feature entirely; it will not be implemented in future versions. Disable Chromium keyboard shortcuts for a safer experience. Always more keybinds. Improve new project reset logic. Replace event text input with searchable dropdown. Added TurtleTracerLib documentation. Improve Robot Profile Manager UX. Angular Velocity settings correctly affect path time. Add Angular Acceleration setting and Deg/s unit toggle. Better Close/Save Checking and UI dialog.

## 1.6.1 (2026-01-13)

- Overhauled the paths tab to match other sections and be much cleaner and more intuitive. Better support on smaller screens. Improved command palette with file access and setting commands. More keybind shortcuts. Added Robot Profile Manager feature, allowing users to have multiple robots saved. Add confirm step to delete buttons. Add GitHub Actions release workflow for all platforms to try to fix broken Linux support.

## 1.6.0 (2026-01-12)

- Add Path Statistics dialog and integration. Add support for 'Rotate' sequence items that use PedroPathings turnto() method, including keybind, event marker, and sequential command support. Add Velocity Heatmap visualization in settings. Refactored event markers into global event markers for a better user experience and updated the obstacles UI to match, both are now in the control tab’s field tab. Reverse quality slider direction in ExportGifDialog. Add support for opening external links in default browser instead of Electron. Fix animation export cancellation support. Remove frame cap for GIF/APNG export and improve timing. Always new keybinds. Add "What's New" dialog for first launch and docs (Shift + N to open). Updated with support for TurtleTracerLib v1.0.6. Unify UI colors for event types: Path (Green), Wait (Amber), Rotate (Pink). Dramatically improve timeline visualizer with event markers, wait highlights, and rotate markers.

## 1.5.1 (2026-01-08)

- Fixed critical error on Windows systems. Added context to the waypoint menu.

## 1.5.0 (2026-01-07)

- Increase optimization mutation strength. Overhaul Navbar UI. Dramatically imporved backend testing. Optimized field rendering logic. Overhaul keybinds UI. Credits and Legal section added in settings. Add Animated PNG (APNG) export support. add duplicate keybind and functionality (shift+d). Add zoom controls, panning, and keyboard shortcuts to Field View. Improve export dialog. Resolve numerous TypeScript and Svelte check errors. Added context menu (right click dropdown) to waypoint table for added controls. Changed save icon. Unified wait and path UI to be the same. open file manager on save for untitled projects. add reverse path tool. add field boundary validation and drag restrictions, configurable in settings. Added sticky header to waypoint table. Add name-based linking for waypoints and wait events with java exporter support. Add safety validation for zero-length paths. Added lots of tooltips.

## 1.4.3 (2026-01-03)

- Fix critical error breaking several versions due to stale or undefined settings. implement realistic motion profiling for path segments and fix unexpected behavior. Better testing. Add path validation and collision visualization. reorder control points via drag-and-drop and buttons. Overhaul File Manager UI for better scalability and better user experience. Add credits section to settings dialog.

## 1.4.2 (2025-12-31)

- Fast Fix Settings not loading properly leading to critical application failures.

## 1.4.1 (2025-12-30)

- Optimized optimization and field logic that caused laggy behavior. allow opening multiple app windows easily. export .pp file. Decouple settings from project files. Better code testing. implement.pp file association.

## 1.3.5 (2025-12-30)

- Better new line/wait ordering. Lined up trash cans in table view. Added wait lock toggle in table. Added visual indication for selected path in field view. Add color picker to table. Initialize paths to empty name. Added drag and drop support to paths tab. Updated settings icon for light mode support. Fix for safety margin in optimization code. Standardize delete buttons to use trash can icon. improve path time calculation fixing angular momentum calculation. Better setting reset capabilities. Added App Loading Animation on boot. Added copy markdown table option to table view. Fix robot dimensions naming discrepancy. Preserve onion layer visibility on undo/redo. Fixed visualizer on heading changes. Update protractor icon from ↻ to ➜ for clarify. Prettied the json in the .pp files. Revamp GIF export with preview and quality settings. Fix for Issue 50: Add generated-code warning header. Security fixes. Added configurable Java package name. Double clicking resizer defaults to 50% scale. Code exporter dropdown auto closes.

## 1.3.4 (2025-12-28)

- Fixing intel mac support.

## 1.3.3 (2025-12-28)

- Sidebar toggle. Greatly enhanced keybind features. Playback speed controller. Major backend reformatting.

## 1.3.2 (2025-12-28)

- add ARIA labels. Add number of downloads. Fix mirror of tangential points. Add application help on mac's header. Add resize option for Control tag and many dynamic reformatting changes. Path Optimization avoids obstacles and various enhancements. Table includes delete option. Overhaul Export Dialog UI. Security enhancements.

## 1.3.1 (2025-12-26)

- Added field rotate feature. Add field cordinate mouse display. Add recent view in File manager. Added waypoint tab for a different path making experience. Added selected path for optimized keybind shortcuts. Collapse/expand all option.

## 1.3.0 (2025-12-26)

- Added keyboard shortcuts menu and updater. Added support for NextFTC (still being tested). Better layout of control tab. Uses TurtleTracerLib gradle library.

## 1.2.9 (2025-12-25)

- Add event markers for wait steps with SolversLib support.
- Added customizable Keyboard Shortcuts in the Settings menu.

## 1.2.8 (2025-12-23)

- Added timeline markers. Added path optimizer based on PathPlanner algorithm. Optimization settings exist in the settings section.

## 1.2.7 (2025-12-21)

- Skip version feature now works. Added ability to create paths after the starting point. Added sequence reordering. Double-click to create paths. Bug Fixes.

## 1.2.6 (2025-12-21)

- Fixed file importer and wait header.

## 1.2.5 (2025-12-21)

- Allows unlimited instances of the app to be running, add GIF exporting, testing x86_64 (amd64) support.

## 1.2.4 (2025-12-21)

- Added onion skinning and undo/redo

## 1.2.3 (2025-12-19)

- Added snap to grid feature, improved drag behavior, major backend refractoring for much better readability, Added wait commands and made the file manager more robust.

## 1.2.2 (2025-12-08)

- Moved theme selection to settings. Enhanced file manager fixing some users directories. Add file renaming support to FileManager. Quickfix: Improve heading initialization. Updated Icon.

## 1.2.1 (2025-12-06)

- Quick Fix: Hard Block all Image/Field Dragging for a better interface.

## 1.2.0 (2025-12-05)

- Added Events! (Experimental)

## 1.1.9 (2025-12-05)

- Rehauled the settings menu. Selectable field option. See app verison in settings. Better navbar protractor placement.

## 1.1.8 (2025-12-04)

- Added persistent settings memory. Backend cleanup. "FPA Settings" renamed to just "settings". Security improvements.

## 1.1.7 (2025-12-03)

- Added lock function to paths and start point. Improved header labels. Better FPA settings. Better time calculations and no header jumping during autos.

## 1.1.6 (2025-12-03)

- Attempting to add new executables

## 1.1.5 (2025-12-01)

- Added Icon and better install steps. Warning if attempting an unsafe manual install.

## 1.1.4 (2025-12-01)

- Fixed release logs

## 1.1.3 (2025-12-01)

- Minor Fixes

## 1.1.2 (2025-12-01)

- Tag testing

## 1.1.1 (2025-12-01)

- Added dmg and auto release system
