import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import solc from "solc";
import type { Abi, Hex } from "viem";

export interface CompiledEscrow {
  abi: Abi;
  bytecode: Hex;
}

export function compileMilestoneEscrow(): CompiledEscrow {
  const contractPath = resolve(process.cwd(), "contracts", "MilestoneEscrow.sol");
  const source = readFileSync(contractPath, "utf8");

  const input = {
    language: "Solidity",
    sources: {
      "MilestoneEscrow.sol": { content: source },
    },
    settings: {
      outputSelection: {
        "*": {
          "*": ["abi", "evm.bytecode.object"],
        },
      },
    },
  };

  const output = JSON.parse(solc.compile(JSON.stringify(input)));

  if (output.errors) {
    const fatalErrors = output.errors.filter(
      (err: { severity: string }) => err.severity === "error"
    );
    if (fatalErrors.length > 0) {
      const messages = fatalErrors
        .map((err: { formattedMessage: string }) => err.formattedMessage)
        .join("\n");
      throw new Error(`Solidity compilation failed:\n${messages}`);
    }
  }

  const compiled = output.contracts["MilestoneEscrow.sol"].MilestoneEscrow;
  const bytecodeObject: string = compiled.evm.bytecode.object;

  if (!bytecodeObject || bytecodeObject.length === 0) {
    throw new Error("Compiled bytecode is empty");
  }

  return {
    abi: compiled.abi as Abi,
    bytecode: `0x${bytecodeObject}` as Hex,
  };
}
