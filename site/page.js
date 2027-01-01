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

/** Shows one app and one task of it. Their addresses are `#ablago` and `#ablago-update`. */
const panels = [...document.querySelectorAll("[data-app-panel]")];
const links = [...document.querySelectorAll("[data-app-link], [data-task]")];

function show(id) {
  const target = document.getElementById(id);
  const app = target?.closest("[data-app-panel]");
  if (!app) return false;
  const tasks = [...app.querySelectorAll("[data-task-panel]")];
  const task = target.closest("[data-task-panel]") ?? tasks[0];
  for (const panel of panels) panel.classList.toggle("is-chosen", panel === app);
  for (const panel of tasks) panel.classList.toggle("is-chosen", panel === task);
  for (const link of links) {
    const of = link.hash.slice(1);
    if (of === app.id || of === task?.id) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  // On a phone the street is wider than the screen: bring the chosen house into it.
  const street = document.querySelector(".street");
  const { left, width } = street.querySelector("[aria-current]").getBoundingClientRect();
  street.scrollBy({ left: left + width / 2 - street.clientWidth / 2 });
  return true;
}

for (const link of links)
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    show(link.hash.slice(1));
    history.replaceState(null, "", link.hash);
  });

const wanted = () => location.hash.slice(1);
const first = document.querySelector("[data-task-panel]").closest("[data-app-panel]").id;
if (show(wanted())) document.getElementById(wanted()).scrollIntoView();
else show(first);
addEventListener("hashchange", () => show(wanted()));
