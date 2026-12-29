# IDE

A web IDE designed to render and browse github repository code directly in your browser.

![Screenshot](public/screenshot.png)

## What it does not do

- Search inside files (`⌘P` finds a file by its name)
- Edit files
- Save files
- Type-check code: files are only highlighted

## GitHub Authentication

Work out of the box with public repositories.

To access private repositories, the IDE requires a GitHub Personal Access Token (PAT).

### How to provide the token

- **Automatic Prompt**: If you attempt to access a private repository without a token, the IDE will prompt you to enter one.
- **Persistence**: Once entered, the token is securely stored in your browser's `localStorage` for future sessions.
- **Manual Setting**: You can programmatically set the token by sending a `postMessage` to the IDE iframe:
  ```javascript
  window.postMessage(
    { type: "INTLAYER_SET_TOKEN", token: "your_github_token" },
    "*"
  );
  ```

The token handling logic is implemented in `src/repo-api.ts`.

## Embedding

Frame `https://ide.intlayer.org/<owner>/<repo>` with these optional parameters:

- `file`: path of the file to open. Repeat it, or separate paths with commas, to open several.
- `theme`: `light` or `dark`. The theme switch is then hidden, as the host page has its own.

## Design

The IDE follows `@intlayer/design-system`: same color tokens (`src/main.css`), same code themes (`src/components/ide/editor/monaco.ts`), and ports of its `ScrollFade` (`src/components/scroll-fade.tsx`) and of its icons (`src/components/icons`).

Icons come from the free set of [Hugeicons](https://hugeicons.com), under the MIT license (`LICENSE-hugeicons.md`).

Menus, dialogs, toasts and class names are in-house, on top of the native `<dialog>` and Popover APIs: check `src/components` before adding a UI library.

## Origin

This project is a fork of [1qh/idecn](https://github.com/1qh/idecn).
