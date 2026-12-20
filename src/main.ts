/**
 * Entry point. Loads the styles, applies the theme and mounts the app into <main>.
 * Everything runs in the browser: there is no server and no network request.
 */

import "./styles/main.css";
import { mountApp } from "./ui/app";
import { initTheme } from "./ui/theme";

initTheme(document.querySelector<HTMLButtonElement>("#theme-toggle"));

const main = document.querySelector<HTMLElement>("#main");
if (main) mountApp(main);
