// Engine made by me :)
import QuartzParticles from "https://cdn.jsdelivr.net/gh/SharkPool-SP/Quartz-Particles/src/lib/quartz-particles.min.js";

const blast = () => {
  _pokeMatch.particleEngine.emitters.get("emitter-1").opts.emission.val = 5;
  setTimeout(() => {
    _pokeMatch.particleEngine.emitters.get("emitter-1").opts.emission.val = 0;
  }, 500);
};

Events.on("GAME_LOAD", () => {
  const particleCanvas = document.querySelector(`canvas[class="particles"]`);
  particleCanvas.width = Math.min(1000, window.screen.width * 0.7);
  particleCanvas.height = window.screen.height;

  _pokeMatch.particleEngine = new QuartzParticles();
  _pokeMatch.particleEngine.initializeFromCanvas(particleCanvas);
  _pokeMatch.particleEngine.createEmitter("emitter-1", [0, 0], undefined, {
    maxP: { val: 9999, inf: 0 },
    emission: { val: 2, inf: 0 },
    time: { val: 0.6, inf: 0.1 },
    speed: { val: 45, inf: 0 },
    xPos: { val: 0, inf: 25 },
    yPos: { val: -particleCanvas.height / 2, inf: 50 },
    gravX: { val: 0, inf: 0 },
    gravY: { val: -1.2, inf: 0 },
    sDir: { val: 0, inf: 15 },
    eDir: { val: 0, inf: 0 },
    sSpin: { val: 0, inf: 360 },
    eSpin: { val: 360, inf: 360 },
    sSize: { val: 50, inf: 10 },
    eSize: { val: 50, inf: 5 },
    sStreX: { val: 100, inf: 0 },
    eStreX: { val: -50, inf: 0 },
    sStreY: { val: 100, inf: 0 },
    eStreY: { val: 100, inf: 0 },
    accelRad: { val: 0, inf: 0 },
    accelTan: { val: 0, inf: 0 },
    sinW: { val: 0, inf: 0 },
    cosW: { val: 0, inf: 0 },
    sinS: { val: 1, inf: 0 },
    cosS: { val: 1, inf: 0 },
    fIn: { val: 0, inf: 5 },
    fOut: { val: 15, inf: 2 },
    sCol: { val: [255, 0, 0], inf: 180 },
    eCol: { val: [0, 0, 255], inf: 100 },
  });
});

Events.on("FRAME", () => {
  if (_pokeMatch.scene > 2) _pokeMatch.particleEngine.updateEngine();
});

Events.on("GAME_WIN", blast);
Events.on("GAME_LOSE", blast);
