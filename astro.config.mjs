import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import starlight from "@astrojs/starlight";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://disksteward.randomutils.top",
  output: "static",
  session: false,
  adapter: cloudflare({
    imageService: "compile",
    prerenderEnvironment: "node",
  }),
  integrations: [
    starlight({
      title: "DiskSteward",
      description:
        "Cold-data home NAS: attach a drive, index it, share it over SMB/NFS, run Compose apps, then unmount and shelve it.",
      favicon: "/favicon.svg",
      logo: {
        src: "./src/assets/logo.svg",
        replacesTitle: false,
      },
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/DiskSteward",
        },
      ],
      customCss: [
        "@fontsource-variable/inter",
        "@fontsource-variable/jetbrains-mono",
        "./src/styles/global.css",
      ],
      sidebar: [
        {
          label: "Start Here",
          items: [
            { label: "Overview & Philosophy", slug: "docs" },
            { label: "Quickstart", slug: "docs/quickstart" },
            { label: "App Store Directory ↗", link: "/apps/" },
          ],
        },
        {
          label: "Core Guides",
          items: [
            {
              label: "Drives, Index & Named Dirs",
              slug: "docs/guides/drives-and-named-dirs",
            },
            { label: "SMB & NFS Sharing", slug: "docs/guides/sharing" },
            {
              label: "Docker Compose & App Store",
              slug: "docs/guides/apps-and-docker",
            },
            { label: "Backups & Restore", slug: "docs/guides/backups" },
            {
              label: "Health, SMART & Alerts",
              slug: "docs/guides/health-and-alerts",
            },
          ],
        },
        {
          label: "Appliance & Networking",
          items: [
            {
              label: "Appliance & Media Images",
              slug: "docs/guides/appliance-and-media",
            },
            {
              label: "Proxy Bypass for Compose",
              slug: "docs/guides/proxy-bypass",
            },
          ],
        },
        {
          label: "Reference",
          items: [{ label: "FAQ & Upgrading", slug: "docs/reference/faq" }],
        },
      ],
    }),
    react(),
  ],
  vite: {
    plugins: [
      tailwindcss(),
      {
        name: "stub-satteri-wasm-for-worker",
        resolveId(id) {
          if (id === "@bruits/satteri-wasm32-wasi") {
            return "\0satteri-wasm-stub";
          }
        },
        load(id) {
          if (id === "\0satteri-wasm-stub") {
            return `
              const noop = () => { throw new Error("satteri wasm is build-time only"); };
              export const applyCommandsAndCompileHandle = noop;
              export const applyCommandsAndConvertToHastHandle = noop;
              export const applyCommandsAndRenderHandle = noop;
              export const applyCommandsToHandle = noop;
              export const applyCommandsToMdastHandle = noop;
              export const applyMdastCommandsAndConvertAndCompile = noop;
              export const applyMdastCommandsAndConvertAndRender = noop;
              export const compileHandle = noop;
              export const compileMdx = noop;
              export const convertMdastToHastHandle = noop;
              export const createHastHandle = noop;
              export const createHastHandleFromHtml = noop;
              export const createHastHandleWithFrontmatter = noop;
              export const createMdastHandle = noop;
              export const createMdxHastHandle = noop;
              export const createMdxHastHandleWithFrontmatter = noop;
              export const createMdxMdastHandle = noop;
              export const dropHandle = noop;
              export const getHandleSource = noop;
              export const getMdastFrontmatter = noop;
              export const getNodeData = noop;
              export const markdownToHtmlFast = noop;
              export const markdownToJsFast = noop;
              export const mdastTextContentHandle = noop;
              export const mdxToJsFast = noop;
              export const parseEsm = noop;
              export const parseExpression = noop;
              export const parseToHtml = noop;
              export const renderHandle = noop;
              export const serializeHandle = noop;
              export const setNodeData = noop;
              export const textContentHandle = noop;
              export const walkHandle = noop;
              export const walkMdastHandle = noop;
            `;
          }
        },
      },
    ],
  },
});
