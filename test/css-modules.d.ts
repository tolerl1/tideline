// Lets tests import CSS files for their side effects (Vite injects them in browser mode).
declare module "*.css";

// Vite asset URLs, used by browser tests to load files such as theme-boot.js.
declare module "*?url" {
  const url: string;
  export default url;
}
