document.addEventListener("DOMContentLoaded", () => {
    const header = document.querySelector("header");

    if (!header || window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches) return;

    const canvas = document.createElement("canvas");
    canvas.id = "matrix";
    canvas.setAttribute("aria-hidden", "true");
    header.prepend(canvas);

    const ctx = canvas.getContext("2d");
    const chars = "01ABCDEFアイウエオカキクケコ";
    const fontSize = 14;

    let drops = [];

    function resize() {
        canvas.width = header.clientWidth;
        canvas.height = header.clientHeight;

        drops = Array.from(
            { length: Math.ceil(canvas.width / fontSize) },
            () => Math.random() * canvas.height / fontSize
        );
    }

    function draw() {
        ctx.fillStyle = "rgba(0, 6, 26, 0.12)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#b5e853";
        ctx.font = `${fontSize}px monospace`;

        drops.forEach((y, i) => {
            const char = chars[
                Math.floor(Math.random() * chars.length)
            ];

            ctx.fillText(char, i * fontSize, y * fontSize);

            drops[i] += 0.4;

            if (y * fontSize > canvas.height &&
                Math.random() > 0.975) {
                drops[i] = 0;
            }
        });
    }

    resize();
    window.addEventListener("resize", resize);

    setInterval(() => {
        if (!document.hidden) draw();
    }, 85);
});
