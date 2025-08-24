import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const BingoGameModule = buildModule("BingoGameModule", (m) => {
  const bingoGame = m.contract("BingoGameDemocratic");

  return { bingoGame };
});

export default BingoGameModule;