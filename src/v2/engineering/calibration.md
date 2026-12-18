# Mustang GT driving calibration

The baseline is the first playable prototype, `b01aa9d`. Run `node src/v2/engineering/calibration.mjs` from the repository root to repeat the scripted measurements. All runs use the same level dry surface, vehicle mass and 120 Hz clock. Threshold crossings have one tick (8.33 ms) of time resolution.

| Measurement | Baseline | Revised |
| --- | ---: | ---: |
| Standing 0–30 km/h | 1.575 s | 1.425 s |
| Standing 0–60 km/h | 3.142 s | 2.883 s |
| Standing 0–100 km/h | 5.350 s | 4.942 s |
| 80–120 km/h on the same full-throttle run | 2.408 s | 2.283 s |
| Speed after 240 s at full throttle | 305.07 km/h | 305.18 km/h |
| 100 km/h emergency stop to below 0.01 m/s | 36.887 m / 2.742 s | 36.688 m / 2.725 s |
| Four-second left/right corner, applied road-wheel angle | ±4.221° | ±4.854° |
| Four-second left/right corner, yaw rate | ±19.234°/s | ±21.734°/s |
| Lane change, peak yaw / peak sideslip | 10.75°/s / 2.01° | 11.16°/s / 2.09° |
| Lane change, final lateral displacement | 2.26 m | 2.18 m |
| Assisted slide, peak sideslip / recovery time | 7.87° / 1.375 s | 8.40° / 1.350 s |
| Unassisted slide, peak sideslip / recovery time | 17.78° / 1.200 s | 22.47° / 1.308 s |

The average acceleration improvement is 10.5% over 0–30 km/h and 5.5% over 80–120 km/h. The four-second corner starts at 16 m/s with 28% steering and 12% throttle. The lane change starts at 36 m/s and uses a 1.6 s sinusoidal steering input followed by 2.4 s centered. Both calibrations finish below 0.002°/s of residual yaw. Slide recovery is measured from lift and countersteer until sideslip stays below 1° and absolute yaw rate below 0.05 rad/s.

The baseline launch averaged 60.8% applied throttle, 0.177 rear slip ratio, 2,354 rpm and 1,697 N·m per driven wheel. Revised values are 65.7%, 0.182, 2,475 rpm and 1,869 N·m. The estimated static front load fraction moves from 54% to 52%. A higher launch coupling speed and the revised TC schedule use the additional rear load. The engine torque curve, aerodynamic coefficients and brake hardware settings are preserved. These measurements characterize the simulation. Steering feel, the larger unassisted slide and controller recovery need another human comparison.
