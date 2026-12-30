// The hand of cards on the menu.
//
// It starts by spelling the name in content.js. After a play or a discard,
// new cards come from a deck holding each letter of the name in all four suits.

const SUITS = ["spades", "hearts", "clubs", "diamonds"];

// Words that score. They only need letters that are in the name.
const WORDS = new Set(
  `AM AN AD MY MA AY YA
   ADA ADD ALA ALL AMY AND ANY DAD DAM DAY DNA LAD LAM LAY MAD MAN MAY NAN NAY YAM
   ADAM ALAN ALLY ALMA AMAL ANAL ANDY ANNA DAMN DYAD LADY LAMA LAND LANA MALL MAMA MANA MANY MAYA NAAN NADA NANA
   ALLAY ANNAL DADDY DALLY DANDY DANNY LLAMA MADAM MADLY MALAY MAMMA MANDY MANLY MANNA MAYAN NANNY
   LAYMAN MADMAN MALADY MAMMAL MAYDAY`.split(/\s+/),
);

const nameLetters = [...CONTENT.name.toUpperCase()].filter((character) => /\p{L}/u.test(character));
const fullName = nameLetters.join("");
const firstNameLength = CONTENT.name.trim().search(/\s/); // -1 if there's only one name

const handElement = document.getElementById("hand");
const messageElement = document.getElementById("message");
const chipsElement = document.getElementById("chips");
const multiplierElement = document.getElementById("multiplier");
const COUNT_TIME = 200; // milliseconds for the chips to count up after each card
const actionsElement = document.getElementById("actions");
const playButton = document.getElementById("play");
const discardButton = document.getElementById("discard");
const shuffleButton = document.getElementById("shuffle");
const resetButton = document.getElementById("reset");

let deck = []; // cards left to draw, as { letter, suit }
let pickedCards = []; // card elements. Use pickedLeftToRight() when the order matters
let isBusy = false; // true while a hand is being scored or thrown away
let bestScore = loadSaved("best", 0);

handElement.style.setProperty("--card-count", nameLetters.length);

// --- Small helpers ---

function cardsInHand() {
  return [...handElement.children];
}

// Hands are always read and scored in the order the cards sit on screen
function pickedLeftToRight() {
  return cardsInHand().filter((card) => pickedCards.includes(card));
}

function spell(cards) {
  return cards.map((card) => card.dataset.letter).join("");
}

function cardChips(card) {
  return card.dataset.letter === "A" ? 11 : 10;
}

// Waits before the next step of an animation. Doesn't wait when motion is off.
function pause(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, settings.motion ? milliseconds : 0));
}

