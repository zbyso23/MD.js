# The Dusk 09 • The veiled crossing

Use the existing emulator tree with the DREAM sound scripts. Back up your index.html, then install index.html and soumrak in optional/a7800. Build in soumrak with the same raster option used previously.

After the first fork, hold FIRE to jump each gap in the light route. On the dark route hold DOWN as the bridal light crosses the fox. Three passages precede each guardian. A miss costs a life. A successful crossing restores light.

MOVIE opens the game picker in fullscreen. Choose a title. The black screen is the recording cue. Start external capture, then click or press Space. Escape leaves fullscreen. The page resets the current machine, holds animation callbacks and suspends running web audio contexts. The actual launch of the selected cartridge is deferred until the cue. Movie Game is a separate choice for the 09 DREAM ROM and starts automatically after 90 title ticks. Normal launch retains the interactive title. No video recorder is bundled.

The page expects the original host controls and a canvas under #machine. Run node movie-test.cjs for simulated controls. Verify actual fullscreen, capture and sound with the complete emulator. The video preview is a separate edit using scripted display lists, approximate RGB palettes, no HUD and the game's rendered music. It is not a recording of the emulator.

In soumrak run node test.cjs, node raster-test.cjs and node layout-test.cjs. The actual linked size needs the original host cross-build.

## Roadmap • G3P V2 Lite ISA

Planned PC/XT work for The Dusk. The first targets are CGA, Hercules (HGC), EGA and 16-color VGA only. The Atari 7800 + DREAM build remains unchanged.

Use the opening cedar forest as the first test scene. Check the fox silhouette, foreground trees, parallax and HUD in each mode. Measure frame transfer time during continuous scrolling. Defer 256-color VGA and experiments with the VGA Feature Connector to a later phase.
