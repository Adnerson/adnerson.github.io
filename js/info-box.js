// The box that explains a card, used on the Collection and Skills pages.
// It shows when the mouse is over a card or the keyboard focuses it.
// Touch screens have no hover, so there a tap shows it.

const hasHover = matchMedia("(hover: hover)").matches;
const INFO_GAP = 12; // pixels between a card and its box
const TYPING_DELAY = 40; // milliseconds between the letters of a title
const LONGEST_TYPING = 700; // long titles type faster, to finish within this time

// Turns *stars* into highlighted text
function highlight(text) {
  return escapeHtml(text).replace(/\*(.+?)\*/g, "<mark>$1</mark>");
}

// Makes a title appear letter by letter, as if it's being typed. Every letter is
// in place from the start and only hidden, so the box doesn't change size.
function typeTitle(title) {
  const letters = [...title.textContent];
  const delay = Math.min(TYPING_DELAY, LONGEST_TYPING / letters.length);
  title.innerHTML = renderList(
    letters,
    (letter, i) => `<span style="animation-delay: ${Math.round(i * delay)}ms">${escapeHtml(letter)}</span>`,
  );
}

// Below the card if there is room on the screen, otherwise above it
function placeInfoBox(box, card) {
  const area = box.offsetParent.getBoundingClientRect();
  const cardArea = card.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = box;

  const centered = cardArea.left + cardArea.width / 2 - width / 2;
  const left = Math.max(area.left, Math.min(centered, area.right - width));

  const below = cardArea.bottom + INFO_GAP;
  const above = cardArea.top - INFO_GAP - height;
  const top = below + height > innerHeight && above > 0 ? above : below;

  box.style.left = `${left - area.left}px`;
  box.style.top = `${top - area.top}px`;
}

// Connects a box to every card in a list.
//   renderInfo: returns the HTML to show for a card
//   openCard: optional, runs when a card is picked while its box is already open
// Returns a function that hides the box.
function connectInfoBox(list, box, renderInfo, openCard) {
  let shownCard = null;

  function hide() {
    shownCard?.classList.remove("shown");
    shownCard = null;
    box.hidden = true;
  }

  function show(card) {
    if (shownCard === card) return;
    hide();
    shownCard = card;
    card.classList.add("shown");
    box.innerHTML = renderInfo(card);
    typeTitle(box.querySelector("h3"));
    box.hidden = false;
    placeInfoBox(box, card);
    playEffect("moveCard");
  }

  for (const card of list.children) {
    card.addEventListener("pointerenter", (event) => {
      if (hasHover && event.pointerType === "mouse") show(card);
    });
    card.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") hide();
    });
    // Only for focus from the keyboard. A tap also focuses the card.
    card.addEventListener("focus", () => {
      if (card.matches(":focus-visible")) show(card);
    });
    card.addEventListener("blur", hide);
    card.addEventListener("click", () => {
      if (openCard && shownCard === card) {
        openCard(card);
      } else {
        show(card);
      }
    });
  }

  document.addEventListener("click", (event) => {
    if (!list.contains(event.target)) hide();
  });
  addEventListener("hashchange", hide);
  return hide;
}
