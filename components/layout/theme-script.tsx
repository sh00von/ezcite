/**
 * Applies the saved theme class before hydration to prevent a flash of the
 * wrong theme. Server component: it carries the per-request CSP nonce so it can
 * run under the nonce-based Content-Security-Policy set in proxy.ts.
 */
const ANTI_FLASH_SCRIPT = `
(function () {
  try {
    var saved = localStorage.getItem("theme");
    var theme = saved || "light"; // light-first: dark only when chosen
    if (theme === "dark") document.documentElement.classList.add("dark");
  } catch (e) {}
})();
`;

export function ThemeScript({ nonce }: { nonce?: string }) {
  return (
    <script
      nonce={nonce}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: static, nonce-protected script
      dangerouslySetInnerHTML={{ __html: ANTI_FLASH_SCRIPT }}
    />
  );
}
