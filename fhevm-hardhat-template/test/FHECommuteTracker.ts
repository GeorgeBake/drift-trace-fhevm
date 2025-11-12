import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { FHECommuteTracker, FHECommuteTracker__factory } from "../types";
import { expect } from "chai";
import { FhevmType } from "@fhevm/hardhat-plugin";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("FHECommuteTracker")) as FHECommuteTracker__factory;
  const contract = (await factory.deploy()) as FHECommuteTracker;
  const contractAddress = await contract.getAddress();

  return { contract, contractAddress };
}

describe("FHECommuteTracker", function () {
  let signers: Signers;
  let contract: FHECommuteTracker;
  let contractAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { deployer: ethSigners[0], alice: ethSigners[1], bob: ethSigners[2] };
  });

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }
    // Deploy fresh contract instance for each test
    ({ contract, contractAddress } = await deployFixture());
  });

  it("should have zero total commutes after deployment", async function () {
    const totalCommutes = await contract.getTotalCommutes();
    expect(totalCommutes).to.eq(0);
  });

  it("should submit a commute record", async function () {
    // Prepare commute data: Metro (0), 45 minutes, 8 AM (8), no delay (0)
    const mode = 0; // Metro
    const duration = 45; // minutes
    const timeSlot = 8; // 8 AM
    const delay = 0; // no delay

    // Encrypt all inputs
    const encryptedInput = await fhevm
      .createEncryptedInput(contractAddress, signers.alice.address)
      .add8(mode)
      .add16(duration)
      .add8(timeSlot)
      .add8(delay)
      .encrypt();

    // Submit commute
    const tx = await contract
      .connect(signers.alice)
      .submitCommute(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.handles[2],
        encryptedInput.handles[3],
        encryptedInput.inputProof
      );
    await tx.wait();

    // Check total commutes increased
    const totalCommutes = await contract.getTotalCommutes();
    expect(totalCommutes).to.eq(1);
  });

  it("should aggregate multiple commute records", async function () {
    // First commute: Metro (0), 45 minutes, 8 AM (8), no delay
    let encryptedInput = await fhevm
      .createEncryptedInput(contractAddress, signers.alice.address)
      .add8(0) // Metro
      .add16(45) // 45 minutes
      .add8(8) // 8 AM
      .add8(0) // no delay
      .encrypt();

    let tx = await contract
      .connect(signers.alice)
      .submitCommute(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.handles[2],
        encryptedInput.handles[3],
        encryptedInput.inputProof
      );
    await tx.wait();

    // Second commute: Bus (1), 30 minutes, 9 AM (9), no delay
    encryptedInput = await fhevm
      .createEncryptedInput(contractAddress, signers.bob.address)
      .add8(1) // Bus
      .add16(30) // 30 minutes
      .add8(9) // 9 AM
      .add8(0) // no delay
      .encrypt();

    tx = await contract
      .connect(signers.bob)
      .submitCommute(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.handles[2],
        encryptedInput.handles[3],
        encryptedInput.inputProof
      );
    await tx.wait();

    // Check total commutes
    const totalCommutes = await contract.getTotalCommutes();
    expect(totalCommutes).to.eq(2);

    // Decrypt average duration: (45 + 30) / 2 = 37.5
    const encryptedAvg = await contract.getAverageCommuteDuration();
    const clearAvg = await fhevm.userDecryptEuint(
      FhevmType.euint32,
      encryptedAvg,
      contractAddress,
      signers.alice,
    );
    expect(clearAvg).to.eq(37); // Integer division: 75 / 2 = 37
  });

  it("should track mode distribution", async function () {
    // Submit Metro commute
    let encryptedInput = await fhevm
      .createEncryptedInput(contractAddress, signers.alice.address)
      .add8(0) // Metro
      .add16(45)
      .add8(8)
      .add8(0)
      .encrypt();

    await (await contract
      .connect(signers.alice)
      .submitCommute(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.handles[2],
        encryptedInput.handles[3],
        encryptedInput.inputProof
      )).wait();

    // Submit Bus commute
    encryptedInput = await fhevm
      .createEncryptedInput(contractAddress, signers.bob.address)
      .add8(1) // Bus
      .add16(30)
      .add8(9)
      .add8(0)
      .encrypt();

    await (await contract
      .connect(signers.bob)
      .submitCommute(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.handles[2],
        encryptedInput.handles[3],
        encryptedInput.inputProof
      )).wait();

    // Get mode distribution
    const modeDist = await contract.getModeDistribution();
    
    // Decrypt Metro count (index 0)
    const metroCount = await fhevm.userDecryptEuint(
      FhevmType.euint32,
      modeDist[0],
      contractAddress,
      signers.alice,
    );
    expect(metroCount).to.eq(1);

    // Decrypt Bus count (index 1)
    const busCount = await fhevm.userDecryptEuint(
      FhevmType.euint32,
      modeDist[1],
      contractAddress,
      signers.alice,
    );
    expect(busCount).to.eq(1);
  });

  it("should track peak hours distribution", async function () {
    // Submit commute at 8 AM
    let encryptedInput = await fhevm
      .createEncryptedInput(contractAddress, signers.alice.address)
      .add8(0)
      .add16(45)
      .add8(8) // 8 AM
      .add8(0)
      .encrypt();

    await (await contract
      .connect(signers.alice)
      .submitCommute(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.handles[2],
        encryptedInput.handles[3],
        encryptedInput.inputProof
      )).wait();

    // Get peak hours distribution
    const hourDist = await contract.getPeakHoursDistribution();
    
    // Decrypt hour 8 count
    const hour8Count = await fhevm.userDecryptEuint(
      FhevmType.euint32,
      hourDist[8],
      contractAddress,
      signers.alice,
    );
    expect(hour8Count).to.eq(1);
  });

  it("should track delayed commutes", async function () {
    // Submit commute with delay
    const encryptedInput = await fhevm
      .createEncryptedInput(contractAddress, signers.alice.address)
      .add8(0)
      .add16(45)
      .add8(8)
      .add8(10) // 10 minutes delay
      .encrypt();

    await (await contract
      .connect(signers.alice)
      .submitCommute(
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.handles[2],
        encryptedInput.handles[3],
        encryptedInput.inputProof
      )).wait();

    // Get delay statistics
    const delayedCount = await contract.getDelayStatistics();
    const clearDelayedCount = await fhevm.userDecryptEuint(
      FhevmType.euint32,
      delayedCount,
      contractAddress,
      signers.alice,
    );
    expect(clearDelayedCount).to.eq(1);
  });
});




