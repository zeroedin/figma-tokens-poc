// CSS module scripts expose a constructable stylesheet.
declare module '*.css' {
  const sheet: CSSStyleSheet;
  export default sheet;
}
