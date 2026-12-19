# Mockups

Reference pages for components that are still being built. Open one in a browser to see the look
and behavior that the decisions in `DECISIONS.md` describe.

- [`data-table.html`](data-table.html): DataTable, wide and phone layouts (D-218 to D-263).

A mockup is a reference only:

- It isn't built, shipped, deployed or tested. The package ships only `dist/`, and Storybook doesn't
  read this folder.
- Its code isn't copied. Components are built with tideline's own components, tokens and tests, and
  improve on the mockup where it falls short (D-082).
- The font and icon links it loads are for the page only. They aren't tideline dependencies.
- The formatter skips this folder, so each mockup stays as it was given (D-256).
