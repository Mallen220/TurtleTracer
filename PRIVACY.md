# Privacy Policy for Turtle Tracer

_Last Updated: 2026-12-20_

## Introduction

Turtle Tracer ("the Application") is an open-source application available as both a desktop version and a web-based browser version. It is designed to visualize and plan autonomous routines for FIRST Tech Challenge. We respect your privacy and are committed to protecting it.

This Privacy Policy explains what information the Application collects, how it is used, and your rights regarding your data. By using Turtle Tracer, you agree to the collection and use of information in accordance with this policy.

## Data Collection and Usage

While Turtle Tracer is designed to process your project data locally, we use third-party services to help us improve the application and provide a better user experience.

### Local Project Data

Any data you create, import, or save within the Application (such as path files, robot configurations, or telemetry logs) remains on your local machine or within your browser's local storage. We do not have access to your private project files.

### Google Analytics

We use Google Analytics to collect information about how users interact with the Application. This helps us understand usage patterns, identify bugs, and improve performance.

- **Data Collected:** This may include anonymized usage data such as page views, button clicks, features used, session duration, and general technical information (e.g., browser type, operating system, and approximate geographic location derived from IP address).
- **Anonymization:** We have configured Google Analytics to ensure that your data is anonymized. We do not collect personally identifiable information (PII) such as names, email addresses, or specific street addresses through Google Analytics.
- **Cookies & Local Storage:** Google Analytics may use cookies or browser local storage to track user interactions. You can manage or disable these through your browser settings.
- **Privacy Policy:** For more information on how Google handles your data, please visit the [Google Privacy & Terms page](https://policies.google.com/privacy).

## Third-Party Services

### GitHub Releases (Updates)

The desktop version of the Application uses GitHub Releases to check for and download software updates. When the Application checks for an update, it makes a standard web request to GitHub's servers. The Application also contacts GitHub automatically to look for new versions of itself at startup, to look for new versions of TurtleTracerLib when a project opens, and to read the public download count shown in Settings. You can turn all of these off under Settings → General → "Check for updates automatically", after which the Application only checks when you click "Check for Updates".

The Microsoft Store version also downloads a small file from a GitHub release once, the first time it runs. GitHub's download count for that file is how we count Store installs. The file contains nothing about you, and this request is not affected by the setting above.

- **Data Involved:** GitHub may receive your IP address and other standard request headers as part of this process.
- **Purpose:** To provide you with the latest version of the software.
- **Privacy Policy:** Please refer to the [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement).

### GitHub Repositories (Optional)

If you choose to open a GitHub repository in the Application, the Application talks to GitHub directly from your device. Nothing passes through a Turtle Tracer server, and we never see your repositories, files or token.

- **Data Involved:** The Application asks GitHub for the repository you name, its branches, its file list and the files you open. When you commit, it sends GitHub the files you edited and your commit message. GitHub receives your IP address and standard request headers with each request.
- **Your Token:** Committing needs a personal access token that you create on GitHub. In the browser version it is kept in your browser's storage for the current session, or for up to 30 days if you choose to remember it. In the desktop version it is held by the Application's main process, never by the page, and a remembered token is encrypted with your system's keychain. The token is only ever sent to GitHub, and commits are made under your GitHub account. You can remove it at any time with "Forget GitHub token".
- **Edits Not Yet Committed:** These stay on your device, in the Application's local storage, until you commit them or close the repository.
- **Analytics:** We don't record which repositories you open or what you commit. Google Analytics, described above, runs on the browser version's pages; as with any script on a page, the browser would let it read what that page stores, which is one reason we recommend tokens that can only reach one repository.
- **Privacy Policy:** Please refer to the [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement).

## General Disclaimer & Catch-all

We strive to implement all reasonable measures to protect your privacy. However, please be aware that no method of transmission over the Internet or method of electronic storage is 100% secure.

This Privacy Policy applies to all current and future versions of Turtle Tracer. We reserve the right to collect additional non-personal technical data as necessary for the operation, security, and maintenance of the Application. If any part of this policy is found to be unenforceable, the remainder of the policy shall remain in full force and effect.

## Changes to This Privacy Policy

We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last Updated" date. You are advised to review this Privacy Policy periodically for any changes.

## Contact Us

If you have any questions about this Privacy Policy, please contact us:

- **Name:** Matthew Allen
- **Email:** <FTCTurtleTracer@gmail.com>
