// Tilts a card in 3D, so the corner under the mouse looks pressed in. Used for
// the hand on the menu, and for the cards on the Collection and Skills pages.
// The tilt itself is drawn by "Tilting cards" in style.css.

const LARGEST_TILT = 16; // degrees, when the mouse is at the edge of a card

// Makes every card in a list tilt, including cards that are added later
function makeTiltable(list) {
  let tiltedCard = null;

  function reset() {
    tiltedCard?.style.removeProperty("--tilt-x");
    tiltedCard?.style.removeProperty("--tilt-y");
    tiltedCard = null;
  }

  list.addEventListener("pointermove", (event) => {
    const card = event.target.closest("button");
    if (card !== tiltedCard) reset();

    const isDragging = card?.classList.contains("dragging");
    if (!card || isDragging || event.pointerType === "touch" || !settings.motion) {
      reset();
      return;
    }

    // How far the mouse is from the middle of the card, from -1 to 1
    const box = card.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 2 - 1;
    const y = ((event.clientY - box.top) / box.height) * 2 - 1;
    card.style.setProperty("--tilt-x", `${-y * LARGEST_TILT}deg`);
    card.style.setProperty("--tilt-y", `${x * LARGEST_TILT}deg`);
    tiltedCard = card;
  });

  list.addEventListener("pointerleave", reset);
}
