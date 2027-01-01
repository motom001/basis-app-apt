/** Small helpers of the page; without them it only lacks the buttons. */
for (const button of document.querySelectorAll("[data-copy]")) {
  const label = button.textContent;
  let timer;
  button.hidden = !navigator.clipboard;
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(button.parentElement.querySelector("code").textContent);
    button.textContent = button.dataset.copy;
    clearTimeout(timer);
    timer = setTimeout(() => (button.textContent = label), 2000);
  });
}

const pause = document.querySelector("[data-pause]");
pause.hidden = matchMedia("(prefers-reduced-motion: reduce)").matches;
pause.addEventListener("click", () => {
  const paused = document.body.classList.toggle("is-still");
  pause.textContent = paused ? pause.dataset.play : pause.dataset.pause;
});
