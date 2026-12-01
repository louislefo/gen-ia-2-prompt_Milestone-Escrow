declare module "solc" {
  interface SolcCompiler {
    compile(input: string): string;
  }
  const solc: SolcCompiler;
  export default solc;
}
