---
---

document.addEventListener("DOMContentLoaded", () => {
    const downloads = document.querySelector("#downloads");

    if (!downloads) return;

    const navigation = document.createElement("nav");

    navigation.id = "navigation";
    navigation.setAttribute("aria-label", "Main navigation");

    const home = "{{ '/' | relative_url }}";

    const links = [
        ["Home", home],
        ["Features", home + "#features"],
        ["Getting Started", home + "#getting-started"],
        ["Docs", home + "#docs"],
        ["Contributing", home + "#contributing"]
    ];

    links.forEach(([name, url]) => {
        const link = document.createElement("a");

        link.href = url;
        link.textContent = name;

        navigation.appendChild(link);
    });

    downloads.after(navigation);
});
