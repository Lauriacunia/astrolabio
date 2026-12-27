/** Font files as bytes, in the specs: `with { loader: 'binary' }`. */
declare module '*.ttf' {
  const data: Uint8Array<ArrayBuffer>;
  export default data;
}
