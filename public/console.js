document.documentElement.classList.toggle(
  "dark",
  localStorage.theme === "dark",
);
document.querySelector("#theme")?.addEventListener("click", () => {
  localStorage.theme = document.documentElement.classList.toggle("dark")
    ? "dark"
    : "light";
});
document
  .querySelector("#menu")
  ?.addEventListener("click", () => document.body.classList.toggle("compact"));
document.addEventListener("submit", (event) => {
  if (event.target.method === "post" && !confirm("Confirm this change?"))
    return event.preventDefault();
  const live = document.querySelector("[role=status]");
  if (live) live.textContent = "Working…";
});
document.querySelectorAll("select[name=dimensions]").forEach((el) => {
  const preview = el.form.querySelector("figure div");
  el.onchange = () => {
    const [w, h] = el.value.split("x");
    preview.style.width = h ? w + "px" : "100%";
    preview.style.height = h ? h + "px" : "90px";
    preview.textContent = "Preview · " + el.value;
  };
  el.onchange();
});
document
  .querySelectorAll("meter")
  .forEach((m) => (m.title = m.value + " of " + m.max));
