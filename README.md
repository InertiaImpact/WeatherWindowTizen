# Weather Window

A standalone weather display for a Samsung TU8000 running Tizen 5.5. It uses ordinary Developer Mode, without root access or firmware modifications.

## Controls

- **OK / Enter:** open settings.
- **Arrows:** move between settings controls; left/right on the main screen changes the landscape.
- **Back:** close settings, or exit the app from the main screen.
- **Location:** choose approximate IP-based location, or search for a city / ZIP code.

Fahrenheit and a 12-hour clock are the defaults. Units, clock format and location are saved on the TV. The clock uses the selected location's timezone. Weather updates every ten minutes. Previously fetched weather stays visible during connection problems, with a last-update label.

The twelve bundled landscape photographs are illustrative AI-generated artwork, rather than live camera views or pictures of the selected city. Two landscapes per weather category crossfade every 90 seconds, with a slow camera drift. Live Canvas overlays add falling rain, rain rings, drifting snow, moving clouds/mist and subtly twinkling stars. Rain/snow/storm scenes darken at night. Animation is capped at 24 frames per second on a 960 × 540 effects layer, scaled to the display. The Settings Motion toggle pauses animation; backgrounded apps stop drawing frames.

Version 1.1 calculates the Moon's illuminated fraction, phase, horizon visibility and bright-limb tilt locally using SunCalc 2.1.4. The phase indicator updates each minute and uses the selected location for orientation. A moon is drawn in the night sky only when it is above that location's horizon and weather is sufficiently clear. The scenery and the moon's placement in the fictional landscape are stylized; the stars are decorative, not a constellation map. The lunar surface is generated artwork, while its phase shading is calculated. Fixed full moons and their reflections were removed from the night artwork. No astronomy API key or additional account is needed.

## Visual refinements in 1.2

- Layered rain and snow vary in size, speed and opacity; mist layers drift independently.
- The Moon's unlit side blends into the background, with softened edges and a faint halo.
- Branding, the clock tagline and remote hints fade after 12 seconds of inactivity and return on input. Weather and time remain visible.
- Larger secondary text and localized shading improve readability across the room.
- Hourly condition icons and a subtle temperature trend accompany the five-hour forecast.
- Dawn and sunset tinting follows the calculated local solar elevation; night has a cooler tone. These treatments use the existing illustrative landscapes. Scene crossfades last eight seconds.

## Files

- `app/`: complete TV app source, icon and optimized landscape images.
- `dist/WeatherWindow.wgt`: signed installable package.
- `output/weather-preview.png`: 1920 × 1080 preview using test weather data.
- `.local/artwork/`: original generated PNGs, retained locally; optimized runtime artwork is checked in under `app/assets/`.
- `.local/signing/legacy/`: the private author certificate and password used by the successful legacy signing check; retain these for future app updates. Do not publish them.
- `docs/image-prompts.md`: background asset descriptions and generation provenance.

## Build and check

Run `npm ci`, then `npm run build`. The build expects the preserved `.local/signing/legacy/` profile and the official Tizen SDK certificate archive in `.local/downloads/certificates.zip`, downloaded from `https://download.tizen.org/sdk/tizenstudio/official/binary/certificate-generator_0.1.4_ubuntu-64.zip`. The legacy development author chain and older distributor chain match the approach used by TizenBrew's older-TV release. A 13,150-byte probe using this profile successfully installed on this exact TU8000 without a Samsung account. The TV's signature checks were not disabled or modified.

`npm run check` checks JavaScript syntax. `node tools/verify.cjs` runs headless browser checks for automatic/custom location, weather data, classification, clock/settings controls, Fahrenheit/Celsius, saved settings and cached/offline behavior. It also checks moving rain/snow/fog frames, the Motion toggle, and lunar calculations against the April 8, 2024 new moon, March 25, 2024 full moon and April 15, 2024 first quarter. It uses Playwright Chromium by default (`npx playwright install chromium`), or the browser executable specified by `WEATHER_BROWSER_PATH` / the ignored `.local/browser-path.txt`. Weather responses in those tests are fixtures, not real conditions. SunCalc's license is retained in `app/vendor/SUNCALC-LICENSE.txt`.

## Installation on the configured TV

**Installed release:** version **1.2.0**, including the visual refinements above, animated weather overlays and calculated Moon phases. The TV's native installer confirmed completion and the native launcher confirmed launch. No Samsung account was used.

**Signing compatibility:** the original package's newer SDK certificate chain was rejected (`118, -12`). A probe using the legacy SDK development signing profile successfully installed on this exact TV. Samsung account registration is not required for this tested legacy route. The complete app has been re-signed using that same profile. The TV reports model `UN65TU8000FXZA`, Tizen 5.5, Developer Mode enabled, and an authorized Developer Mode host. No firmware, root, or signature-policy changes were made. See `output/installation-status.json` for the latest installation/launch result.

Keep the TV on and enable Developer Mode with your computer's LAN address. The local deployment target is stored privately in `.local/device.json` and can be overridden with `WEATHER_TV_IP` or `-TvAddress`.

```powershell
npm run deploy
# Or specify a different TV:
pwsh -NoProfile -File tools/deploy.ps1 -TvAddress 192.0.2.10
```

Use Samsung's native SDB for deployment; the experimental JavaScript transport scripts are retained for diagnostics. Installation/launch success must be confirmed from device output. This workflow does not execute root commands. Native transfers were slow but completed successfully on this TV. The app-status HTTP endpoint reported `running: false` even when the owner confirmed that the previous release was running, so do not use that endpoint alone to infer app failure.

As an alternative, a Tizen app installer such as TizenBrew Installer or Apps2Samsung can import the local `dist/WeatherWindow.wgt` package. It may request Samsung account signing for the TV. Historical transport experiments are retained locally under `.local/diagnostics/tools/`; use `tools/deploy.ps1` for deployment.

## Network services

- Open-Meteo forecast and geocoding APIs provide current conditions, forecast data and location search.
- IPwho.is provides approximate location only when automatic location is used. Manual location search bypasses that lookup.
- Landscapes load locally, without image-provider requests.

This personal, noncommercial app uses Open-Meteo's public API. Weather data is model-derived and is not an emergency alert service.

## Local files and repository contents

The application, optimized artwork, astronomy bundle, source, tests and documentation are ready to track in Git. Private signing keys, passwords, TV/device records, downloaded SDK tools, original large artwork, diagnostic logs and installable build outputs are retained in ignored local directories. The original working directory was copied, not removed.

Use `npm run assets` to rebuild optimized artwork from `.local/artwork/` (or `WEATHER_ARTWORK_DIR`), then `npm run vendor` to refresh the browser astronomy bundle and embedded moon texture. These generated runtime files are already included, so ordinary builds do not require the original PNGs.

For a fresh checkout without your preserved local files, download the official SDK certificate archive linked above to `.local/downloads/certificates.zip`, run `node tools/legacy-signing-check.cjs` to create a new local development profile, then build. Keep the existing signing profile when updating an already installed copy.
