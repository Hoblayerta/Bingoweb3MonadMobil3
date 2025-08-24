const { ethers, run } = require("hardhat");

async function main() {
  console.log("🎯 Deploying BingoGameDemocratic to Monad Testnet...");
  console.log("🏛️  Democratic Features: Anyone can create games, sponsors can add prizes!");

  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);
  console.log("💰 Account balance:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "MON");

  // Deploy BingoGameDemocratic contract
  const BingoGameDemocratic = await ethers.getContractFactory("BingoGameDemocratic");
  const bingoGame = await BingoGameDemocratic.deploy();
  
  await bingoGame.waitForDeployment();
  const contractAddress = await bingoGame.getAddress();

  console.log("✅ BingoGameDemocratic deployed to:", contractAddress);
  console.log("🔗 View on Monad Explorer:", `https://testnet.monadexplorer.com/address/${contractAddress}`);
  console.log("");
  console.log("🎮 Game Features Available:");
  console.log("   • Anyone can create games with custom titles");
  console.log("   • Free games (0 MON entry) or paid games");
  console.log("   • Sponsors can add prizes to any active game");
  console.log("   • Supports both MON and ERC20 tokens");
  console.log("   • Up to 50 players per session");
  console.log("   • Democratic: creators control their own games");
  console.log("");
  
  // Save deployment info
  const deploymentInfo = {
    network: "monadTestnet",
    contractName: "BingoGameDemocratic",
    contractAddress: contractAddress,
    deployedAt: new Date().toISOString(),
    deployer: deployer.address,
    txHash: bingoGame.deploymentTransaction()?.hash,
    features: {
      democraticGameCreation: true,
      sponsorSupport: true,
      freeGames: true,
      maxPlayers: 50,
      supportedTokens: ["MON native", "ERC20"]
    }
  };

  console.log("📋 Deployment Info:", JSON.stringify(deploymentInfo, null, 2));

  // Wait for verification delay
  console.log("⏳ Waiting 30 seconds before verification...");
  await new Promise(resolve => setTimeout(resolve, 30000));

  // Attempt contract verification
  try {
    console.log("🔍 Verifying contract...");
    await run("verify:verify", {
      address: contractAddress,
      constructorArguments: [],
    });
    console.log("✅ Contract verified successfully!");
  } catch (error) {
    console.log("❌ Verification failed:", error.message);
    console.log("💡 You can manually verify later with:");
    console.log(`npx hardhat verify --network monadTestnet ${contractAddress}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });