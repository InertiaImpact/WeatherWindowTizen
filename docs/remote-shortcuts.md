# Remote shortcut request

Requested behavior: double-press the physical remote's Home button to open Weather Window from anywhere on the TV, preserving normal single-press Home behavior.

Research update (2026-11-28): related 2020 TU-series root and launcher ports, plus a draft double-Home implementation, are documented in [system-hooks-research.md](system-hooks-research.md). They make model-specific investigation worthwhile but do not establish compatibility with this TV's firmware 2505.

This is not implemented. Weather Window is an ordinary sideloaded Tizen web app. Its input handlers operate within the app; they do not provide a global listener while another app or Smart Hub is active. Samsung reserves platform navigation for system handling. An in-app double-key handler would not create the requested global shortcut.

Samshush implements a different, root-based single-press Home reassignment on its tested Frame Pro / Tizen 9 build. Its supplied profile is not validated for the TU8000's Tizen 5.5 / firmware 2505, and it is not evidence of a working double-press hook on this TV. No root or Home routing changes have been made.

The supported alternative is to add Weather Window to the Home row and move it to a convenient position. That provides a Home-then-OK shortcut, rather than a global double-Home gesture.

Sources:

- [Samsung remote-control input handling](https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html)
- [Samsung user-interaction FAQ](https://developer.samsung.com/smarttv/develop/faq/user-interaction.html)
- [Samshush Home routing and build-specific compatibility](https://github.com/elithrar/samshush/blob/main/AGENTS.md#home-routing)
