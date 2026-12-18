# Second driving-test calibration

Baseline: `ebf2712`. Run `node src/v2/engineering/calibration.mjs` for the straight-line, braking and steering comparisons. Run `node --test src/v2/engineering/*.test.mjs` for the regression suites. To export every 120 Hz sample from a maneuver:

```powershell
node --input-type=module -e "import {maneuver} from './src/v2/engineering/oversteer.mjs'; console.log(JSON.stringify(maneuver('lateCatch')))" > late-catch.json
```

Each row records normalized steering request, applied road-wheel angle (rad), sideslip (deg), yaw rate (deg/s), speed (m/s), pedal and delivered throttle. Each tire reports longitudinal and lateral forces (N), the directional traction limit (N), brake line pressure (Pa), ABS factor and ESC command.

## Straight-line and steering results

| Measurement | Baseline | Revised |
| --- | ---: | ---: |
| 0–30 / 0–60 / 0–100 km/h (s) | 1.425 / 2.883 / 4.942 | 1.300 / 2.600 / 4.525 |
| 80–120 km/h on the same acceleration run (s) | 2.283 | 2.167 |
| Speed after 240 s of full throttle (km/h) | 305.18 | 307.25 |
| 100 km/h stop to below 0.01 m/s | 36.69 m / 2.725 s | 36.03 m / 2.683 s |
| Steady left/right corner yaw (deg/s) | ±21.73 | ±21.70 |
| 130 km/h lane change peak sideslip (deg) | 2.09 | 2.14 |

Mean launch throttle rose from 65.7% to 70.4%, rear slip fell from 0.182 to 0.169, and torque per driven wheel increased from 1,869 to 2,041 N·m. Mean engine speed actually fell from 2,475 to 2,458 rpm. The launch coupling and crank torque map were retained. Rear longitudinal capacity is now 1.06 times its lateral capacity. Estimated transmission efficiency changed from 0.91 to 0.925. Shift time changed from 120 to 100 ms and peak torque interruption from 50% to 36%. Full-pedal shifts request 7,400 rpm and use driven-axle speed bounded to 8% above the road-coupled speed. Driver pedal position sets the upshift threshold independently of transient TC cuts.

## Unassisted maneuver results

All runs start at 16 m/s with all three assists off. They share a left turn and power application, then branch into different driver inputs. The baseline was run with the same test driver. The recovery clock starts at the intervention or intentional drift exit. Recovery requires absolute sideslip below 1° and absolute yaw below 2.865°/s for the remainder of the run, including a final 0.25 s confirmation. A dash means the car did not meet this criterion within six seconds of simulation start.

| Maneuver | Peak absolute sideslip, before → after (deg) | Peak absolute yaw, before → after (deg/s) | Recovery, before → after (s) |
| --- | --- | --- | --- |
| Full power, partial countersteer | 180 → 180 | 81.1 → 68.7 | — → — |
| Lift and fixed 85% countersteer | 22.5 → 19.7 | 57.7 → 56.3 | 1.308 → 1.233 |
| Lift and center steering | 70.7 → 37.7 | 58.0 → 52.4 | 2.900 → 3.250 |
| 28% throttle, 25% countersteer | 180 → 38.4 | 65.6 → 52.1 | — → 3.417 |
| Full throttle and continued turn-in | 169.6 → 156.1 | 116.9 → 67.3 | — → — |
| Surface grip step from 0.72 to 1.0 during slide | 180 → 180 | 83.6 → 81.4 | — → — |
| Two-second driver-controlled drift, then exit | 71.0 → 30.1 | 59.4 → 52.2 | — → 0.742 |
| Later corrective input during developing spin | 69.3 → 26.4 | 65.5 → 55.7 | — → 1.242 |

Before the fixed countersteer, steering request was +0.32 and applied angle was +0.092 → +0.091 rad. Signed sideslip was −15.57° → −15.02° and yaw was +57.49 → +51.85°/s. The four tire-force pairs below are longitudinal / lateral newtons in wheel-local axes at that same tick.

| Tire | Baseline | Revised |
| --- | ---: | ---: |
| FL | 57 / 1,433 | 38 / 1,298 |
| FR | 50 / 7,161 | 37 / 7,294 |
| RL | 2,410 / 262 | 2,642 / 451 |
| RR | 2,333 / 6,090 | 2,920 / 6,446 |

The tire model retains lateral capacity during wheelspin, rounds the post-peak force curve and relaxes tread stress over travel distance. The same equations run with every assist combination. In the sudden-grip scenario the largest single-tire force-vector change per tick over the first 100 ms fell from 1,815 N to 245 N. Both cars still spun. The sustained-drift and late-catch feedback controllers exist only in the engineering driver and issue ordinary pedal and steering inputs. In every unassisted test the delivered throttle matched pedal demand and every wheel reported zero brake pressure and ESC command.

These are simulation measurements with estimated tire and drivetrain parameters. Lift-only settling time regressed by 0.35 s despite the smaller slide. Brake and steering calibrations were retained; the tire changes shortened measured braking distance by 0.66 m. Top-end speed increased by 0.68%. Human confirmation of the new handling is pending.
