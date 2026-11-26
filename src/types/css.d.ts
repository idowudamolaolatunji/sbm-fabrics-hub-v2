// Lets TypeScript accept CSS imports (global stylesheets, @fontsource fonts and CSS modules).
declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module "*.css";
