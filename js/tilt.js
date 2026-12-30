// Tilts a card in 3D, so the edge nearest the mouse lifts up. Used for
// the hand on the menu, and for the cards on the Collection and Skills pages.
// The tilt itself is drawn by "Tilting cards" in style.css.

const LARGEST_TILT = 26; // degrees, when the mouse is at the edge of a card

// Makes every card in a list tilt, including cards that are added later
function makeTiltable(list) {
  let tiltedCard = null;

  function reset() {
    for (const name of ["--tilt-x", "--tilt-y", "--shadow"]) tiltedCard?.style.removeProperty(name);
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
    card.style.setProperty("--tilt-x", `${y * LARGEST_TILT}deg`);
    card.style.setProperty("--tilt-y", `${-x * LARGEST_TILT}deg`);
    // The shadow is hidden when the top is lifted, and full size when the bottom is
    card.style.setProperty("--shadow", Math.max(0, Math.min(1, (y + 1) / 2)));
    tiltedCard = card;
  });

  list.addEventListener("pointerleave", reset);
}
