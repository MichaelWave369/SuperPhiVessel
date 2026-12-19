# Classic offline workstation

From the repository root with Python 3.10+ run `python tools/classic/build.py`. Open **dist/classic/Vessie.html** in a browser. The build uses only local files and the Python standard library. Keep the generated file separate from the canonical HTML and hosted releases.

The builder verifies the runtime against the manifest and embeds the pinned React and ReactDOM 18.2.0 production UMD files from [cdnjs](https://github.com/cdnjs/cdnjs/tree/master/ajax/libs/react/18.2.0/umd) and [ReactDOM on cdnjs](https://github.com/cdnjs/cdnjs/tree/master/ajax/libs/react-dom/18.2.0/umd). See vendor/LICENSE. Offline text uses fallback fonts. A local file has separate browser storage from Netlify. Back up sessions before moving files. This enables offline startup only. Providers, bridges and research still require their own services and permissions.

## Regression check

Prepare Playwright and Chromium once in a test environment.

```sh
python -m pip install playwright
python -m playwright install chromium
python tools/classic/check.py
```

Set CHROMIUM to use an existing Chromium executable. The check builds a fresh file, loads it in an offline browser profile, checks three visible workstation labels, rejects HTTP requests and page errors, runs the diagnostics and compares the full System Map with systems.json. These are declared capabilities. No worker or device is enrolled. Use `python tools/classic/check.py --refresh` only to review intentional catalog updates with git diff.

## Φ Aura · Phase 2

Open the generated file and select **Φ Aura** at the lower left. Close or press Escape to return. Each ring represents one Classic family. Each point selects a system. The selector offers the same navigation by keyboard. Catalog status is a declaration. Refresh takes a new local System Map snapshot. The center pulses for Classic events while open unless reduced motion is preferred. Only a count is used.

- Garden groups seven existing instruments for inspection. No pipeline is executed.
- Workforce lists the twelve mission roles from PhiMadaPrime. Shift grouping is for display. No staffing or worker availability is inferred.
- PhiStream reads one selected hardware V1 JSON file locally. It shows historical available memory percentages and capture time. Switching tabs or closing discards the display. The reader is adapted from PhiMadaPrime src/phistream.mjs and the role names come from src/mission.mjs at c1fac41bdc6a3813e4da1bd86f7a0b3b1b92aef8.
- XI Office is a proposed directory. It has no endpoints, credentials, enrollment or dispatch. The secondary PC entry is intentionally generic.

The panel belongs to the generated offline file only. The canonical HTML, external services and hosted interfaces remain separate. Run the regression check above to exercise all five tabs, a synthetic event, snapshot rejection, mobile width and dismissal.
