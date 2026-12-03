declare module "*.sql?raw" {
  const content: string;
  export default content;
}

declare module "*.ts?raw" {
  const content: string;
  export default content;
}

interface ImportMeta {
  glob: (
    pattern: string,
    options?: { query?: string; import?: string; eager?: boolean }
  ) => Record<string, unknown>;
}
