### What's New in 2.7.2!

This release removes plugins, adds four built-in themes, and makes dragging along the field edges more reliable. It also reorganizes Settings, lets you turn off automatic update checks, and restores ratings and feedback.

## Plugins removed

Plugins, the Plugin Manager and Sticky Notes are gone. After a lot of back-and-forth this seemed the right call for where Turtle Tracer is headed.

- Plugin files you added stay in the app's data folder but are no longer loaded.
- If your theme came from a plugin other than Pink, the app goes back to **Auto**.
- Notes saved in a project by Sticky Notes are kept in the file. They just aren't shown.

## Themes and shortcuts

- The themes the plugins offered are now built in: Solarized Light, Solarized Dark, Light Pink and Dark Pink. Pick them from the **Theme** menu in **Settings → Interface**. They recolour the whole app, including buttons, highlights and borders.
- If you were using the Pink plugin theme, you're moved to Dark Pink automatically.
- Theme shortcuts now cycle through the new themes and respect light and dark mode. Your own key choices are kept.

## Editing

- **Restrict Dragging** now works on rotations too, and it no longer lets a robot end up partly outside the field. It uses the robot's real footprint at its heading, so a rotated robot stops at the wall instead of going through it. Thanks gearsincorg for opening the GitHub issue.
- Added a setting for how far a start position sits from the wall.
- Paths, waits and rotates that share a name share their details. Path names now work the way event marker names do: the name field suggests names other items already use, and a badge shows which items are linked.
- Fixed reverse **Linear** paths turning the wrong way on 180° heading changes.

## Settings

- Settings pages are rearranged to be clearer. There is a new **Field** tab, a robot code card, and a reorganized export and robot section.
- Settings can be searched, and hovering over one shows more detail about it.
- Pedro tuning guidance is expanded.
- **Check for updates automatically** can now be turned off. Manual checks still work.
- The update dialog is cleaner.

## Code export

- Exported OpModes now wrap `telemetry` for Panels and Dashboard, so your telemetry shows up in both.
- Java exports keep FTC headings as they were.

## Feedback

- Ratings and feedback work again.

## Security and updates

- File access is limited to supported file types. Files you pick in a save dialog are still allowed, and deleting a folder only works inside your paths folder.
- Updated Electron.

## **Bug Fixes:**

- FTC obstacle vertices now display, edit and bound correctly on the field axes.
- Live robot telemetry uses your project's robot dimensions.
- The stats in the navbar are responsive again.
- Path tweaks, code fixes and cleanup, including removal of dead code and unused APIs.
