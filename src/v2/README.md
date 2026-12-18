# REDLINE UNLIMITED 2.0 vehicle foundation

The public entry point is `core/simulation.mjs`. It runs in Node or a browser as a native ES module. The existing game entry point continues to load the original game.

| Directory | Responsibility |
| --- | --- |
| core | Own the simulation clock, tick-indexed controls, state and integration order. |
| physics | Resolve four tire contacts, body translation and yaw, wheel rotation, load transfer and drivetrain torque. |
| vehicle | Supply independent, editable vehicle profiles in SI units. |
| controls | Normalize driver input, shape steering response and select stability-control brake interventions. Wheel-slip feedback acts inside the physics solver. |
| engineering | Expose detached per-tick telemetry snapshots and reproducible engineering tests. |
| world | Supply surface grip and air density. The initial surface is level dry asphalt. |
| camera | Reserved for camera controllers that consume pose and velocity. |
| rendering | Reserved for drawing and interpolation between completed ticks. |
| audio | Reserved for consumers of engine speed, load, shifts and tire slip. |

## Run a vehicle

From the repository root, use `node --test src/v2/engineering/vehicle.test.mjs`. Expect six named checks and measured launch, braking and recovery results. A minimal ES module driver looks like this:

```js
import { createSimulation } from './src/v2/core/simulation.mjs';
import { mustangGT } from './src/v2/vehicle/mustang-gt.mjs';

const vehicle = mustangGT();
const sim = createSimulation({ vehicle, assists: { abs: true, tc: true, esc: true } });
const sample = sim.step({ steer: 0.1, throttle: 1, brake: 0 });
console.log(sample.tick, sample.rpm, sample.tires[2].slipRatio);
```

Each step advances exactly 1/120 s. Alternatively, call `sim.advance(elapsedSeconds, inputAtTick, onTick)` once per frame. The input callback receives the zero-based tick index, and the optional observer receives every completed snapshot. Fractional time carries forward. All elapsed ticks run, so a host should exclude paused time. Replays require identical parameters, tick inputs and assist changes. Determinism has been tested within one JS runtime.

## Mustang GT configuration

The modeled trim is a US 2024 GT fastback with standard exhaust, ten-speed automatic and 3.15 final drive. Ford's preliminary specifications give the RWD layout, ten forward ratios, final-drive option, 107-inch wheelbase and front/rear track dimensions. The profile converts dimensions to metres. The standard-exhaust engine rating supplies the torque anchor of 415 lb-ft at 4,900 rpm (562.67 N·m). [Ford chassis and drivetrain specifications](https://media.ford.com/content/dam/fordmedia/North%20America/US/2022/09/14/2024-mustang-technical-specifications.pdf) · [2024 Mustang engine ratings](https://nd-mediagallery2-public-production.s3.amazonaws.com/d7ea3ba0405eb20b0925d087bedb3c13/24my_mustang_brochure_en.pdf)

Estimated parameters include 1,785 kg running mass with driver, yaw inertia, center-of-gravity location, rolling radius, tire stiffness and friction, load sensitivity, brake capacity and bias, drag area, rolling resistance, intermediate torque samples, launch coupling, shift schedule and all assist calibrations. Edit the object returned by `mustangGT()` before constructing the simulation. Each call creates a fresh profile.

## Force model and telemetry

Four equal contact substeps within each tick integrate wheel torque and planar rigid-body momentum. Acceleration transfers normal load fore/aft and across each axle. Longitudinal slip and slip angle share a load-sensitive friction circle with progressive saturation and a sliding-grip falloff. A finite low-speed slip denominator and brake torque bounded by wheel angular momentum allow a smooth stop. Steering angle and slew are bounded. Speed changes through forces on the chassis.

Automatic shifts use road speed and pedal position with hysteresis and a torque interruption. Drive torque splits equally across the rear wheels. ABS modulates individual brake pressures, TC reduces delivered throttle on driven-wheel slip, and stability control brakes one wheel in response to yaw error. Change `sim.assists.abs`, `.tc` or `.esc` between ticks to switch each independently.

| Snapshot fields | Units and interpretation |
| --- | --- |
| tick, seconds | Completed tick and simulation time |
| controls | Requested steering axis (−1 to +1), target and applied road-wheel angle (rad), throttle, applied throttle and brake (0–1), requested line pressure (Pa) |
| position, velocity, heading, yawRate | World x/y (m), world and body velocity (m/s), heading (rad), yaw (rad/s). At zero heading world +x is forward, +y is left. Positive steering and yaw turn left. |
| acceleration, momentum | Body longitudinal, lateral and resultant acceleration (m/s²), world linear momentum (kg·m/s), yaw angular momentum (kg·m²/s) |
| weightTransfer | Signed load moved rearward, and rightward on each axle (N) |
| rpm, engineSpeed, engineTorque, gear | Display rpm, crankshaft speed (rad/s), delivered engine torque before gearing (N·m), one-based forward gear |
| tires | FL, FR, RL, RR with contact position in body coordinates (m), wheel speed (rad/s), wheel-frame longitudinal and lateral forces and normal load (N), longitudinal slip ratio, slip angle (rad), combined traction limit (N), utilization (0–1), drive torque (N·m), brake pressure (Pa), ABS pressure factor and stability brake command |

Force and intervention channels describe the final contact solve of the tick. Position and velocity describe the resulting integrated state. The model targets forward driving on a level surface. Suspension travel, terrain, impacts, reverse gearing, detailed differential dynamics and thermal tire behavior remain future work. Hardware-controller feel and agreement with instrumented vehicle data require separate validation.
