declare module "*.wasm" {
  const mod: WebAssembly.Module;
  export default mod;
}

declare module "unkernel/unkernel.wasm" {
  const mod: WebAssembly.Module;
  export default mod;
}