// Puts a list in random order (the Fisher-Yates shuffle)
function shuffled(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// --- Deck and cards ---

function createCard({ letter, suit }) {
  const card = document.createElement("button");
  const isRed = suit === "hearts" || suit === "diamonds";
  card.className = isRed ? "card red-suit" : "card";
  card.dataset.letter = letter;
  card.dataset.suit = suit;
  card.dataset.chips = cardChips(card); // shown by the "+10" label in style.css
  card.innerHTML = `<span><em>${escapeHtml(letter)}</em>${pixelArt(suit)}${pixelArt(suit)}</span>`;
  return card;
}

// Refills the deck with every card that isn't in the hand.
function refillDeck() {
  const allCards = nameLetters.flatMap((letter) => SUITS.map((suit) => ({ letter, suit })));

  for (const held of cardsInHand()) {
    const index = allCards.findIndex(
      (card) => card.letter === held.dataset.letter && card.suit === held.dataset.suit,
    );
    if (index >= 0) allCards.splice(index, 1);
  }

  deck = shuffled(allCards);
}

// Draws a card to replace one that's leaving. It picks a different letter if it
// can, but makes sure the hand always has an A, or there'd be few words to spell.
function drawReplacement(oldCard) {
  if (!deck.length) refillDeck();

  const otherCards = cardsInHand().filter((card) => card !== oldCard);
  const needsAnA = nameLetters.includes("A") && !spell(otherCards).includes("A");
  const isWanted = ({ letter }) => (needsAnA ? letter === "A" : letter !== oldCard.dataset.letter);

  const index = Math.max(0, deck.findIndex(isWanted));
  const [drawn] = deck.splice(index, 1);
  return createCard(drawn);
}

function dealName() {
  pickedCards = [];
  handElement.replaceChildren(
    ...nameLetters.map((letter, i) => createCard({ letter, suit: SUITS[i % SUITS.length] })),
  );
  drawPixelArt();
  refillDeck();
  arrangeHand();
  cardsInHand().forEach(flyIn);
  updateScoreboard();
}

// --- Scoring ---

// Returns the best hand the picked cards make, or null if none are picked.
// The score is (hand chips + chips of each scoring card) x multiplier.
function findBestHand() {
  const cards = pickedLeftToRight();
  if (!cards.length) return null;

  const hands = [];
  function addHand(name, chips, multiplier, scoringCards) {
    const cardTotal = scoringCards.reduce((sum, card) => sum + cardChips(card), 0);
    hands.push({ name, chips, multiplier, scoringCards, total: (chips + cardTotal) * multiplier });
  }

  const word = spell(cards);
  if (word === fullName) {
    addHand("Full name", 100, 20, cards);
  } else if (WORDS.has(word)) {
    addHand(`"${word.toLowerCase()}"`, 10 * word.length, word.length, cards);
  }

  // Poker hands, from cards with the same letter. Biggest group first.
  const [first, second] = [...new Set(word)]
    .map((letter) => cards.filter((card) => card.dataset.letter === letter))
    .filter((group) => group.length > 1)
    .sort((a, b) => b.length - a.length);
  const groupedCards = cards.filter((card) => first?.includes(card) || second?.includes(card));

  if (first?.length >= 5) {
    addHand("Five of a kind", 120, 12, first);
  } else if (first?.length === 4) {
    addHand("Four of a kind", 60, 7, first);
  } else if (first?.length === 3 && second) {
    addHand("Full house", 40, 4, groupedCards);
  } else if (first?.length === 3) {
    addHand("Three of a kind", 30, 3, first);
  } else if (first && second) {
    addHand("Two pair", 20, 2, groupedCards);
  } else if (first) {
    addHand("Pair", 10, 2, first);
  }

  // A flush is five or more cards of the same suit
  for (const suit of SUITS) {
    const sameSuit = cards.filter((card) => card.dataset.suit === suit);
    if (sameSuit.length >= 5) addHand("Flush", 35, 4, sameSuit);
  }

  const highestCard = [...cards].sort((a, b) => cardChips(b) - cardChips(a))[0];
  addHand("High card", 5, 1, [highestCard]);

  return hands.sort((a, b) => b.total - a.total)[0];
}

// --- Updating the page ---

// Call after cards are added, removed or moved. Sets each card's place in the
// fan, and the gap between first and last name when the hand spells the name.
function arrangeHand() {
  const cards = cardsInHand();
  const spellsName = spell(cards) === fullName;
  const middle = (cards.length - 1) / 2;

  cards.forEach((card, i) => {
    card.style.setProperty("--index", i);
    card.style.setProperty("--from-middle", i - middle);
    card.classList.toggle("name-gap", spellsName && i === firstNameLength);
    card.setAttribute("aria-label", `${card.dataset.letter}, card ${i + 1} of ${cards.length}`);
  });

  resetButton.disabled = isBusy || spellsName;
  shuffleButton.disabled = isBusy;
  discardButton.disabled = isBusy;
}

// Shows the current hand and its score. Pass a message to show that instead.
function updateScoreboard(message) {
  const hand = findBestHand();

  for (const card of cardsInHand()) {
    card.setAttribute("aria-pressed", pickedCards.includes(card));
  }

  if (message) {
    messageElement.textContent = message;
  } else if (hand) {
    messageElement.textContent = hand.name;
  } else if (bestScore) {
    messageElement.textContent = `Best hand: ${bestScore}. Spell a longer word?`;
  } else {
    messageElement.textContent = "Drag to spell a word, then pick it";
  }

  chipsElement.textContent = hand ? hand.chips : 0;
  multiplierElement.textContent = hand ? hand.multiplier : 0;
  playButton.disabled = !hand || isBusy;
  actionsElement.classList.toggle("hidden", !hand);
}

// --- Animations ---

// Card number i flies in from the right, one after another
function flyIn(card, i) {
  playEffect("dealCard", { delay: settings.motion ? 0.12 + i * 0.08 : i * 0.05 });
  if (!settings.motion) return;

  card.animate(
    [
      { translate: "105vw 40px", rotate: "50deg" },
      { translate: "0 0", rotate: "0deg" },
    ],
    { duration: 420, delay: i * 80, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)", fill: "backwards" },
  );
}

async function flyOut(cards, destination, effect) {
  // Discarded cards wait a moment, so the button's click is heard on its own first
  const wait = effect === "discardCard" ? 0.12 : 0;
  cards.forEach((_, i) => playEffect(effect, { delay: wait + i * 0.05 }));
  if (!settings.motion) return;

  cards.forEach((card, i) => {
    card.animate(
      [
        { translate: "0 0", opacity: 1 },
        { translate: destination, rotate: "-25deg", opacity: 0 },
      ],
      { duration: 260, delay: i * 50, easing: "ease-in", fill: "both" },
    );
  });
  await pause(260 + cards.length * 50);
}

// Slides a card to its place from somewhere else, given as a CSS translate value
function slideFrom(card, start, duration) {
  if (!settings.motion) return;
  card.animate([{ translate: start }, { translate: "0 0" }], {
    duration,
    easing: "cubic-bezier(0.2, 1.4, 0.5, 1)",
  });
}

// Runs a function that changes the card order, then slides every card from its
// old place to its new one. The card being dragged is left alone.
function reorder(changeOrder, draggedCard) {
  const oldPositions = new Map(cardsInHand().map((card) => [card, card.offsetLeft]));
  changeOrder();
  arrangeHand();
  playEffect("moveCard");

  for (const [card, oldLeft] of oldPositions) {
    const distance = oldLeft - card.offsetLeft;
    if (card !== draggedCard && distance !== 0) slideFrom(card, `${distance}px 0`, 220);
  }
}

// --- Buttons ---

// Throws the picked cards away and deals new ones into the same places
async function replacePickedCards(destination, message, effect) {
  const oldCards = pickedLeftToRight();
  await flyOut(oldCards, destination, effect);

  const newCards = oldCards.map((oldCard) => {
    const newCard = drawReplacement(oldCard);
    oldCard.replaceWith(newCard);
    return newCard;
  });

  pickedCards = [];
  isBusy = false;
  drawPixelArt();
  arrangeHand();
  newCards.forEach(flyIn);
  updateScoreboard(message);
  newCards[0].focus({ preventScroll: true });
}

// Makes a number in the score box jump
function pop(element) {
  if (!settings.motion) return;
  element.animate([{}, { scale: 1.35, rotate: "-6deg", filter: "brightness(1.35)", offset: 0.3 }, {}], {
    duration: 260,
    easing: "ease-out",
  });
}

// Runs a number up to its new value
function countUp(element, from, to) {
  if (!settings.motion) {
    element.textContent = to;
    return;
  }
  const began = performance.now();
  const step = (now) => {
    const progress = Math.min(Math.max(now - began, 0) / COUNT_TIME, 1);
    element.textContent = Math.round(from + (to - from) * progress);
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Stops the hand from being changed until replacePickedCards() has finished
function lockHand() {
  isBusy = true;
  playButton.disabled = true;
  arrangeHand();
}

playButton.addEventListener("click", async () => {
  const hand = findBestHand();
  if (!hand || isBusy) return;
  lockHand();

  // Add up the scoring cards one at a time
  let chips = hand.chips;
  for (const [i, card] of hand.scoringCards.entries()) {
    playEffect("scoreCard", { position: i, delay: settings.motion ? 0 : i * 0.1 });
    countUp(chipsElement, chips, chips + cardChips(card));
    pop(chipsElement);
    chips += cardChips(card);
    card.classList.add("scoring");
    await pause(300);
    card.classList.remove("scoring");
  }

  let message = `${hand.name} scores ${hand.total}`;
  const isNewBest = hand.total > bestScore;
  if (isNewBest) {
    bestScore = hand.total;
    save("best", bestScore);
    message += ", a new best!";
  }
  messageElement.textContent = message;
  pop(multiplierElement);
  const delay = settings.motion ? 0.05 : hand.scoringCards.length * 0.1;
  playEffect("handTotal", { delay });
  if (isNewBest) playEffect("newBest", { delay });
  unlockSecret(hand.name.replaceAll('"', ""));

  await pause(800);
  await replacePickedCards("0 -70vh", message, "throwCard");
});

discardButton.addEventListener("click", () => {
  if (isBusy || !pickedCards.length) return;
  lockHand();
  const count = pickedCards.length;
  const message = count === 1 ? "Discarded 1 card" : `Discarded ${count} cards`;
  replacePickedCards("-60vw 50vh", message, "discardCard");
});

shuffleButton.addEventListener("click", () => {
  if (isBusy) return;
  playEffect("shuffleCards");

  const oldOrder = spell(cardsInHand());
  reorder(() => {
    // Now and then a shuffle lands on the same letters, so try a few times
    for (let attempt = 0; attempt < 5; attempt++) {
      handElement.append(...shuffled(cardsInHand()));
      if (spell(cardsInHand()) !== oldOrder) break;
    }
  });
  updateScoreboard();
});

resetButton.addEventListener("click", () => {
  if (isBusy) return;
  dealName();
  cardsInHand()[0].focus({ preventScroll: true });
});

// --- Picking cards ---

handElement.addEventListener("click", (event) => {
  const card = event.target.closest(".card");
  if (!card || isBusy || hasDragged) return;

  if (pickedCards.includes(card)) {
    pickedCards = pickedCards.filter((picked) => picked !== card);
    playEffect("unpickCard");
  } else {
    pickedCards.push(card);
    playEffect("pickCard");
  }
  updateScoreboard();
});

// --- Moving cards ---

// The left and right arrow keys move the focused card
handElement.addEventListener("keydown", (event) => {
  const card = event.target.closest(".card");
  const isArrow = event.key === "ArrowLeft" || event.key === "ArrowRight";
  if (!card || !isArrow || isBusy || drag) return;
  event.preventDefault();

  if (event.key === "ArrowLeft") {
    moveLeft(card);
  } else {
    moveRight(card);
  }
  updateScoreboard();
});

// These move the neighbour to the other side of the card instead of moving the
// card itself. Taking a card out of the page would end the drag and lose focus.
function moveLeft(card, draggedCard) {
  const neighbor = card.previousElementSibling;
  if (neighbor) reorder(() => card.after(neighbor), draggedCard);
}

function moveRight(card, draggedCard) {
  const neighbor = card.nextElementSibling;
  if (neighbor) reorder(() => card.before(neighbor), draggedCard);
}

const DRAG_THRESHOLD = 7; // pixels to move before a press becomes a drag

let drag = null; // details of the press in progress, if there is one
let hasDragged = false; // true once a press has become a drag, so it doesn't also pick the card

handElement.addEventListener("pointerdown", (event) => {
  const card = event.target.closest(".card");
  if (!card || isBusy || drag || event.button !== 0) return;
  hasDragged = false;
  drag = {
    card,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startLeft: card.offsetLeft,
  };
});

addEventListener("pointermove", (event) => {
  if (event.pointerId !== drag?.pointerId) return;
  if (isBusy) {
    endDrag();
    return;
  }

  const { card } = drag;
  const movedX = event.clientX - drag.startX;
  const movedY = event.clientY - drag.startY;

  if (!hasDragged) {
    if (Math.hypot(movedX, movedY) < DRAG_THRESHOLD) return;
    hasDragged = true;
    card.classList.add("dragging");
    card.setPointerCapture(event.pointerId);
  }

  // Swap places with each neighbour the card has moved more than halfway past
  const left = drag.startLeft + movedX;
  const isPastPrevious = (card) => {
    const previous = card.previousElementSibling;
    return previous && left < previous.offsetLeft + previous.offsetWidth / 2;
  };
  const isPastNext = (card) => {
    const next = card.nextElementSibling;
    return next && left > next.offsetLeft - next.offsetWidth / 2;
  };
  while (isPastPrevious(card)) moveLeft(card, card);
  while (isPastNext(card)) moveRight(card, card);

  card.style.translate = `${left - card.offsetLeft}px ${movedY}px`;
});

function endDrag() {
  const { card } = drag;
  drag = null;
  if (!hasDragged) return;

  slideFrom(card, card.style.translate, 200);
  card.style.translate = "";
  card.classList.remove("dragging");
  if (!isBusy) updateScoreboard();

  // The browser sends a click right after this, so wait until that has passed
  setTimeout(() => {
    hasDragged = false;
  });
}

for (const eventName of ["pointerup", "pointercancel"]) {
  addEventListener(eventName, (event) => {
    if (event.pointerId === drag?.pointerId) endDrag();
  });
}

// --- Tilting cards towards the mouse ---

function resetTilt(card) {
  card.style.removeProperty("--tilt-x");
  card.style.removeProperty("--tilt-y");
}

handElement.addEventListener("pointermove", (event) => {
  const card = event.target.closest(".card");
  if (!card || event.pointerType === "touch" || !settings.motion) return;
  if (hasDragged) {
    resetTilt(card);
    return;
  }

  // How far the mouse is from the middle of the card, from -0.5 to 0.5
  const box = card.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  card.style.setProperty("--tilt-x", `${-y * 26}deg`);
  card.style.setProperty("--tilt-y", `${x * 34}deg`);
});

handElement.addEventListener("pointerout", (event) => {
  const card = event.target.closest(".card");
  if (card && !card.contains(event.relatedTarget)) resetTilt(card);
});
