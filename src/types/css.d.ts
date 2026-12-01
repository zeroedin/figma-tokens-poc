// CSS is imported as text. The build turns each file into a module that
// exports its contents; the browser resolves the bare specifier through the
// page import map.
declare module '*.css' {
  const css: string;
  export default css;
}

declare module '@felt/styles/*' {
  const css: string;
  export default css;
}
