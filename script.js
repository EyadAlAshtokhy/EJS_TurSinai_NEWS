
document.addEventListener("DOMContentLoaded", () => {

    const yearElement = document.getElementById("current-year");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    async function loadWebsiteData() {
        try {
            const response = await fetch("data.json");

            if (!response.ok) {
                throw new Error("تعذر تحميل البيانات");
            }

            const data = await response.json();

            const news = Array.isArray(data.news) ? data.news : [];
            const bulletins = Array.isArray(data.bulletins) ? data.bulletins : [];

            displayLatestNews(news);
            displayArchive(news);
            displayBulletins(bulletins);

        } catch (error) {
            console.error(error);

            document.getElementById("news-container").innerHTML =
                '<p class="loading-message">تعذر تحميل الأخبار حاليًا.</p>';

            document.getElementById("archive-container").innerHTML =
                '<p class="archive-empty">تعذر تحميل الأرشيف حاليًا.</p>';

            document.getElementById("bulletins-container").innerHTML =
                '<p class="loading-message">تعذر تحميل النشرات حاليًا.</p>';
        }
    }

    // التحقق من روابط الصور المحلية والخارجية
    function safeImagePath(value) {
        if (typeof value !== "string") return "";

        if (/^images\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(value)) {
            return value;
        }

        try {
            const url = new URL(value);

            if (
                url.protocol === "https:" &&
                (url.hostname === "fbcdn.net" ||
                 url.hostname.endsWith(".fbcdn.net"))
            ) {
                return url.href;
            }
        } catch (error) {
            return "";
        }

        return "";
    }

    // التحقق من الفيديوهات
    function safeVideoPath(value) {
        if (typeof value !== "string") return "";

        return /^videos\/[a-zA-Z0-9._-]+\.mp4$/i.test(value)
            ? value
            : "";
    }

    // حماية النصوص
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    // إنشاء معرض الصور
    function createSlider(images, sliderId, title) {

        const validImages = Array.isArray(images)
            ? images.map(safeImagePath).filter(Boolean)
            : [];

        if (validImages.length === 0) {
            return `
                <div class="no-image">
                    <span>نبض المدرسة</span>
                </div>
            `;
        }

        if (validImages.length === 1) {
            return `
                <div class="image-slider">
                    <img class="slider-image"
                         src="${escapeHTML(validImages[0])}"
                         alt="${escapeHTML(title)}">
                </div>
            `;
        }

        return `
            <div class="image-slider"
                 data-slider="${sliderId}"
                 data-images="${encodeURIComponent(JSON.stringify(validImages))}">

                <img class="slider-image"
                     src="${escapeHTML(validImages[0])}"
                     alt="${escapeHTML(title)}">

                <button class="slider-arrow slider-prev"
                        type="button"
                        aria-label="الصورة السابقة">›</button>

                <button class="slider-arrow slider-next"
                        type="button"
                        aria-label="الصورة التالية">‹</button>

                <div class="slider-dots">
                    ${validImages.map((image, index) => `
                        <button class="slider-dot ${index === 0 ? "active" : ""}"
                                type="button"
                                data-slide="${index}"
                                aria-label="الصورة ${index + 1}">
                        </button>
                    `).join("")}
                </div>

            </div>
        `;
    }

    // تشغيل معارض الصور
    function initializeSliders() {

        document.querySelectorAll("[data-slider]").forEach(slider => {

            let images;

            try {
                images = JSON.parse(
                    decodeURIComponent(slider.dataset.images)
                );
            } catch {
                return;
            }

            if (!Array.isArray(images) || images.length < 2) return;

            const imageElement = slider.querySelector(".slider-image");
            const dots = slider.querySelectorAll(".slider-dot");

            let currentIndex = 0;
            let timer;

            function showImage(index) {
                currentIndex = (index + images.length) % images.length;

                imageElement.src = images[currentIndex];

                dots.forEach((dot, dotIndex) => {
                    dot.classList.toggle("active", dotIndex === currentIndex);
                });
            }

            function startTimer() {
                clearInterval(timer);

                timer = setInterval(() => {
                    showImage(currentIndex + 1);
                }, 4000);
            }

            slider.querySelector(".slider-prev").addEventListener("click", () => {
                showImage(currentIndex - 1);
                startTimer();
            });

            slider.querySelector(".slider-next").addEventListener("click", () => {
                showImage(currentIndex + 1);
                startTimer();
            });

            dots.forEach(dot => {
                dot.addEventListener("click", () => {
                    showImage(Number(dot.dataset.slide));
                    startTimer();
                });
            });

            slider.addEventListener("mouseenter", () => clearInterval(timer));
            slider.addEventListener("mouseleave", startTimer);

            startTimer();
        });
    }

    // أحدث خبر
    function displayLatestNews(news) {

        const container = document.getElementById("news-container");

        if (!news.length) {
            container.innerHTML =
                '<p class="loading-message">لا توجد أخبار منشورة حاليًا.</p>';
            return;
        }

        const item = news[0];

        container.innerHTML = `
            <article class="news-card">

                ${createSlider(item.images, "latest-news", item.title || "خبر المدرسة")}

                <div class="news-card-content">

                    <span class="news-label">أحدث أخبار المدرسة</span>

                    <span class="content-date">
                        ${escapeHTML(item.date || "")}
                    </span>

                    <h3>${escapeHTML(item.title || "خبر جديد")}</h3>

                    <p>${escapeHTML(item.description || "")}</p>

                </div>

            </article>
        `;

        initializeSliders();
    }

    // الأرشيف: جميع الأخبار ما عدا الأحدث
    function displayArchive(news) {

        const container = document.getElementById("archive-container");
        const oldNews = news.slice(1);

        if (!oldNews.length) {
            container.innerHTML = `
                <div class="archive-empty">
                    <h3>أرشيف نبض المدرسة</h3>
                    <p>ستظهر الأخبار السابقة هنا تلقائيًا.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = oldNews.map((item, index) => `
            <article class="archive-card">

                ${createSlider(
                    item.images,
                    "archive-" + index,
                    item.title || "خبر من الأرشيف"
                )}

                <div class="archive-card-content">

                    <span class="content-date">
                        ${escapeHTML(item.date || "")}
                    </span>

                    <h3>${escapeHTML(item.title || "خبر سابق")}</h3>

                    <p>${escapeHTML(item.description || "")}</p>

                </div>

            </article>
        `).join("");

        initializeSliders();
    }

    // النشرات المصورة
    function displayBulletins(bulletins) {

        const container = document.getElementById("bulletins-container");

        if (!bulletins.length) {
            container.innerHTML =
                '<p class="loading-message">ستظهر النشرات المصورة هنا قريبًا.</p>';
            return;
        }

        container.innerHTML = bulletins.map(item => {

            const video = safeVideoPath(item.video);

            return `
                <article class="bulletin-card">

                    ${video ? `
                        <video controls preload="metadata">
                            <source src="${escapeHTML(video)}" type="video/mp4">
                            متصفحك لا يدعم تشغيل الفيديو.
                        </video>
                    ` : `
                        <div class="no-image">
                            <span>نشرة نبض المدرسة</span>
                        </div>
                    `}

                    <div class="bulletin-card-content">

                        <span class="content-date">
                            ${escapeHTML(item.date || "")}
                        </span>

                        <h3>${escapeHTML(item.title || "نشرة جديدة")}</h3>

                        <p>
                            ${escapeHTML(item.presenter || "فريق اللجنة الإعلامية")}
                        </p>

                    </div>

                </article>
            `;
        }).join("");
    }

    loadWebsiteData();

});
