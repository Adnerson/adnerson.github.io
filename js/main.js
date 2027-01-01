// Starts the site. This runs last, after all the other scripts have loaded.

// Browsers only allow sound after a click or key press. The "true" makes these
// run before the button's own code, so the first click can already be heard.
document.addEventListener("keydown", startAudio, true);
document.addEventListener(
  "click",
  (event) => {
    startAudio();
    if (event.target.closest(".back, #picture-viewer")) playEffect("cancel");
    else if (event.target.closest(".button, #contact-links a")) playEffect("buttonClick");
  },
  true,
);

renderContent();
setUpDecks();
setUpCollection();
setUpSecrets();
setUpSkills();
setUpStats();
setUpGraphs();
renderOptions();
applySettings();
showCurrentPage();
dealName();
