class MatchGame {
  static BLAST_ID = -1; // reserved id for powerup
  static BALL_ICON = "/img/ball.webp";
  static DIFFICULTIES = {
    easy: "EASY",
    med: "MEDIUM",
    hard: "HARD",
  };

  static DIFF_MAPPING = {
    EASY: {
      columns: 4,
      scale: 1,
      cards: 12,
      timer: 2 * 60 * 1000, // 2 min
    },
    MEDIUM: {
      columns: 6,
      scale: 0.85,
      cards: 18,
      timer: 2 * 60 * 1000, // 2 min
    },
    HARD: {
      columns: 6,
      scale: 0.75,
      cards: 24,
      timer: 1 * 60 * 1000, // 1 min
    },
  };

  static _genIdPool(cardCount) {
    // Google Gemini made this function.
    const cache = [..._pokeMatch.pokemonCache];
    const selectedIds = [MatchGame.BLAST_ID];

    for (let i = 1; i < cardCount / 2; i++) {
      const rngIndex = Math.floor(Math.random() * cache.length);
      const chosen = cache.splice(rngIndex, 1)[0];
      selectedIds.push(chosen.id !== undefined ? chosen.id : chosen);
    }

    const pool = [...selectedIds, ...selectedIds];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    return pool;
  }

  static async _initCardImg(card) {
    const pokemon = card._pokemon;

    if (pokemon === MatchGame.BLAST_ID) {
      card._img.src = "/img/blast-view.png";
      return;
    }

    const response = await fetch(pokemon.url);
    if (!response.ok) {
      alert("Failed to Fetch Pokemon Info!");
      return;
    }

    const info = await response.json();
    card._img.src = info.sprites.front_default;
  }

  static _compareCards(card) {
    if (card._pokemon === MatchGame.BLAST_ID) {
      Events.emit("BLAST_VIEW");
      _pokeMatch.matches++;
      return;
    }

    const lastCard = _pokeMatch.lastCard;
    if (!lastCard) {
      window._pokeMatch.lastCard = card;
    } else {
      if (lastCard._pokemon.name === card._pokemon.name) {
        _pokeMatch.matches++;
      } else {
        setTimeout(() => {
          card.removeAttribute("flipped");
          lastCard.removeAttribute("flipped");
          card._img.src = MatchGame.BALL_ICON;
          lastCard._img.src = MatchGame.BALL_ICON;
        }, 1000);
      }

      window._pokeMatch.lastCard = null;
    }
  }

  constructor(difficulty, sceneDOM) {
    const diff = MatchGame.DIFFICULTIES[difficulty];
    if (diff === undefined) return;

    this.diff = diff;
    this.data = MatchGame.DIFF_MAPPING[diff];
    this.cards = [];
    this.playing = false;

    this._dom = sceneDOM;
    this._recycleCard = sceneDOM.querySelector(`.game-grid .card`);
    this._diffLabel = sceneDOM.querySelector(`[id="difficulty-display"]`);
    this._timerLabel = sceneDOM.querySelector(`b[id="timer-value"]`);
    this._unlistener = null;

    _pokeMatch.maxMatches = this.data.cards / 2 + 1;
    this._timer = Date.now() + this.data.timer + 1000; // give an extra second due to the animation
    document.body.style.setProperty("--column-count", this.data.columns);
    document.body.style.setProperty("--column-scale", this.data.scale);

    this._idPool = MatchGame._genIdPool(this.data.cards);
    this.initGUI();
    this.initEventListeners();
  }

  _timerHandler() {
    if (!this.playing) return;
    if (_pokeMatch.matches === _pokeMatch.maxMatches) {
      this.playing = false;
      setTimeout(() => {
        Events.emit("SET_SCENE", SCENES.endscreen);
        Events.emit("GAME_WIN");
      }, 1000);
      return;
    }
    if (Date.now() > this._timer) {
      this.playing = false;
      setTimeout(() => {
        Events.emit("SET_SCENE", SCENES.endscreen);
        Events.emit("GAME_LOSE");
      }, 1000);
      return;
    }

    const timer = Math.abs(Date.now() - this._timer) / 1000;
    this._timerLabel.textContent = timer.toFixed(1);
    if (timer < 100) {
      this._timerLabel.style.color = "#00ff00";
      if (timer < 50) {
        this._timerLabel.style.color = "gold";
        if (timer < 30) this._timerLabel.style.color = "red";
      }
    }
  }

  async _blast() {
    for (const card of this.cards) {
      if (card.hasAttribute("flipped")) {
        card.setAttribute("alreadyFlipped", true);
      } else {
        await MatchGame._initCardImg(card);
        card.setAttribute("flipped", true);
      }
    }

    setTimeout(() => {
      for (const card of this.cards) {
        if (!card.hasAttribute("alreadyFlipped")) {
          card.removeAttribute("flipped");
          card._img.src = MatchGame.BALL_ICON;
        }

        card.removeAttribute("alreadyFlipped");
      }
    }, 1000);
  }

  initGUI() {
    this._diffLabel.textContent = "Difficulty: " + this.diff;
    this._timerLabel.style.color = "";

    const cardContainer = this._recycleCard.parentNode;
    const oldCards = Array.from(cardContainer.children);
    for (let i = 1; i < oldCards.length; i++) oldCards[i].remove();

    this.cards = [];
    for (let i = 0; i < this.data.cards; i++) {
      const card = this._recycleCard.cloneNode(true);
      card.style.display = "";
      card.style.top = window.screen.height + "px";
      card._img = card.querySelector("img");
      card._pokemon = this._idPool[i];
      card.addEventListener("click", this.onCardClick);

      this.cards.push(card);
    }

    cardContainer.append(...this.cards);
    Events.emit("UPDATE_GAME_HEADER");

    setTimeout(() => {
      for (const card of this.cards) {
        setTimeout(() => (card.style.top = "0px"), Math.random() * 400);
      }

      this.playing = true;
    }, 500);
  }

  initEventListeners() {
    const timerHandler = this._timerHandler.bind(this);
    const blastHandler = this._blast.bind(this);
    this._unlistener = () => {
      Events.off("FRAME", timerHandler);
      Events.off("BLAST_VIEW", blastHandler);
      Events.off("SET_SCENE", this._unlistener);
    };

    Events.on("FRAME", timerHandler);
    Events.on("BLAST_VIEW", blastHandler);
    Events.on("SET_SCENE", this._unlistener);
  }

  async onCardClick(event) {
    const card = event.target.closest(".card");
    if (!card) return;
    if (card.hasAttribute("flipped")) return;

    _pokeMatch.clicks++;
    const img = card.querySelector("img");
    card.setAttribute("flipped", true);
    await MatchGame._initCardImg(card);

    MatchGame._compareCards(card);
    Events.emit("UPDATE_GAME_HEADER");
  }
}

window.MatchGame = MatchGame;
