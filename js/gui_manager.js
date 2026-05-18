const SCENES = {
  start: 0,
  settings: 1,
  game: 2,
  endscreen: 3,
};
const TILE_RATE = 0.25;
const LOGO_SPEED_MS = 500;

const GAME_DATA = {
  scene: null,
  gameLoop: null,
  theme: 0,
  difficulty: "easy",
  pokemonCache: [],
  lastCard: null,
  matches: 0,
  maxMatches: 0,
  clicks: 0,
};
window._pokeMatch = GAME_DATA;

document.addEventListener("DOMContentLoaded", async () => {
  const frameLoop = new FrameLoop(60);
  GAME_DATA.gameLoop = frameLoop;

  frameLoop.onFrame(() => {
    Events.emit("FRAME");
  });

  await fetchPokemon();

  Events.emit("GAME_LOAD");
  frameLoop.start();
});

class GUI_Manager {
  /* Array of Divs containing each game scene, in order of SCENES */
  static scenes = [];

  /* Wrapper for UX events */
  static _event(type, element, func) {
    element.addEventListener(type, (e) => {
      func(e, element);
      e.stopPropagation();
    });
  }

  /* Wrapper for click events */
  static _click(element, func) {
    GUI_Manager._event("click", element, func);
  }

  /* Wrapper for input events */
  static _input(element, func) {
    GUI_Manager._event("input", element, func);
  }

  static initStart(sceneDom) {
    this._click(sceneDom.querySelector(`button[id="game-start"]`), () =>
      Events.emit("SET_SCENE", SCENES.game),
    );
    this._click(sceneDom.querySelector(`button[id="settings"]`), () =>
      Events.emit("SET_SCENE", SCENES.settings),
    );
  }

  static initSettings(sceneDom) {
    this._click(sceneDom.querySelector(`button[class="exit-btn"]`), () =>
      Events.emit("SET_SCENE", SCENES.start),
    );
    this._input(sceneDom.querySelector(`input[id="theme-slider"]`), (e) =>
      Events.emit("SET_THEME", e.target.value),
    );
    this._click(
      sceneDom.querySelector(`div[id="difficulty-select"]`),
      (e, parent) => {
        Array.from(parent.children).forEach((btn) => {
          btn.removeAttribute("selected");
        });

        const button = e.target.closest("button");
        if (button) {
          button.setAttribute("selected", "true");
          GAME_DATA.difficulty = String(button.id).toLowerCase();
        }
      },
    );

    // We need to load data when this scene loads
    Events.on("SET_SCENE", (sceneDom) => {
      if (sceneDom !== SCENES.settings) return;

      const selectedDifficultyBtn = document.querySelector(
        `button[id=${GAME_DATA.difficulty ?? "easy"}]`,
      );
      selectedDifficultyBtn.setAttribute("selected", "true");

      const themeSlider = document.querySelector(`input[id="theme-slider"]`);
      themeSlider.value = GAME_DATA.theme ?? 0;
    });
  }

  static initGame(sceneDom) {
    this._click(sceneDom.querySelector(`button[class="home-btn"]`), () =>
      Events.emit("SET_SCENE", SCENES.start),
    );
    this._click(sceneDom.querySelector(`button[class="reset-btn"]`), () =>
      Events.emit("SET_SCENE", SCENES.game),
    );

    Events.on("SET_SCENE", (scene) => {
      if (scene !== SCENES.game) return;

      GAME_DATA.lastCard = null;
      GAME_DATA.matches = 0;
      GAME_DATA.maxMatches = 0;
      GAME_DATA.clicks = 0;
      GAME_DATA.gameManager = new MatchGame(GAME_DATA.difficulty, sceneDom);
    });
  }

  static initEndscreen(sceneDOM) {
    this._click(sceneDOM.querySelector(`button[id="home"]`), () =>
      Events.emit("SET_SCENE", SCENES.start),
    );

    const winText = sceneDOM.querySelector(`div[id="win-text"]`);
    const loseText = sceneDOM.querySelector(`div[id="lose-text"]`);

    Events.on("GAME_WIN", () => {
      winText.style.display = "";
      loseText.style.display = "none";
    });
    Events.on("GAME_LOSE", () => {
      winText.style.display = "none";
      loseText.style.display = "";
    });
  }
}

function init(type, scene) {
  // Init all clickable elements in each scene
  switch (type) {
    case SCENES.start:
      GUI_Manager.initStart(scene);
      break;
    case SCENES.settings:
      GUI_Manager.initSettings(scene);
      break;
    case SCENES.game:
      GUI_Manager.initGame(scene);
      break;
    case SCENES.endscreen:
      GUI_Manager.initEndscreen(scene);
      break;
  }

  return scene;
}

function startAnimations() {
  // animations
  let tileOffset = 0;
  Events.on("FRAME", () => {
    tileOffset += TILE_RATE;
    tileOffset = tileOffset % 20;

    document.body.style.setProperty("--tile-offset", tileOffset + "px");
  });

  const logo = document.querySelector(`div[class="content"] [class="logo"]`);
  Events.on("FRAME", () => {
    if (GAME_DATA.scene === SCENES.start) {
      const angle = Math.sin(performance.now() / LOGO_SPEED_MS) * 2;
      logo.style.transform = `rotate(${angle}deg)`;
    }
  });
}

async function fetchPokemon() {
  const response = await fetch("https://pokeapi.co/api/v2/pokemon?limit=1000");
  if (!response.ok) {
    alert("Failed to fetch PokeMon! Check your internet?");
    return;
  }

  const json = await response.json();
  GAME_DATA.pokemonCache.push(...Object.values(json.results));
}

Events.on("UPDATE_GAME_HEADER", () => {
  const clickCounter = document.querySelector(`b[id="click-count"]`);
  const matchCounter = document.querySelector(`b[id="match-count"]`);
  const cardCounter = document.querySelector(`b[id="card-count"]`);

  clickCounter.textContent = GAME_DATA.clicks;
  matchCounter.textContent = `${GAME_DATA.matches}/${GAME_DATA.maxMatches}`;
  cardCounter.textContent = GAME_DATA.maxMatches - GAME_DATA.matches;
});

Events.on("SET_THEME", (hue) => {
  const body = document.body;
  const bodyStyles = body.style;

  const computed = getComputedStyle(body);
  let tile1 = computed.getPropertyValue("--tile-1").trim();
  let tile2 = computed.getPropertyValue("--tile-2").trim();

  tile1 = Color.hexToType(tile1, Color.TYPE_HSVA);
  tile2 = Color.hexToType(tile2, Color.TYPE_HSVA);

  const newHue = (hue + 180) / 720;
  tile1.h = newHue;
  tile2.h = newHue;

  bodyStyles.setProperty("--tile-1", Color.hsvaToType(tile1, Color.TYPE_HEX));
  bodyStyles.setProperty("--tile-2", Color.hsvaToType(tile2, Color.TYPE_HEX));
  GAME_DATA.theme = hue;
});

Events.on("SET_SCENE", (scene) => {
  GAME_DATA.scene = scene;

  for (const guiScene of GUI_Manager.scenes) {
    guiScene.style.display = "none";
  }

  GUI_Manager.scenes[scene].style.display = "";
});

Events.on("GAME_LOAD", () => {
  GUI_Manager.scenes = [
    init(SCENES.start, document.getElementById("s-start")),
    init(SCENES.settings, document.getElementById("s-settings")),
    init(SCENES.game, document.getElementById("s-game")),
    init(SCENES.endscreen, document.getElementById("s-game-end")),
  ];

  startAnimations();
  Events.emit("SET_SCENE", SCENES.start);
});
