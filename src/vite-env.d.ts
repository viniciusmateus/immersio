/// <reference types="vite/client" />

declare module 'virtual:image-versions' {
  /** Concept id -> short hash of its picture in public/img/it/ (vite.config.ts). */
  const versions: Record<string, string>;
  export default versions;
}
