---
---

document.addEventListener("DOMContentLoaded", () => {
    const downloads = document.querySelector("#downloads");
    const content = document.querySelector("#main_content");

    if (!downloads || !content) return;

    const headings = content.querySelectorAll("h2[id]");

    if (!headings.length) return;

    const navigation = document.createElement("nav");

    navigation.id = "navigation";
    navigation.setAttribute("aria-label", "Main navigation");

    const home = document.createElement("a");

    home.href = "{{ '/' | relative_url }}";
    home.textContent = "Home";

    navigation.appendChild(home);

    headings.forEach(heading => {
        const link = document.createElement("a");

        link.href = "#" + heading.id;
        link.textContent = heading.textContent.trim();

        navigation.appendChild(link);
    });

    downloads.after(navigation);
});
