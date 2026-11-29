# TU8000 system hooks: research, 2026-11-28

Target: UN65TU8000FXZA, reported firmware 2505, Tizen 5.5. No root, remote-routing, persistence or firmware changes were attempted during this research. No exact-model/2505 successful root report was found in the sources checked.

## Most relevant evidence

| Project/report | Hardware evidence | Relevance and limit |
| --- | --- | --- |
| [AeroTizen TU8000, `tu8000` branch](https://github.com/luizflb/AeroTizen-TU8000/tree/tu8000) | UN50TU8000GXZD, 2020, Tizen 5.5; reported app UI and automatic startup | Closest model-family UI port. Boot service reportedly required a Samsung-issued Partner distributor certificate; issuance is not guaranteed. The port disables the original visibility watchdog and leaves Samsung Home routing unchanged. This is not root or a double-Home solution. |
| [tiz0wn TU8079 report #5](https://github.com/sebastianspicker/tiz0wn/issues/5) | GU55TU8079UXZG, T-NKLDEUC-2743.0, NikeL/Tizen 5.5 | Owner reports Remote PC/CIFS root and persistence across reboot, with UEP enabled. A custom launcher starts on boot/resume; Home routing is unchanged. Live rollback and OTA behavior remain untested. |
| [tiz0wn coverage](https://github.com/sebastianspicker/tiz0wn#readme) | Includes TU8500 UA50TU8500SXNZ and TU7000/TU7020 builds on 2743.0 | Multiple 2020-family reports support investigating Remote PC/CIFS. These are individual build results, not a firmware range or stock installer support for our TV. |
| [tizenpwn](https://github.com/rackrot/tizenpwn) | UN65TU7000FXZA, T-KTSU2AKUC-2743.0 | US-region 65-inch 2020 comparison. Its tooling deliberately rejects other models/builds. Study the approach; do not override its target checks to run it here. |
| [Vetro TU7092 port PR #160](https://github.com/andrearicci93/vetro/pull/160) and [root report PR #49](https://github.com/chris-ritsen/samsung-tv-root/pull/49) | UE55TU7092UXXH, T-KTSU2DEUC-2743.0 | Downstream custom port reports physical Home opening Vetro and return after cold boot. PR #160 was open when checked; #49 was closed. Neither establishes stock Vetro compatibility for TU8000. |
| [Vetro double-Home PR #167](https://github.com/andrearicci93/vetro/pull/167) | Development targets a newer S95C; latest revision hardware acceptance pending | Draft overlay-mode implementation can choose a separate app for the second press. First press toggles Vetro overlay, rather than preserving untouched Samsung Home. Requires integration and hardware validation. |
| [USB root](https://github.com/Luminger/samsung-tv-usb-root) and [Q70T research](https://github.com/cfloinc/samsung-q70t-tizen-root) | Upstream USB hardware test is 2019 Muse.M Q70R; downstream Q70T has a separate port | Requires platform/kernel-specific adaptation. No ready TU8000/2505 payload was established. Lower-priority fallback. |

The [stock Vetro compatibility table](https://github.com/andrearicci93/vetro#compatibility) still lists Tizen 5.5 root features as unavailable. App-only service compatibility and a downstream working root port are different results.

## Recommended order

1. Preserve firmware 2505 during compatibility assessment. This is a temporary research recommendation, not evidence that 2505 is vulnerable or every newer release is patched. Reported 2743.0 successes on other regional builds are not a reason to update or cross-flash this TV.
2. Identify the full firmware family/build, platform, architecture, kernel, Remote PC components, available signed runtimes, and input stack. Start with ordinary device metadata and existing records. Developer Mode connectivity alone is not a shell or root.
3. Review the Remote PC/CIFS implementations against those exact artifacts. If compatible, validate temporary privilege before designing persistence. A Linux RDP/SMB lab and physical TV interaction may be needed.
4. Prove that a temporary Home hook can launch `WthrWindow.Weather`, close correctly, and preserve Settings, Back, streaming and standby behavior. Root identity alone does not establish permission to execute arbitrary native code: UEP and SMACK remain separate constraints.
5. Implement double-Home only after single-press routing works. The requested unchanged Samsung single-Home behavior needs its own design; PR #167 is a reference, not an exact behavior match.
6. Treat persistence as a separate implementation. Some reported 2020 methods modify raw system-partition blocks. That can cause an unbootable TV, and a partition backup alone does not provide recovery access. Prefer temporary validation and a demonstrated restore path before choosing any boot mechanism.

For UI changes without system hooks, evaluate the TU8000 AeroTizen port as a separate app or reuse its compatibility findings in Weather Window. A custom app can supply our own launcher/settings surfaces; replacement of Samsung's native menus is not established by these projects.
