
document.addEventListener("DOMContentLoaded", () => {

    // تحديث السنة تلقائياً
    const yearElement = document.getElementById("current-year");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // تحميل بيانات الموقع
    async function loadWebsiteData() {
        try {
            const response = await fetch("data.json");

            if (!response.ok) {
                throw new Error("تعذر تحميل ملف البيانات");
            }

            const data = await response.json();

            displayNews(data.news || []);
            displayBulletins(data.bulletins || []);

        } catch (error) {
            console.error("Website Error:", error);

            document.getElementById("news-container").innerHTML =
                '<p class="loading-message">تعذر تحميل الأخبار حاليًا.</p>';

            document.getElementById("bulletins-container").innerHTML =
                '<p class="loading-message">تعذر تحميل النشرات حاليًا.</p>';
        }
    }

    // عرض الأخبار
    function displayNews(news) {
        const container = document.getElementById("news-container");

        if (!news.length) {
            container.innerHTML =
                '<p class="loading-message">لا توجد أخبار منشورة حاليًا.</p>';
            return;
        }

        container.innerHTML = news.map(item => `
            <article class="news-card">
                <div class="news-card-content">
                    <span class="content-date">${escapeHTML(item.date || "")}</span>
                    <h3>${escapeHTML(item.title || "خبر جديد")}</h3>
                    <p>${escapeHTML(item.description || "")}</p>
                </div>
            </article>
        `).join("");
    }

    // عرض النشرات المصورة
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
                            <source src="${video}" type="video/mp4">
                            متصفحك لا يدعم تشغيل الفيديو.
                        </video>
                    ` : ""}

                    <div class="bulletin-card-content">
                        <span class="content-date">${escapeHTML(item.date || "")}</span>
                        <h3>${escapeHTML(item.title || "نشرة جديدة")}</h3>
                        <p>${escapeHTML(item.presenter || "فريق اللجنة الإعلامية")}</p>
                    </div>
                </article>
            `;
        }).join("");
    }

    // حماية النصوص المعروضة
    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    // قبول مسارات الفيديو المحلية فقط
    function safeVideoPath(value) {
        if (typeof value !== "string") return "";

        if (!/^videos\/[a-zA-Z0-9._-]+\.mp4$/i.test(value)) {
            return "";
        }

        return value;
    }

    // تشغيل التحميل
    loadWebsiteData();

});

