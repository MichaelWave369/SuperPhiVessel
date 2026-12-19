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
