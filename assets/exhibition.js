const select = id => document.getElementById(id);
const frame = select("artwork");
const theme = select("theme");
const focus = select("focus");
const exit = select("exit-focus");
const dialog = select("catalog-dialog");
const hints = {
  "001-rain-to-words": "轻触水面，激起涟漪",
  "002-silver-clock": "自动播放 · 循环",
  "003-paper-spring": "点击或拖动白纸，撕开春色",
  "004-emotion-weeds": "点击或拖动钉耙",
  "005-sphere-afterglow": "自动播放 · 拖动旋转观察"
};

function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  theme.setAttribute("aria-pressed", String(dark));
  theme.textContent = dark ? "展厅白" : "暗室";
}
try { applyTheme(localStorage.getItem("naturalee-exhibition-theme") === "dark"); } catch {}
theme.addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  applyTheme(dark);
  try { localStorage.setItem("naturalee-exhibition-theme", dark ? "dark" : "light"); } catch {}
});
theme.hidden = false;

function immersive(on) {
  document.body.classList.toggle("immersive", on);
  exit.hidden = !on;
  (on ? exit : focus).focus();
}
function escapeImmersive(event) {
  if (event.key === "Escape" && !exit.hidden) immersive(false);
}
focus.addEventListener("click", () => immersive(true));
exit.addEventListener("click", () => immersive(false));
document.addEventListener("keydown", escapeImmersive);
frame.addEventListener("load", () => frame.contentDocument?.addEventListener("keydown", escapeImmersive));
focus.hidden = false;

const replay = select("replay");
replay.addEventListener("click", () => { frame.src = frame.getAttribute("src"); });
replay.hidden = false;

const workId = new URL(".", location.href).pathname.split("/").filter(Boolean).at(-1);
select("work-hint").textContent = hints[workId] ?? "";

function linkTo(work) {
  return "../" + encodeURIComponent(work.id) + "/";
}

try {
  const response = await fetch("../../works.json");
  if (!response.ok) throw new Error("Catalog HTTP " + response.status);
  const catalog = await response.json();
  const works = catalog.artworks.filter(work => work.status === "published");
  const position = works.findIndex(work => work.id === workId);
  const work = works[position];
  if (!work) throw new Error("Artwork missing from catalog");

  const number = work.id.split("-")[0];
  select("archive-no").textContent = "ARCHIVE · " + number + " / " + String(works.length).padStart(3, "0");
  select("work-number").textContent = "作品 " + number;
  const date = select("work-date");
  date.dateTime = work.date;
  date.textContent = work.date.slice(0, 7).replace("-", ".");
  select("work-description").textContent = work.description;
  select("work-medium").textContent = "3:4 · " + work.medium;

  for (const [id, offset] of [["previous", -1], ["next", 1]]) {
    const link = select(id);
    const neighbor = works[position + offset];
    if (neighbor) {
      link.href = linkTo(neighbor);
      link.setAttribute("aria-label", link.textContent + " · " + neighbor.title);
    } else {
      link.setAttribute("aria-disabled", "true");
    }
  }
  select("neighbors").hidden = false;

  const list = select("catalog-list");
  for (const item of works) {
    const row = document.createElement("li");
    const link = document.createElement("a");
    link.href = linkTo(item);
    if (item.id === workId) link.setAttribute("aria-current", "page");
    const cover = document.createElement("img");
    cover.alt = "";
    cover.loading = "lazy";
    cover.src = link.href + item.cover.split("/").map(encodeURIComponent).join("/");
    const titles = document.createElement("span");
    titles.className = "catalog-titles";
    const title = document.createElement("span");
    title.textContent = item.title;
    titles.append(title);
    if (item.englishTitle) {
      const english = document.createElement("span");
      english.className = "catalog-title-en";
      english.lang = "en";
      english.textContent = item.englishTitle;
      titles.append(english);
    }
    link.append(cover, titles);
    row.append(link);
    list.append(row);
  }
  const open = select("catalog");
  open.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right) dialog.close();
  });
  open.hidden = false;
} catch (error) {
  console.error("The exhibition catalog could not be loaded.", error);
}
