# Google Flow adapter

The adapter is intentionally isolated because Flow's UI is not a stable public automation API.

## Detection strategy

The adapter uses:

- visible text
- ARIA labels
- button/input roles
- common upload inputs
- download links
- media elements
- URL changes
- MutationObserver
- status text

It avoids hard-coded CSS class names where possible.

## Repair point

If Flow changes, edit:

`extension/src/flow-adapter.js`

The rest of the pipeline does not need to change.

## Diagnostics

Open the extension's Diagnostics tab while on Flow. It reports:

- current URL
- visible buttons
- file inputs
- media elements
- candidate Generate controls
- candidate model controls
- candidate download links

This makes Flow UI changes much easier to adapt.

## Safety

The adapter refuses to advance when it cannot positively identify a generation result. This is preferable to accidentally generating a clip with the wrong prompt/reference.
