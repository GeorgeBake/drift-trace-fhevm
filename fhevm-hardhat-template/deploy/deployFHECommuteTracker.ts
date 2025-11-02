import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedFHECommuteTracker = await deploy("FHECommuteTracker", {
    from: deployer,
    log: true,
  });

  console.log(`FHECommuteTracker contract: `, deployedFHECommuteTracker.address);
};
export default func;
func.id = "deploy_fheCommuteTracker"; // id required to prevent reexecution
func.tags = ["FHECommuteTracker"];




