export function playTypewriter(elements, { characterDelay = 68, segmentDelay = 110 } = {}) {
  const targets = Array.from(elements || []).filter((element) => element instanceof HTMLElement);
  if (!targets.length) return;

  const originalText = targets.map((element) => element.textContent || "");
  const heading = targets[0].closest("h1");
  if (heading) heading.setAttribute("aria-label", originalText.join(""));

  targets.forEach((element) => {
    element.textContent = "";
    if (element !== heading) element.setAttribute("aria-hidden", "true");
    element.classList.add("typewriter-target");
  });

  const finalTarget = targets[targets.length - 1];
  const finish = () => {
    targets.forEach((element, index) => {
      element.textContent = originalText[index];
      element.classList.remove("typewriter-target", "typewriter-caret");
    });
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finish();
    return;
  }

  finalTarget.classList.add("typewriter-caret");
  let segmentIndex = 0;
  let characterIndex = 0;

  function typeNext() {
    if (segmentIndex >= targets.length) {
      finalTarget.classList.remove("typewriter-caret");
      targets.forEach((element) => element.classList.remove("typewriter-target"));
      return;
    }

    const characters = Array.from(originalText[segmentIndex]);
    if (characterIndex >= characters.length) {
      segmentIndex += 1;
      characterIndex = 0;
      window.setTimeout(typeNext, segmentIndex < targets.length ? segmentDelay : 0);
      return;
    }

    targets[segmentIndex].textContent += characters[characterIndex];
    characterIndex += 1;
    window.setTimeout(typeNext, characterDelay);
  }

  typeNext();
}
