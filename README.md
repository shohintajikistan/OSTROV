# OSTROV

Mobile-first 3D island exploration prototype built with Babylon.js.

## Current foundation
- Procedural island terrain, sandy shoreline, ocean and central rocky ridge
- Hundreds of tropical trees using Babylon.js thin instances
- Third-person explorer placeholder
- Touch joystick, touch camera look and keyboard fallback
- In-game graphics presets: Economy, Balanced and Maximum
- Optional shadows and foliage movement
- Resolution scaling and pause while the page is hidden

## Run
Open the GitHub Pages website after deployment. Babylon.js is loaded from its official CDN.

## Performance plan
- Start with a lightweight scene and load distant island areas gradually
- Add chunk streaming, distance LOD and culling as the world expands
- Use KTX2/Basis compressed textures for imported assets
- Keep shadows optional and capped on mobile
- Test on the target Android phone before increasing default quality

This is an early playable foundation, not a finished game.