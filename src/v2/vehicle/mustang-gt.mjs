export const rpmToRad = Math.PI / 30;

// SI throughout. Ford's published dimensions and ratios are grouped here.
export function mustangGT() {
  return {
    wheelbase: 2.7178, frontTrack: 1.5748, rearTrack: 1.64338,
    ratios: [4.696, 2.985, 2.146, 1.769, 1.520, 1.275, 1, .854, .689, .636],
    finalDrive: 3.15,
    // Estimated running mass (including driver), geometry and dry-road tuning.
    reverseRatio: 4.8, mass: 1785, yawInertia: 2950, frontFraction: .52, cgHeight: .54,
    frontRollFraction: .57, radius: .335, wheelInertia: 1.9,
    friction: 1.12, longitudinalStiffness: 13, frontCornering: 8, rearCornering: 10,
    rearLongGrip: 1.06, spinDemandScale: 20, gripBuildSeconds: .065, lateralRelaxationLength: .27,
    scrubRelaxationLength: .8, slideLoss: .12, shiftSlipAllowance: .08, fullThrottleShiftRpm: 7400,
    dragArea: .78, rollingCoefficient: .013, efficiency: .925,
    brakeTorque: 9800, frontBrakeFraction: .66, maxBrakePressure: 10e6,
    steeringLock: .57, steeringGain: .16, steeringFadeSpeed: 25, steeringSlew: 2.94,
    launchStallRiseRpm: 1850, tcLaunchSlip: .08, tcRollingSlip: .105, tcBlendSpeed: 25, tcGain: 3.5,
    shiftTime: .10, shiftTorqueDip: .36,
    stabilityGain: 1.6, stabilityBrakeLimit: .7, recoveryBrakeGain: 1.9, recoveryBrakeLimit: .8,
    stabilityYawDeadband: .15, recoveryYawDeadband: .09,
    recoverySteerBand: .025, recoveryThrottleBand: .05,
    // Peak anchor 415 lb-ft at 4900 rpm. Other samples are estimates.
    torqueCurve: [[750,220],[1800,380],[3200,490],[4900,562.67],[6200,527],[7150,478],[7500,425]]
      .map(([rpm, torque]) => [rpm * rpmToRad, torque]),
  };
}
