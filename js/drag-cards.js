// Lets the cards in a grid be dragged into any order. Used on the Collection
// and Skills pages. The hand on the menu has its own version in cards.js,
// because it is a single row that overlaps.

const HOLD_TIME = 220; // milliseconds a finger has to rest on a card to pick it up

// Moves a card to where another one is, and slides the cards in between over.
// Those cards are moved around it, because taking the dragged card itself out
// of the page would end the drag.
function moveCardTo(card, target) {
  const cards = [...card.parentElement.children];
  const from = cards.indexOf(card);
  const to = cards.indexOf(target);
  const between = to > from ? cards.slice(from + 1, to + 1) : cards.slice(to, from);
  const oldPlaces = between.map(({ offsetLeft, offsetTop }) => ({ offsetLeft, offsetTop }));

  if (to > from) {
    card.before(...between);
  } else {
    card.after(...between);
  }

  between.forEach((moved, i) => {
    const x = oldPlaces[i].offsetLeft - moved.offsetLeft;
    const y = oldPlaces[i].offsetTop - moved.offsetTop;
    slideFrom(moved, `${x}px ${y}px`, 220);
  });
  playEffect("moveCard");
}

// Makes every card in a list draggable. onMove runs when a card starts to move.
function makeDraggable(list, onMove) {
  let press = null; // details of the press in progress, if there is one

  // The position of the pointer inside the list
  function pointInList(event) {
    const area = list.getBoundingClientRect();
    return { x: event.clientX - area.left, y: event.clientY - area.top };
  }

  function lift() {
    const { card, pointerId } = press;
    press.isLifted = true;
    card.classList.add("dragging");
    card.setPointerCapture(pointerId);
    playEffect("pickCard");
  }

  function drop() {
    const { card, isLifted, holdTimer } = press;
    clearTimeout(holdTimer);
    if (isLifted) {
      slideFrom(card, card.style.translate || "0 0", 200);
      card.style.translate = "";
      card.classList.remove("dragging");
    }

    // The browser sends a click right after this, so wait until that has passed
    const finished = press;
    finished.isOver = true;
    setTimeout(() => {
      if (press === finished) press = null;
    });
  }

  // A mouse drags right away. A finger has to hold the card first, because
  // moving it straight away scrolls the page.
  list.addEventListener("pointerdown", (event) => {
    const card = event.target.closest("button");
    if (!card || press || event.button !== 0) return;
    press = {
      card,
      pointerId: event.pointerId,
      start: pointInList(event),
      startLeft: card.offsetLeft,
      startTop: card.offsetTop,
      isLifted: false,
      hasMoved: false,
      isOver: false,
      holdTimer: event.pointerType === "touch" ? setTimeout(lift, HOLD_TIME) : null,
    };
  });

  addEventListener("pointermove", (event) => {
    if (!press || press.isOver || event.pointerId !== press.pointerId) return;
    const { card, start, startLeft, startTop } = press;
    const point = pointInList(event);
    const movedX = point.x - start.x;
    const movedY = point.y - start.y;

    if (!press.isLifted) {
      if (Math.hypot(movedX, movedY) < DRAG_THRESHOLD) return;
      if (event.pointerType === "touch") {
        drop();
        return;
      }
      lift();
    }

    if (!press.hasMoved) {
      if (Math.hypot(movedX, movedY) < DRAG_THRESHOLD) return;
      press.hasMoved = true;
      onMove();
    }

    const target = [...list.children].find(
      (other) =>
        point.x > other.offsetLeft &&
        point.x < other.offsetLeft + other.offsetWidth &&
        point.y > other.offsetTop &&
        point.y < other.offsetTop + other.offsetHeight,
    );
    if (target && target !== card) moveCardTo(card, target);

    card.style.translate = `${startLeft + movedX - card.offsetLeft}px ${startTop + movedY - card.offsetTop}px`;
  });

  for (const eventName of ["pointerup", "pointercancel"]) {
    addEventListener(eventName, (event) => {
      if (press && !press.isOver && event.pointerId === press.pointerId) drop();
    });
  }

  // Stops a touch screen from scrolling while a card is lifted
  list.addEventListener(
    "touchmove",
    (event) => {
      if (press?.isLifted) event.preventDefault();
    },
    { passive: false },
  );

  // Holding a finger down would otherwise open the browser's menu
  list.addEventListener("contextmenu", (event) => {
    if (press) event.preventDefault();
  });

  // The click that ends a drag shouldn't open anything. Holding a card
  // without moving it still counts as a normal tap.
  list.addEventListener(
    "click",
    (event) => {
      if (press?.hasMoved) event.stopPropagation();
    },
    true,
  );

  // The left and right arrow keys move the focused card
  list.addEventListener("keydown", (event) => {
    const card = event.target.closest("button");
    if (!card || press) return;

    let neighbor = null;
    if (event.key === "ArrowLeft") neighbor = card.previousElementSibling;
    if (event.key === "ArrowRight") neighbor = card.nextElementSibling;
    if (!neighbor) return;

    event.preventDefault();
    onMove();
    moveCardTo(card, neighbor);
  });
}
