// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint16, euint32, externalEuint8, externalEuint16} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title FHECommuteTracker - Privacy-Preserving Commute Analytics
/// @author DriftTrace
/// @notice A contract for tracking encrypted commute data and computing aggregate statistics
/// @dev Uses FHEVM for fully homomorphic encryption operations
contract FHECommuteTracker is ZamaEthereumConfig {
    // Enum for transportation modes (0-7)
    enum TransportationMode {
        Metro,      // 0
        Bus,        // 1
        Bicycle,    // 2
        Walking,    // 3
        Driving,    // 4
        Carpool,    // 5
        Motorcycle, // 6
        Other       // 7
    }

    struct CommuteRecord {
        euint8 mode;         // Transportation mode (0-7)
        euint16 duration;    // Duration in minutes (1-300)
        euint8 timeSlot;     // Departure hour (0-23)
        euint8 delay;        // Delay in minutes (0-120, 0 if no delay)
    }

    // Public counter for total commutes (not encrypted)
    uint256 public totalCommutes;

    // Encrypted aggregations
    euint32 private _totalDurationSum;    // Sum of all durations
    euint32[8] private _modeCounts;       // Count per mode
    euint32[24] private _hourCounts;      // Count per hour (0-23)
    euint32[8] private _modeDurationSums; // Sum of durations per mode
    euint32 private _delayedCount;        // Count of delayed commutes

    // Events
    event CommuteSubmitted(address indexed user, uint256 indexed recordId);

    /// @notice Submit encrypted commute data
    /// @param encryptedMode Transportation mode (euint8, 0-7)
    /// @param encryptedDuration Duration in minutes (euint16, 1-300)
    /// @param encryptedTimeSlot Departure hour (euint8, 0-23)
    /// @param encryptedDelay Delay in minutes (euint8, 0-120, 0 if no delay)
    /// @param inputProof Input proof for all encrypted inputs
    function submitCommute(
        externalEuint8 encryptedMode,
        externalEuint16 encryptedDuration,
        externalEuint8 encryptedTimeSlot,
        externalEuint8 encryptedDelay,
        bytes calldata inputProof
    ) external {
        // Convert external inputs to internal euint types
        euint8 mode = FHE.fromExternal(encryptedMode, inputProof);
        euint16 duration = FHE.fromExternal(encryptedDuration, inputProof);
        euint8 timeSlot = FHE.fromExternal(encryptedTimeSlot, inputProof);
        euint8 delay = FHE.fromExternal(encryptedDelay, inputProof);

        // Increment total commutes counter
        totalCommutes++;

        // Add to total duration sum (cast euint16 to euint32)
        _totalDurationSum = FHE.add(_totalDurationSum, FHE.asEuint32(duration));

        // Update mode counts using encrypted branching
        for (uint8 i = 0; i < 8; i++) {
            ebool isMatch = FHE.eq(mode, FHE.asEuint8(i));
            euint32 increment = FHE.select(isMatch, FHE.asEuint32(1), FHE.asEuint32(0));
            _modeCounts[i] = FHE.add(_modeCounts[i], increment);
            
            // Also update mode duration sums
            euint32 durationToAdd = FHE.select(
                isMatch,
                FHE.asEuint32(duration),
                FHE.asEuint32(0)
            );
            _modeDurationSums[i] = FHE.add(_modeDurationSums[i], durationToAdd);
        }

        // Update hour counts (0-23)
        for (uint8 i = 0; i < 24; i++) {
            ebool isMatch = FHE.eq(timeSlot, FHE.asEuint8(i));
            euint32 increment = FHE.select(isMatch, FHE.asEuint32(1), FHE.asEuint32(0));
            _hourCounts[i] = FHE.add(_hourCounts[i], increment);
        }

        // Update delayed count (delay > 0)
        ebool hasDelay = FHE.gt(FHE.asEuint32(delay), FHE.asEuint32(0));
        euint32 delayedIncrement = FHE.select(hasDelay, FHE.asEuint32(1), FHE.asEuint32(0));
        _delayedCount = FHE.add(_delayedCount, delayedIncrement);

        // Allow decryption permissions
        FHE.allowThis(_totalDurationSum);
        FHE.allow(_totalDurationSum, msg.sender);
        
        for (uint8 i = 0; i < 8; i++) {
            FHE.allowThis(_modeCounts[i]);
            FHE.allow(_modeCounts[i], msg.sender);
            FHE.allowThis(_modeDurationSums[i]);
            FHE.allow(_modeDurationSums[i], msg.sender);
        }
        
        for (uint8 i = 0; i < 24; i++) {
            FHE.allowThis(_hourCounts[i]);
            FHE.allow(_hourCounts[i], msg.sender);
        }
        
        FHE.allowThis(_delayedCount);
        FHE.allow(_delayedCount, msg.sender);

        emit CommuteSubmitted(msg.sender, totalCommutes);
    }

    /// @notice Get total number of commutes (public, not encrypted)
    function getTotalCommutes() external view returns (uint256) {
        return totalCommutes;
    }

    /// @notice Get average commute duration (encrypted, requires decryption)
    /// @return Average duration as euint32
    function getAverageCommuteDuration() external returns (euint32) {
        if (totalCommutes == 0) {
            euint32 zero = FHE.asEuint32(0);
            FHE.allowThis(zero);
            FHE.allow(zero, msg.sender);
            return zero;
        }
        // Division by plaintext is supported
        // FHE.div creates a new ciphertext, so we need to authorize it
        euint32 result = FHE.div(_totalDurationSum, uint32(totalCommutes));
        FHE.allowThis(result);
        FHE.allow(result, msg.sender);
        return result;
    }

    /// @notice Get mode distribution (array of counts per mode)
    /// @return Array of 8 euint32 counts
    function getModeDistribution() external returns (euint32[8] memory) {
        // Ensure each element is authorized for the caller
        for (uint8 i = 0; i < 8; i++) {
            FHE.allowThis(_modeCounts[i]);
            FHE.allow(_modeCounts[i], msg.sender);
        }
        return _modeCounts;
    }

    /// @notice Get peak hours distribution (array of counts per hour)
    /// @return Array of 24 euint32 counts
    function getPeakHoursDistribution() external returns (euint32[24] memory) {
        // Ensure each element is authorized for the caller
        for (uint8 i = 0; i < 24; i++) {
            FHE.allowThis(_hourCounts[i]);
            FHE.allow(_hourCounts[i], msg.sender);
        }
        return _hourCounts;
    }

    /// @notice Get average duration by mode
    /// @return Array of 8 euint32 averages
    function getAverageDurationByMode() external returns (euint32[8] memory) {
        euint32[8] memory averages;
        for (uint8 i = 0; i < 8; i++) {
            if (totalCommutes == 0) {
                averages[i] = FHE.asEuint32(0);
                FHE.allowThis(averages[i]);
                FHE.allow(averages[i], msg.sender);
            } else {
                // Note: This is an approximation since we can't divide encrypted by encrypted
                // We return the sum instead, frontend can divide after decryption
                averages[i] = _modeDurationSums[i];
                // Ensure the value is authorized for the caller
                FHE.allowThis(averages[i]);
                FHE.allow(averages[i], msg.sender);
            }
        }
        return averages;
    }

    /// @notice Get delay statistics (count of delayed commutes)
    /// @return Count of delayed commutes as euint32
    function getDelayStatistics() external returns (euint32) {
        // Ensure the value is authorized for the caller
        FHE.allowThis(_delayedCount);
        FHE.allow(_delayedCount, msg.sender);
        return _delayedCount;
    }

    /// @notice Get total carbon saved (encrypted calculation)
    /// Carbon coefficients per mode (in g CO2/km, approximate):
    /// Metro: 40, Bus: 80, Bicycle: 0, Walking: 0, Driving: 200, Carpool: 100, Motorcycle: 150, Other: 100
    /// @return Total carbon saved as euint32 (in g CO2, approximate)
    function getTotalCarbonSaved() external returns (euint32) {
        // Carbon coefficients (scaled by 10 to use integers)
        uint32[8] memory carbonCoeffs = [
            uint32(40),  // Metro
            uint32(80),  // Bus
            uint32(0),   // Bicycle
            uint32(0),   // Walking
            uint32(200), // Driving
            uint32(100), // Carpool
            uint32(150), // Motorcycle
            uint32(100)  // Other
        ];

        euint32 totalCarbon = FHE.asEuint32(0);
        
        // For simplicity, we estimate distance from duration (rough: 30 km/h average)
        // So each minute ≈ 0.5 km
        for (uint8 i = 0; i < 8; i++) {
            // Multiply mode count by carbon coefficient
            euint32 modeCarbon = FHE.mul(_modeCounts[i], FHE.asEuint32(carbonCoeffs[i]));
            // Estimate distance: average duration * 0.5 km/min
            // Since we can't multiply by float, we'll return the sum and frontend can scale
            totalCarbon = FHE.add(totalCarbon, modeCarbon);
        }
        
        // FHE operations create new ciphertexts, so authorize the result
        FHE.allowThis(totalCarbon);
        FHE.allow(totalCarbon, msg.sender);
        
        return totalCarbon;
    }

    /// @notice Get carbon by mode (array of carbon contributions)
    /// @return Array of 8 euint32 carbon values
    function getCarbonByMode() external returns (euint32[8] memory) {
        uint32[8] memory carbonCoeffs = [
            uint32(40),  // Metro
            uint32(80),  // Bus
            uint32(0),   // Bicycle
            uint32(0),   // Walking
            uint32(200), // Driving
            uint32(100), // Carpool
            uint32(150), // Motorcycle
            uint32(100)  // Other
        ];

        euint32[8] memory carbonByMode;
        for (uint8 i = 0; i < 8; i++) {
            carbonByMode[i] = FHE.mul(_modeCounts[i], FHE.asEuint32(carbonCoeffs[i]));
            // FHE.mul creates new ciphertexts, so authorize them
            FHE.allowThis(carbonByMode[i]);
            FHE.allow(carbonByMode[i], msg.sender);
        }
        return carbonByMode;
    }
}

