# REDLINE UNLIMITED
Single static browser racing game. Three.js, fixed-step vehicle physics, Web Audio, local saves. Native ES modules initially to reduce build overhead; TypeScript/Vite later if warranted. No privileged gameplay panels or paid services.

Roadmap: core driving/circuit/cameras/HUD/audio; AI and validated races; garage and tuning; weather and visual/audio polish; career, free roam, drag/drift, replay/photo; QA and optimization. Use original fictional vehicles and record licenses for external assets. Target 60 FPS, not yet measured. Keep all changes in this repository. No gameplay tests or deployment verified yet.

## Local PC handoff — December 18
Current main includes six circuits, tabbed garage, procedural Mustang-inspired starter, simplified weight transfer, tire heat, shift interruption, and collision damage. These recent changes are not yet gameplay-verified. Prioritize browser QA, steering/braking playtests, collision geometry alignment and reset behavior before adding features.

### Remaining backlog
- Licensed detailed vehicle assets and distinct interiors; Blender optimization.
- Suspension, drivetrain, tire and brake simulation; controller calibration.
- Collision audio, sparks, cosmetic deformation, debris, rollover and optional damage modes.
- Connected open world, traffic, dedicated drag strip, expanded career and customization.
- Engine audio, lighting, textures, GPU profiling and performance budgets.
- Keep GitHub Pages hosting free; no admin/owner panel. Preserve saves and existing repository.

### Multi-AI review
Ask available local and cloud assistants to independently review current main, identify reproducible bugs and propose prioritized patches. Review changes before merging; use one shared repository and avoid duplicate work. Record test results and asset licenses. Local PC access and AI connections must be established by the user.
