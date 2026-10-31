/* ============================================================
   PlayStore Screenshot Gen
   A browser port of image_text_overlay.py, plus a batch studio.

   Everything runs locally: images are read with the File API,
   rendered on <canvas> and packed into a ZIP in memory.
   ============================================================ */

(function () {
    "use strict";

    // ------------------------------------------------------------------
    // Constants
    // ------------------------------------------------------------------

    const DEMO_IMAGE_URL = "../assets/images/screenshotGen.png";
    const PREVIEW_MAX_SIDE = 1600;
    const FONT_LOAD_TIMEOUT = 2800;
    const DEFAULT_FONT = "Inter";

    const ANCHORS = {
        "top-left": ["top", "left"],
        "top": ["top", "center"],
        "top-right": ["top", "right"],
        "left": ["middle", "left"],
        "center": ["middle", "center"],
        "right": ["middle", "right"],
        "bottom-left": ["bottom", "left"],
        "bottom": ["bottom", "center"],
        "bottom-right": ["bottom", "right"]
    };

    // Language code -> Google Fonts family. Mirrors SCRIPT_FONTS in the
    // original Python script. Latin languages use Inter by default.
    const SCRIPT_FONTS = {
        ar: "Noto Sans Arabic",
        fa: "Noto Sans Arabic",
        "fa-af": "Noto Sans Arabic",
        ur: "Noto Sans Arabic",
        ps: "Noto Sans Arabic",
        sd: "Noto Sans Arabic",
        ug: "Noto Sans Arabic",

        be: "Noto Sans",
        bg: "Noto Sans",
        kk: "Noto Sans",
        ky: "Noto Sans",
        mk: "Noto Sans",
        mn: "Noto Sans",
        ru: "Noto Sans",
        sr: "Noto Sans",
        uk: "Noto Sans",

        bn: "Noto Sans Bengali",
        gu: "Noto Sans Gujarati",
        hi: "Noto Sans Devanagari",
        mr: "Noto Sans Devanagari",
        ne: "Noto Sans Devanagari",
        kn: "Noto Sans Kannada",
        ml: "Noto Sans Malayalam",
        pa: "Noto Sans Gurmukhi",
        si: "Noto Sans Sinhala",
        ta: "Noto Sans Tamil",
        te: "Noto Sans Telugu",

        am: "Noto Sans Ethiopic",
        he: "Noto Sans Hebrew",
        hy: "Noto Sans Armenian",
        ka: "Noto Sans Georgian",
        km: "Noto Sans Khmer",
        lo: "Noto Sans Lao",
        my: "Noto Sans Myanmar",
        th: "Noto Sans Thai",
        ja: "Noto Sans JP",
        ko: "Noto Sans KR",
        zh: "Noto Sans SC",
        "zh-hant": "Noto Sans TC",
        el: "Noto Sans",

        az: "Noto Sans",
        cs: "Noto Sans",
        hr: "Noto Sans",
        hu: "Noto Sans",
        lt: "Noto Sans",
        lv: "Noto Sans",
        pl: "Noto Sans",
        ro: "Noto Sans",
        sk: "Noto Sans",
        sl: "Noto Sans",
        tr: "Noto Sans",
        vi: "Noto Sans"
    };

    const RTL_LANGUAGES = new Set([
        "ar", "fa", "he", "ur", "ps", "sd", "ug", "yi", "dv"
    ]);

    const DEFAULT_SETTINGS = {
        style: "gradient",
        theme: "dark",
        position: "top",
        margin: 0.05,
        maxWidth: 0.90,
        maxHeight: 0.42,
        fontSize: 0,
        opacity: 240,
        offsetX: 0,
        offsetY: 0,
        shadow: true,
        accent: "#ffb020",
        fontFamily: "auto",
        format: "png",
        quality: 0.95,
        edits: {
            brightness: 100,
            contrast: 100,
            saturation: 100,
            blur: 0,
            rotation: 0,
            flipH: false,
            flipV: false,
            background: "#ffffff"
        }
    };

    // ------------------------------------------------------------------
    // State
    // ------------------------------------------------------------------

    const state = {
        images: [],
        activeImageId: null,
        translations: [],
        activeTranslationId: null,
        settings: cloneSettings(DEFAULT_SETTINGS),
        results: [],
        generating: false,
        previewToken: 0,
        idSeq: 0
    };

    let previewRaf = 0;
    let toastTimer = 0;
    let dragDepth = 0;

    // ------------------------------------------------------------------
    // DOM references
    // ------------------------------------------------------------------

    const $ = (id) => document.getElementById(id);

    const els = {
        translationList: $("translationList"),
        translationCount: $("translationCount"),
        addTranslationBtn: $("addTranslationBtn"),
        bulkTranslations: $("bulkTranslations"),
        importBulkBtn: $("importBulkBtn"),
        translationFile: $("translationFile"),
        clearTranslationsBtn: $("clearTranslationsBtn"),

        imageList: $("imageList"),
        imageCount: $("imageCount"),
        imageDropzone: $("imageDropzone"),
        imageInput: $("imageInput"),
        addImagesBtn: $("addImagesBtn"),
        clearImagesBtn: $("clearImagesBtn"),

        styleSelect: $("styleSelect"),
        themeSelect: $("themeSelect"),
        positionSelect: $("positionSelect"),
        accentInput: $("accentInput"),
        fontSelect: $("fontSelect"),
        previewTranslationSelect: $("previewTranslationSelect"),
        advancedToggle: $("advancedToggle"),
        advancedPanel: $("advancedPanel"),

        marginInput: $("marginInput"),
        marginOut: $("marginOut"),
        maxWidthInput: $("maxWidthInput"),
        maxWidthOut: $("maxWidthOut"),
        maxHeightInput: $("maxHeightInput"),
        maxHeightOut: $("maxHeightOut"),
        fontSizeInput: $("fontSizeInput"),
        fontSizeOut: $("fontSizeOut"),
        opacityInput: $("opacityInput"),
        opacityOut: $("opacityOut"),
        offsetXInput: $("offsetXInput"),
        offsetXOut: $("offsetXOut"),
        offsetYInput: $("offsetYInput"),
        offsetYOut: $("offsetYOut"),
        shadowInput: $("shadowInput"),

        brightnessInput: $("brightnessInput"),
        brightnessOut: $("brightnessOut"),
        contrastInput: $("contrastInput"),
        contrastOut: $("contrastOut"),
        saturationInput: $("saturationInput"),
        saturationOut: $("saturationOut"),
        blurInput: $("blurInput"),
        blurOut: $("blurOut"),
        backgroundInput: $("backgroundInput"),
        formatSelect: $("formatSelect"),

        rotateBtn: $("rotateBtn"),
        flipHBtn: $("flipHBtn"),
        flipVBtn: $("flipVBtn"),
        resetEditsBtn: $("resetEditsBtn"),
        resetAllBtn: $("resetAllBtn"),

        previewMeta: $("previewMeta"),
        batchSummary: $("batchSummary"),
        previewStage: $("previewStage"),
        previewCanvas: $("previewCanvas"),
        emptyState: $("emptyState"),
        emptyAddBtn: $("emptyAddBtn"),
        useExampleBtn: $("useExampleBtn"),
        previewHint: $("previewHint"),
        dropOverlay: $("dropOverlay"),

        downloadCurrentBtn: $("downloadCurrentBtn"),
        generateBtn: $("generateBtn"),

        resultsSection: $("resultsSection"),
        resultsSummary: $("resultsSummary"),
        resultsGrid: $("resultsGrid"),
        downloadZipBtn: $("downloadZipBtn"),
        clearResultsBtn: $("clearResultsBtn"),
        progressWrap: $("progressWrap"),
        progressTrack: $("progressTrack"),
        progressBar: $("progressBar"),
        progressText: $("progressText"),

        toast: $("toast")
    };

    // ------------------------------------------------------------------
    // Small utilities
    // ------------------------------------------------------------------

    function nextId(prefix) {
        state.idSeq += 1;
        return prefix + "-" + state.idSeq;
    }

    function cloneSettings(settings) {
        return JSON.parse(JSON.stringify(settings));
    }

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    function fileStem(name) {
        const value = String(name || "").trim();
        const dot = value.lastIndexOf(".");
        if (dot > 0) return value.slice(0, dot);
        return value || "image";
    }

    function languageSlug(value) {
        const normalized = String(value || "")
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^\x00-\x7F]/g, "");
        const slug = normalized
            .replace(/[^a-zA-Z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .toLowerCase();
        return slug || "translation";
    }

    function imageSlug(value) {
        const normalized = String(value || "")
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^\x00-\x7F]/g, "");
        const slug = normalized
            .replace(/[^a-zA-Z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .toLowerCase();
        return slug || "image";
    }

    function uniqueName(base, extension, used) {
        let candidate = base + "." + extension;
        let counter = 0;
        while (used.has(candidate)) {
            counter += 1;
            candidate = base + counter + "." + extension;
        }
        used.add(candidate);
        return candidate;
    }

    function timestampForFile() {
        const now = new Date();
        const pad = (n) => String(n).padStart(2, "0");
        return now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) +
            "-" + pad(now.getHours()) + pad(now.getMinutes());
    }

    function showToast(message, type) {
        if (!els.toast) return;
        window.clearTimeout(toastTimer);
        els.toast.textContent = message;
        els.toast.className = "toast is-visible" + (type ? " is-" + type : "");
        toastTimer = window.setTimeout(function () {
            els.toast.className = "toast";
        }, 3600);
    }

    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = filename;
        anchor.rel = "noopener";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(function () {
            URL.revokeObjectURL(url);
        }, 1600);
    }

    function escapeRegExp(value) {
        return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    // ------------------------------------------------------------------
    // Color helpers
    // ------------------------------------------------------------------

    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = 1;
    colorCanvas.height = 1;
    const colorCtx = colorCanvas.getContext("2d", { willReadFrequently: true });
    const colorCache = new Map();

    function parseColor(value) {
        const key = String(value || "").trim().toLowerCase();
        if (colorCache.has(key)) return colorCache.get(key);

        colorCtx.fillStyle = "#000000";
        colorCtx.fillStyle = key;
        colorCtx.fillRect(0, 0, 1, 1);
        const data = colorCtx.getImageData(0, 0, 1, 1).data;
        const rgb = [data[0], data[1], data[2]];
        colorCache.set(key, rgb);
        return rgb;
    }

    function rgbCss(rgb, alpha) {
        const a = typeof alpha === "number" ? alpha : 1;
        return "rgba(" + rgb[0] + ", " + rgb[1] + ", " + rgb[2] + ", " + a + ")";
    }

    function luminance(color) {
        function channel(value) {
            const v = clamp(value, 0, 255) / 255;
            return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        }
        return 0.2126 * channel(color[0]) +
            0.7152 * channel(color[1]) +
            0.0722 * channel(color[2]);
    }

    function resolveTheme(style, mode, bgLuminance, accent, opacity) {
        let panel;
        let text;

        if (mode === "auto") {
            const bright = bgLuminance >= 0.45;
            panel = bright ? [18, 18, 22] : [255, 255, 255];
            text = bright ? [255, 255, 255] : [18, 18, 22];
        } else if (mode === "dark") {
            panel = [18, 18, 22];
            text = [255, 255, 255];
        } else if (mode === "light") {
            panel = [255, 255, 255];
            text = [18, 18, 22];
        } else if (mode === "glass") {
            panel = bgLuminance < 0.5 ? [255, 255, 255] : [20, 20, 25];
            text = bgLuminance < 0.5 ? [255, 255, 255] : [18, 18, 22];
        } else {
            panel = accent;
            text = luminance(accent) >= 0.45 ? [18, 18, 22] : [255, 255, 255];
        }

        if (style === "marker") {
            panel = accent;
            text = luminance(accent) >= 0.45 ? [18, 18, 22] : [255, 255, 255];
        }

        const border = luminance(panel) < 0.5
            ? [255, 255, 255, 50]
            : [0, 0, 0, 35];

        return {
            panel: panel,
            text: text,
            border: border,
            alpha: clamp(Math.round(opacity), 0, 255)
        };
    }

    // ------------------------------------------------------------------
    // Fonts
    // ------------------------------------------------------------------

    function resolveFontFamily(language, override) {
        if (override && override !== "auto") return override;

        const key = String(language || "")
            .trim()
            .toLowerCase()
            .replace(/_/g, "-");

        if (SCRIPT_FONTS[key]) return SCRIPT_FONTS[key];

        const base = key.split("-")[0];
        if (base === "zh") {
            const traditional = /hant|tw|hk|mo/.test(key);
            return traditional ? "Noto Sans TC" : "Noto Sans SC";
        }

        return SCRIPT_FONTS[base] || DEFAULT_FONT;
    }

    function isRtl(language) {
        const key = String(language || "")
            .trim()
            .toLowerCase()
            .replace(/_/g, "-");
        return RTL_LANGUAGES.has(key) || RTL_LANGUAGES.has(key.split("-")[0]);
    }

    function fontStack(family) {
        if (family === DEFAULT_FONT || family === "Google Sans") {
            return '"Google Sans", "Inter", "Noto Sans", system-ui, sans-serif';
        }
        return '"' + family + '", "Noto Sans", "Inter", system-ui, sans-serif';
    }

    function fontString(size, family) {
        return "700 " + size + "px " + fontStack(family);
    }

    const fontPromises = new Map();

    async function ensureFont(family, text) {
        if (!document.fonts || !document.fonts.load) return;

        const sample = (text && String(text).trim())
            ? String(text).slice(0, 180)
            : "Aa";
        const key = family + "||" + sample;

        if (!fontPromises.has(key)) {
            const spec = '700 24px "' + family + '"';
            const promise = document.fonts.load(spec, sample).catch(function () {
                return null;
            });
            fontPromises.set(key, promise);
        }

        await Promise.race([
            fontPromises.get(key),
            delay(FONT_LOAD_TIMEOUT)
        ]);
    }

    // ------------------------------------------------------------------
    // Canvas text measurement & layout (port of the Python layout engine)
    // ------------------------------------------------------------------

    const measureCanvas = document.createElement("canvas");
    measureCanvas.width = 8;
    measureCanvas.height = 8;
    const measureCtx = measureCanvas.getContext("2d");

    function measureWidth(text) {
        return measureCtx.measureText(text).width;
    }

    function breakLongWord(word, maxWidth) {
        const chars = Array.from(word);
        const parts = [];
        let current = "";

        for (let i = 0; i < chars.length; i += 1) {
            const candidate = current + chars[i];
            if (current && measureWidth(candidate) > maxWidth) {
                parts.push(current);
                current = chars[i];
            } else {
                current = candidate;
            }
        }

        if (current) parts.push(current);
        return parts.length ? parts : [""];
    }

    function wrapText(text, maxWidth) {
        const normalized = String(text || "").replace(/\r\n?/g, "\n");
        const stripped = normalized.replace(/^\n+/, "").replace(/\n+$/, "");
        const paragraphs = stripped.split("\n");
        const hardBreaks = paragraphs.length > 1;
        const lines = [];

        paragraphs.forEach(function (paragraph) {
            const words = paragraph.trim().split(/\s+/).filter(Boolean);

            if (!words.length) {
                lines.push({ text: "", width: 0 });
                return;
            }

            if (hardBreaks) {
                const content = words.join(" ");
                lines.push({ text: content, width: measureWidth(content) });
                return;
            }

            let current = "";
            words.forEach(function (word) {
                const candidate = current ? current + " " + word : word;

                if (measureWidth(candidate) <= maxWidth) {
                    current = candidate;
                    return;
                }

                if (current) {
                    lines.push({ text: current, width: measureWidth(current) });
                }

                if (measureWidth(word) > maxWidth) {
                    const broken = breakLongWord(word, maxWidth);
                    for (let i = 0; i < broken.length - 1; i += 1) {
                        lines.push({ text: broken[i], width: measureWidth(broken[i]) });
                    }
                    current = broken[broken.length - 1] || "";
                } else {
                    current = word;
                }
            });

            if (current) {
                lines.push({ text: current, width: measureWidth(current) });
            }
        });

        return lines.length ? lines : [{ text: "", width: 0 }];
    }

    function measureLayout(text, fontStr, size, maxWidth, lineSpacing, padXRatio, padYRatio, minPad) {
        measureCtx.font = fontStr;
        const lines = wrapText(text, maxWidth);

        const metrics = measureCtx.measureText("Hg");
        let rawAscent = metrics.fontBoundingBoxAscent;
        let rawDescent = metrics.fontBoundingBoxDescent;

        if (!Number.isFinite(rawAscent) || rawAscent <= 0) {
            rawAscent = size * 0.8;
        }
        if (!Number.isFinite(rawDescent) || rawDescent < 0) {
            rawDescent = size * 0.2;
        }

        const ascent = Math.max(1, Math.round(rawAscent));
        const descent = Math.max(0, Math.round(rawDescent));
        const lineHeight = Math.max(1, ascent + descent);
        const lineGap = Math.max(minPad, Math.round(lineHeight * lineSpacing));
        const textHeight = lines.length * lineHeight +
            Math.max(0, lines.length - 1) * lineGap;
        const padX = Math.max(minPad, Math.round(size * padXRatio));
        const padY = Math.max(minPad, Math.round(size * padYRatio));
        const maxLineWidth = lines.reduce(function (max, line) {
            return Math.max(max, line.width);
        }, 0);

        return {
            fontStr: fontStr,
            size: size,
            lines: lines,
            lineHeight: lineHeight,
            lineGap: lineGap,
            textHeight: textHeight,
            padX: padX,
            padY: padY,
            boxWidth: Math.ceil(maxLineWidth) + 2 * padX,
            boxHeight: Math.ceil(textHeight) + 2 * padY,
            ascent: ascent,
            descent: descent
        };
    }

    function fitLayout(text, family, language, maxSize, maxWidth, maxHeight, lineSpacing, style, scale) {
        const padXRatio = style === "marker" ? 0.35 : 0.55;
        const padYRatio = style === "marker" ? 0.12 : 0.35;
        const minPad = Math.max(1, Math.round(4 * scale));
        const minSize = Math.max(4, Math.round(10 * scale));
        const startSize = Math.max(minSize, Math.round(maxSize));

        for (let size = startSize; size >= minSize; size -= 1) {
            const fontStr = fontString(size, family);
            const layout = measureLayout(
                text,
                fontStr,
                size,
                maxWidth,
                lineSpacing,
                padXRatio,
                padYRatio,
                minPad
            );

            if (layout.boxWidth <= maxWidth && layout.boxHeight <= maxHeight) {
                return layout;
            }
        }

        return measureLayout(
            text,
            fontString(minSize, family),
            minSize,
            maxWidth,
            lineSpacing,
            padXRatio,
            padYRatio,
            minPad
        );
    }

    function placeBadge(layout, width, height, anchorName, margin, offsetX, offsetY) {
        const anchor = ANCHORS[anchorName] || ANCHORS.top;
        const vertical = anchor[0];
        const horizontal = anchor[1];

        let x;
        let y;

        if (horizontal === "left") {
            x = margin;
        } else if (horizontal === "right") {
            x = width - margin - layout.boxWidth;
        } else {
            x = Math.floor((width - layout.boxWidth) / 2);
        }

        if (vertical === "top") {
            y = margin;
        } else if (vertical === "bottom") {
            y = height - margin - layout.boxHeight;
        } else {
            y = Math.floor((height - layout.boxHeight) / 2);
        }

        x = Math.max(0, Math.min(x + Math.round(offsetX), width - layout.boxWidth));
        y = Math.max(0, Math.min(y + Math.round(offsetY), height - layout.boxHeight));

        return { x: x, y: y };
    }

    // ------------------------------------------------------------------
    // Rendering
    // ------------------------------------------------------------------

    const luminanceCanvas = document.createElement("canvas");
    luminanceCanvas.width = 24;
    luminanceCanvas.height = 24;
    const luminanceCtx = luminanceCanvas.getContext("2d", { willReadFrequently: true });

    function regionLuminance(sourceCanvas, x, y, width, height) {
        const sx = clamp(Math.floor(x), 0, sourceCanvas.width);
        const sy = clamp(Math.floor(y), 0, sourceCanvas.height);
        const sw = clamp(Math.floor(width), 0, sourceCanvas.width - sx);
        const sh = clamp(Math.floor(height), 0, sourceCanvas.height - sy);

        if (sw <= 0 || sh <= 0) return 0.5;

        luminanceCtx.clearRect(0, 0, 24, 24);
        luminanceCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, 24, 24);

        const data = luminanceCtx.getImageData(0, 0, 24, 24).data;
        let r = 0;
        let g = 0;
        let b = 0;
        const count = data.length / 4;

        for (let i = 0; i < data.length; i += 4) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
        }

        return luminance([r / count, g / count, b / count]);
    }

    function rotatedSize(width, height, rotation) {
        const normalized = ((rotation % 360) + 360) % 360;
        if (normalized === 90 || normalized === 270) {
            return [height, width];
        }
        return [width, height];
    }

    function drawBaseImage(ctx, image, width, height, edits, scale) {
        ctx.save();
        ctx.fillStyle = edits.background || "#ffffff";
        ctx.fillRect(0, 0, width, height);

        const filters = [];
        if (edits.brightness !== 100) filters.push("brightness(" + edits.brightness + "%)");
        if (edits.contrast !== 100) filters.push("contrast(" + edits.contrast + "%)");
        if (edits.saturation !== 100) filters.push("saturate(" + edits.saturation + "%)");
        if (edits.blur > 0) filters.push("blur(" + (edits.blur * scale).toFixed(2) + "px)");
        if (filters.length) ctx.filter = filters.join(" ");

        const sourceWidth = image.width * scale;
        const sourceHeight = image.height * scale;

        ctx.translate(width / 2, height / 2);
        ctx.rotate((edits.rotation * Math.PI) / 180);
        ctx.scale(edits.flipH ? -1 : 1, edits.flipV ? -1 : 1);
        ctx.drawImage(image.source, -sourceWidth / 2, -sourceHeight / 2, sourceWidth, sourceHeight);
        ctx.restore();
    }

    function roundedRect(ctx, x, y, width, height, radius) {
        const r = clamp(radius, 0, Math.min(width, height) / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + width - r, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + r);
        ctx.lineTo(x + width, y + height - r);
        ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
        ctx.lineTo(x + r, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function drawGlassBlur(ctx, canvas, x, y, width, height, scale) {
        const blurRadius = Math.max(2, Math.round(18 * scale));
        const pad = blurRadius * 2;
        const sx = Math.max(0, x - pad);
        const sy = Math.max(0, y - pad);
        const sw = Math.min(canvas.width - sx, width + pad * 2);
        const sh = Math.min(canvas.height - sy, height + pad * 2);

        if (sw <= 0 || sh <= 0) return;

        const temp = document.createElement("canvas");
        temp.width = sw;
        temp.height = sh;
        const tempCtx = temp.getContext("2d");

        if ("filter" in tempCtx) {
            tempCtx.filter = "blur(" + blurRadius + "px)";
        }
        tempCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);

        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, width, height);
        ctx.clip();
        ctx.drawImage(temp, sx, sy);
        ctx.restore();
    }

    function drawOverlay(ctx, canvas, layout, position, theme, settings, language, scale) {
        const style = settings.style;
        const x = position.x;
        const y = position.y;
        const boxWidth = layout.boxWidth;
        const boxHeight = layout.boxHeight;

        // Gradient preset: soft fade from the nearest edge.
        if (style === "gradient") {
            const gradientHeight = Math.max(1, Math.round(canvas.height * 0.45));
            const isTop = y < canvas.height / 2;
            const startY = isTop ? 0 : canvas.height - gradientHeight;
            const gradient = ctx.createLinearGradient(0, startY, 0, startY + gradientHeight);

            if (isTop) {
                gradient.addColorStop(0, rgbCss(theme.panel, 210 / 255));
                gradient.addColorStop(1, rgbCss(theme.panel, 0));
            } else {
                gradient.addColorStop(0, rgbCss(theme.panel, 0));
                gradient.addColorStop(1, rgbCss(theme.panel, 210 / 255));
            }

            ctx.fillStyle = gradient;
            ctx.fillRect(0, startY, canvas.width, gradientHeight);
        }

        // Glassmorphism: blur the area behind the badge.
        if (style === "glass") {
            drawGlassBlur(ctx, canvas, x, y, boxWidth, boxHeight, scale);
        }

        const radius = style === "pill"
            ? boxHeight / 2
            : Math.min(Math.round(layout.size * 0.35), boxHeight / 2);

        // Panel + shadow for card / pill / glass.
        if (style === "card" || style === "pill" || style === "glass") {
            const fillAlpha = style === "glass" ? 140 / 255 : theme.alpha / 255;

            if (settings.shadow) {
                ctx.save();
                ctx.shadowColor = "rgba(0, 0, 0, 0.43)";
                ctx.shadowBlur = Math.max(4, Math.round(layout.size * 0.15));
                ctx.shadowOffsetY = Math.max(3, Math.round(layout.size * 0.08));
                ctx.fillStyle = rgbCss(theme.panel, fillAlpha);
                roundedRect(ctx, x, y, boxWidth, boxHeight, radius);
                ctx.fill();
                ctx.restore();
            } else {
                ctx.fillStyle = rgbCss(theme.panel, fillAlpha);
                roundedRect(ctx, x, y, boxWidth, boxHeight, radius);
                ctx.fill();
            }

            ctx.strokeStyle = rgbCss(theme.border, theme.border[3] / 255);
            ctx.lineWidth = Math.max(1, Math.round(layout.size * 0.02));
            roundedRect(ctx, x, y, boxWidth, boxHeight, radius);
            ctx.stroke();
        }

        // Text lines.
        ctx.save();
        ctx.font = layout.fontStr;
        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic";
        ctx.direction = isRtl(language) ? "rtl" : "ltr";
        ctx.fillStyle = rgbCss(theme.text, 1);

        const centerX = x + boxWidth / 2;
        const blockTop = y + (boxHeight - layout.textHeight) / 2;
        const strokeWidth = Math.max(2 * scale, Math.round(layout.size * 0.08));

        layout.lines.forEach(function (line, index) {
            if (!line.text) return;

            const lineY = blockTop +
                index * (layout.lineHeight + layout.lineGap) +
                layout.ascent;

            if (style === "outline") {
                ctx.lineWidth = strokeWidth * 2;
                ctx.lineJoin = "round";
                ctx.miterLimit = 2;
                ctx.strokeStyle = "#000000";
                ctx.strokeText(line.text, centerX, lineY);
            }

            ctx.fillText(line.text, centerX, lineY);
        });

        ctx.restore();
    }

    function renderComposite(image, text, language, settings, scale) {
        const normalizedRotation = ((settings.edits.rotation % 360) + 360) % 360;
        const baseWidth = Math.max(1, Math.round(image.width * scale));
        const baseHeight = Math.max(1, Math.round(image.height * scale));
        const dimensions = rotatedSize(baseWidth, baseHeight, normalizedRotation);
        const width = dimensions[0];
        const height = dimensions[1];

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");

        drawBaseImage(ctx, image, width, height, settings.edits, scale);

        const cleanText = String(text || "");
        if (!cleanText.trim()) {
            return {
                canvas: canvas,
                layout: null,
                position: null,
                theme: null,
                width: width,
                height: height
            };
        }

        const family = resolveFontFamily(language, settings.fontFamily);
        const margin = Math.round(settings.margin * Math.min(width, height));
        const maxWidth = Math.min(
            width - 2 * margin,
            Math.round(width * settings.maxWidth)
        );
        const maxHeight = Math.round(height * settings.maxHeight);
        const autoMaxSize = Math.max(
            18 * scale,
            Math.round(Math.min(width, height) * 0.12)
        );
        const maxSize = settings.fontSize > 0
            ? Math.round(settings.fontSize * scale)
            : autoMaxSize;

        const layout = fitLayout(
            cleanText,
            family,
            language,
            maxSize,
            maxWidth,
            maxHeight,
            0.14,
            settings.style,
            scale
        );

        const position = placeBadge(
            layout,
            width,
            height,
            settings.position,
            margin,
            settings.offsetX * scale,
            settings.offsetY * scale
        );

        const backgroundLuminance = regionLuminance(
            canvas,
            position.x,
            position.y,
            layout.boxWidth,
            layout.boxHeight
        );

        const theme = resolveTheme(
            settings.style,
            settings.theme,
            backgroundLuminance,
            parseColor(settings.accent),
            settings.opacity
        );

        drawOverlay(
            ctx,
            canvas,
            layout,
            position,
            theme,
            settings,
            language,
            scale
        );

        return {
            canvas: canvas,
            layout: layout,
            position: position,
            theme: theme,
            width: width,
            height: height
        };
    }

    function canvasToBlob(canvas, format, quality) {
        const mime = format === "jpg"
            ? "image/jpeg"
            : format === "webp"
                ? "image/webp"
                : "image/png";

        return new Promise(function (resolve, reject) {
            canvas.toBlob(function (blob) {
                if (blob) {
                    const actual = blob.type === "image/jpeg"
                        ? "jpg"
                        : blob.type === "image/webp"
                            ? "webp"
                            : "png";
                    resolve({ blob: blob, format: actual });
                    return;
                }

                if (format !== "png") {
                    canvas.toBlob(function (fallback) {
                        if (fallback) {
                            resolve({ blob: fallback, format: "png" });
                        } else {
                            reject(new Error("Não foi possível exportar a imagem."));
                        }
                    }, "image/png");
                    return;
                }

                reject(new Error("Não foi possível exportar a imagem."));
            }, mime, quality);
        });
    }

    function makeThumbnail(canvas, maxSide) {
        const scale = Math.min(1, maxSide / Math.max(canvas.width, canvas.height));
        const width = Math.max(1, Math.round(canvas.width * scale));
        const height = Math.max(1, Math.round(canvas.height * scale));
        const thumb = document.createElement("canvas");
        thumb.width = width;
        thumb.height = height;
        const ctx = thumb.getContext("2d");
        ctx.drawImage(canvas, 0, 0, width, height);
        return thumb.toDataURL("image/jpeg", 0.72);
    }

    // ------------------------------------------------------------------
    // Minimal store-only ZIP writer (no external dependencies)
    // ------------------------------------------------------------------

    const CRC_TABLE = (function () {
        const table = new Uint32Array(256);
        for (let n = 0; n < 256; n += 1) {
            let c = n;
            for (let k = 0; k < 8; k += 1) {
                c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            }
            table[n] = c >>> 0;
        }
        return table;
    })();

    function crc32(bytes) {
        let c = 0xFFFFFFFF;
        for (let i = 0; i < bytes.length; i += 1) {
            c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
        }
        return (c ^ 0xFFFFFFFF) >>> 0;
    }

    function dosDateTime(date) {
        const year = Math.max(1980, date.getFullYear());
        const time = (date.getHours() << 11) |
            (date.getMinutes() << 5) |
            Math.floor(date.getSeconds() / 2);
        const day = ((year - 1980) << 9) |
            ((date.getMonth() + 1) << 5) |
            date.getDate();
        return { time: time, date: day };
    }

    function createZip(entries) {
        const encoder = new TextEncoder();
        const localParts = [];
        const centralParts = [];
        const stamp = dosDateTime(new Date());
        let offset = 0;

        entries.forEach(function (entry) {
            const nameBytes = encoder.encode(entry.name);
            const data = entry.data;
            const crc = crc32(data);

            const local = new Uint8Array(30 + nameBytes.length);
            const localView = new DataView(local.buffer);
            localView.setUint32(0, 0x04034B50, true);
            localView.setUint16(4, 20, true);
            localView.setUint16(6, 0x0800, true);
            localView.setUint16(8, 0, true);
            localView.setUint16(10, stamp.time, true);
            localView.setUint16(12, stamp.date, true);
            localView.setUint32(14, crc, true);
            localView.setUint32(18, data.length, true);
            localView.setUint32(22, data.length, true);
            localView.setUint16(26, nameBytes.length, true);
            localView.setUint16(28, 0, true);
            local.set(nameBytes, 30);

            localParts.push(local, data);

            const central = new Uint8Array(46 + nameBytes.length);
            const centralView = new DataView(central.buffer);
            centralView.setUint32(0, 0x02014B50, true);
            centralView.setUint16(4, 20, true);
            centralView.setUint16(6, 20, true);
            centralView.setUint16(8, 0x0800, true);
            centralView.setUint16(10, 0, true);
            centralView.setUint16(12, stamp.time, true);
            centralView.setUint16(14, stamp.date, true);
            centralView.setUint32(16, crc, true);
            centralView.setUint32(20, data.length, true);
            centralView.setUint32(24, data.length, true);
            centralView.setUint16(28, nameBytes.length, true);
            centralView.setUint16(30, 0, true);
            centralView.setUint16(32, 0, true);
            centralView.setUint16(34, 0, true);
            centralView.setUint16(36, 0, true);
            centralView.setUint32(38, 0, true);
            centralView.setUint32(42, offset, true);
            central.set(nameBytes, 46);

            centralParts.push(central);
            offset += local.length + data.length;
        });

        const centralSize = centralParts.reduce(function (total, part) {
            return total + part.length;
        }, 0);

        const end = new Uint8Array(22);
        const endView = new DataView(end.buffer);
        endView.setUint32(0, 0x06054B50, true);
        endView.setUint16(4, 0, true);
        endView.setUint16(6, 0, true);
        endView.setUint16(8, entries.length, true);
        endView.setUint16(10, entries.length, true);
        endView.setUint32(12, centralSize, true);
        endView.setUint32(16, offset, true);
        endView.setUint16(20, 0, true);

        return new Blob(localParts.concat(centralParts, [end]), { type: "application/zip" });
    }

    // ------------------------------------------------------------------
    // Translation parsing
    // ------------------------------------------------------------------

    function parseTranslationText(raw) {
        const source = String(raw || "").trim();
        if (!source) return [];

        const entries = [];

        if (source.charAt(0) === "{" || source.charAt(0) === "[") {
            let data;
            try {
                data = JSON.parse(source);
            } catch (error) {
                throw new Error("JSON inválido: " + error.message);
            }

            if (Array.isArray(data)) {
                data.forEach(function (item) {
                    if (!item || typeof item !== "object") return;
                    const lang = item.lang || item.language || item.code;
                    const text = item.text || item.translation;
                    if (typeof lang === "string" && lang.trim() &&
                        typeof text === "string" && text.trim()) {
                        entries.push({ lang: lang.trim(), text: text });
                    }
                });
            } else if (data && typeof data === "object") {
                Object.keys(data).forEach(function (lang) {
                    const text = data[lang];
                    if (typeof text === "string" && text.trim() && lang.trim()) {
                        entries.push({ lang: lang.trim(), text: text });
                    }
                });
            }

            return entries;
        }

        source.split(/\r?\n/).forEach(function (line) {
            const stripped = line.trim();
            if (!stripped || stripped.charAt(0) === "#") return;

            let separatorIndex = -1;
            ["|", "=", "\t"].forEach(function (separator) {
                const index = stripped.indexOf(separator);
                if (index >= 0 && (separatorIndex < 0 || index < separatorIndex)) {
                    separatorIndex = index;
                }
            });

            if (separatorIndex < 0) return;

            const lang = stripped.slice(0, separatorIndex).trim();
            const text = stripped.slice(separatorIndex + 1).trim().replace(/\\n/g, "\n");

            if (lang && text) {
                entries.push({ lang: lang, text: text });
            }
        });

        return entries;
    }

    function validTranslations() {
        return state.translations.filter(function (translation) {
            return String(translation.lang || "").trim() &&
                String(translation.text || "").trim();
        });
    }

    function previewOptionLabel(translation) {
        const lang = String(translation.lang || "").trim() || "sem idioma";
        const text = String(translation.text || "").replace(/\s+/g, " ").trim();
        const short = text.length > 34 ? text.slice(0, 34) + "…" : text;
        return lang + (short ? " — " + short : "");
    }

    // ------------------------------------------------------------------
    // Translation list rendering
    // ------------------------------------------------------------------

    function activeTranslation() {
        return state.translations.find(function (translation) {
            return translation.id === state.activeTranslationId;
        }) || null;
    }

    function activeImage() {
        return state.images.find(function (image) {
            return image.id === state.activeImageId;
        }) || null;
    }

    function setActiveTranslation(id, options) {
        if (!state.translations.some(function (translation) { return translation.id === id; })) {
            return;
        }

        state.activeTranslationId = id;

        Array.prototype.forEach.call(
            els.translationList.querySelectorAll(".translation-item"),
            function (item) {
                item.classList.toggle("is-active", item.dataset.id === id);
            }
        );

        if (els.previewTranslationSelect.value !== id) {
            els.previewTranslationSelect.value = id;
        }

        if (!options || options.render !== false) {
            schedulePreview();
        }
    }

    function syncPreviewSelect() {
        const select = els.previewTranslationSelect;
        const current = state.activeTranslationId;

        select.innerHTML = "";

        if (!state.translations.length) {
            const option = document.createElement("option");
            option.value = "";
            option.textContent = "Nenhuma tradução";
            select.appendChild(option);
            select.disabled = true;
            return;
        }

        select.disabled = false;

        state.translations.forEach(function (translation) {
            const option = document.createElement("option");
            option.value = translation.id;
            option.textContent = previewOptionLabel(translation);
            select.appendChild(option);
        });

        if (state.translations.some(function (translation) { return translation.id === current; })) {
            select.value = current;
        } else {
            state.activeTranslationId = state.translations[0].id;
            select.value = state.activeTranslationId;
        }
    }

    function renderTranslations(focusId) {
        const list = els.translationList;
        list.innerHTML = "";

        if (!state.translations.length) {
            const empty = document.createElement("p");
            empty.className = "hint";
            empty.textContent = "Nenhuma tradução ainda. Adicione uma linha ou cole várias de uma vez.";
            list.appendChild(empty);
        }

        state.translations.forEach(function (translation) {
            const item = document.createElement("div");
            item.className = "translation-item" +
                (translation.id === state.activeTranslationId ? " is-active" : "");
            item.dataset.id = translation.id;
            item.setAttribute("role", "listitem");

            const langInput = document.createElement("input");
            langInput.type = "text";
            langInput.className = "translation-item__lang";
            langInput.value = translation.lang;
            langInput.placeholder = "en";
            langInput.maxLength = 24;
            langInput.setAttribute("aria-label", "Código ou nome do idioma");
            langInput.addEventListener("input", function () {
                translation.lang = langInput.value;
                syncPreviewSelect();
                updateBatchSummary();
                schedulePreview();
            });
            langInput.addEventListener("focus", function () {
                setActiveTranslation(translation.id, { render: false });
            });

            const textInput = document.createElement("textarea");
            textInput.className = "translation-item__text";
            textInput.value = translation.text;
            textInput.rows = 2;
            textInput.placeholder = "Texto do screenshot…";
            textInput.setAttribute("aria-label", "Texto da tradução");
            textInput.addEventListener("input", function () {
                translation.text = textInput.value;
                syncPreviewSelect();
                updateBatchSummary();
                schedulePreview();
            });
            textInput.addEventListener("focus", function () {
                setActiveTranslation(translation.id, { render: false });
            });

            const actions = document.createElement("div");
            actions.className = "translation-item__actions";

            const duplicateBtn = document.createElement("button");
            duplicateBtn.type = "button";
            duplicateBtn.className = "icon-btn";
            duplicateBtn.title = "Duplicar tradução";
            duplicateBtn.setAttribute("aria-label", "Duplicar tradução " + (translation.lang || ""));
            duplicateBtn.textContent = "⧉";
            duplicateBtn.addEventListener("click", function (event) {
                event.stopPropagation();
                duplicateTranslation(translation.id);
            });

            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.className = "icon-btn icon-btn--danger";
            deleteBtn.title = "Remover tradução";
            deleteBtn.setAttribute("aria-label", "Remover tradução " + (translation.lang || ""));
            deleteBtn.textContent = "×";
            deleteBtn.addEventListener("click", function (event) {
                event.stopPropagation();
                removeTranslation(translation.id);
            });

            actions.appendChild(duplicateBtn);
            actions.appendChild(deleteBtn);

            item.appendChild(langInput);
            item.appendChild(textInput);
            item.appendChild(actions);

            item.addEventListener("click", function (event) {
                if (event.target.closest("button")) return;
                setActiveTranslation(translation.id);
            });

            list.appendChild(item);

            if (focusId === translation.id) {
                window.setTimeout(function () {
                    langInput.focus();
                    langInput.select();
                }, 30);
            }
        });

        els.translationCount.textContent = String(state.translations.length);
        syncPreviewSelect();
        updateBatchSummary();
    }

    function addTranslation(lang, text) {
        const translation = {
            id: nextId("tr"),
            lang: lang || "",
            text: text || ""
        };

        state.translations.push(translation);
        state.activeTranslationId = translation.id;
        renderTranslations(translation.id);
        schedulePreview();

        return translation;
    }

    function duplicateTranslation(id) {
        const source = state.translations.find(function (translation) {
            return translation.id === id;
        });
        if (!source) return;

        const copy = {
            id: nextId("tr"),
            lang: source.lang,
            text: source.text
        };

        const index = state.translations.indexOf(source);
        state.translations.splice(index + 1, 0, copy);
        state.activeTranslationId = copy.id;
        renderTranslations();
        schedulePreview();
    }

    function removeTranslation(id) {
        const index = state.translations.findIndex(function (translation) {
            return translation.id === id;
        });
        if (index < 0) return;

        state.translations.splice(index, 1);

        if (state.activeTranslationId === id) {
            const next = state.translations[index] || state.translations[index - 1] || null;
            state.activeTranslationId = next ? next.id : null;
        }

        renderTranslations();
        schedulePreview();
    }

    function importBulkTranslations(raw, options) {
        const entries = parseTranslationText(raw);

        if (!entries.length) {
            throw new Error("Nenhuma tradução válida encontrada. Use LANG=texto, LANG|texto ou JSON.");
        }

        const added = entries.map(function (entry) {
            const translation = {
                id: nextId("tr"),
                lang: entry.lang,
                text: entry.text
            };
            state.translations.push(translation);
            return translation;
        });

        state.activeTranslationId = added[0].id;
        renderTranslations();
        schedulePreview();

        if (!options || options.silent !== true) {
            showToast(added.length + " tradução(ões) adicionada(s).", "success");
        }

        return added.length;
    }

    // ------------------------------------------------------------------
    // Images
    // ------------------------------------------------------------------

    function loadHtmlImage(url) {
        return new Promise(function (resolve, reject) {
            const image = new Image();
            image.onload = function () { resolve(image); };
            image.onerror = function () { reject(new Error("Não foi possível carregar a imagem.")); };
            image.src = url;
        });
    }

    async function loadImageFile(file) {
        let source;
        let width;
        let height;

        try {
            if ("createImageBitmap" in window) {
                try {
                    source = await createImageBitmap(file, { imageOrientation: "from-image" });
                } catch (error) {
                    source = await createImageBitmap(file);
                }
                width = source.width;
                height = source.height;
            } else {
                throw new Error("createImageBitmap indisponível");
            }
        } catch (error) {
            const url = URL.createObjectURL(file);
            try {
                source = await loadHtmlImage(url);
                width = source.naturalWidth || source.width;
                height = source.naturalHeight || source.height;
            } finally {
                URL.revokeObjectURL(url);
            }
        }

        if (!width || !height) {
            throw new Error("Imagem sem dimensões válidas.");
        }

        return {
            id: nextId("img"),
            name: file.name || "imagem",
            source: source,
            width: width,
            height: height,
            thumbUrl: URL.createObjectURL(file),
            isDemo: false
        };
    }

    function isImageFile(file) {
        if (!file) return false;
        if (file.type && file.type.indexOf("image/") === 0) return true;
        return /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name || "");
    }

    function removeDemoImageIfNeeded() {
        if (state.images.length === 1 && state.images[0].isDemo) {
            const demo = state.images[0];
            state.images = [];
            if (demo.thumbUrl && demo.thumbUrl.indexOf("blob:") === 0) {
                URL.revokeObjectURL(demo.thumbUrl);
            }
        }
    }

    async function addImageFiles(fileList) {
        const files = Array.from(fileList || []).filter(isImageFile);

        if (!files.length) {
            showToast("Nenhuma imagem válida encontrada.", "danger");
            return;
        }

        removeDemoImageIfNeeded();

        const loaded = [];
        const failed = [];

        for (const file of files) {
            try {
                const image = await loadImageFile(file);
                loaded.push(image);
            } catch (error) {
                failed.push(file.name || "imagem");
            }
        }

        if (!loaded.length) {
            showToast("Não foi possível carregar as imagens selecionadas.", "danger");
            return;
        }

        state.images = state.images.concat(loaded);
        state.activeImageId = loaded[0].id;
        renderImages();
        schedulePreview();

        if (failed.length) {
            showToast(loaded.length + " imagem(ns) adicionada(s). " + failed.length + " falharam.", "danger");
        } else {
            showToast(loaded.length + " imagem(ns) adicionada(s).", "success");
        }
    }

    async function loadDemoImage(notify) {
        if (state.images.length) {
            if (notify) showToast("Remova as imagens atuais para usar o exemplo.", "danger");
            return;
        }

        let source;
        let width;
        let height;

        try {
            const response = await fetch(DEMO_IMAGE_URL, { cache: "force-cache" });
            if (!response.ok) throw new Error("Falha ao buscar exemplo.");
            const blob = await response.blob();
            source = await createImageBitmap(blob);
            width = source.width;
            height = source.height;
        } catch (error) {
            try {
                source = await loadHtmlImage(DEMO_IMAGE_URL);
                width = source.naturalWidth || source.width;
                height = source.naturalHeight || source.height;
            } catch (fallbackError) {
                if (notify) showToast("Não foi possível carregar a imagem de exemplo.", "danger");
                return;
            }
        }

        if (state.images.length) return;

        const demo = {
            id: nextId("img"),
            name: "screenshotGen.png",
            source: source,
            width: width,
            height: height,
            thumbUrl: DEMO_IMAGE_URL,
            isDemo: true
        };

        state.images.push(demo);
        state.activeImageId = demo.id;
        renderImages();
        schedulePreview();

        if (notify) showToast("Imagem de exemplo carregada.", "success");
    }

    function setActiveImage(id) {
        if (!state.images.some(function (image) { return image.id === id; })) return;
        state.activeImageId = id;

        Array.prototype.forEach.call(
            els.imageList.querySelectorAll(".image-item"),
            function (item) {
                item.classList.toggle("is-active", item.dataset.id === id);
            }
        );

        schedulePreview();
    }

    function removeImage(id) {
        const index = state.images.findIndex(function (image) { return image.id === id; });
        if (index < 0) return;

        const image = state.images[index];
        if (image.thumbUrl && image.thumbUrl.indexOf("blob:") === 0) {
            URL.revokeObjectURL(image.thumbUrl);
        }

        state.images.splice(index, 1);

        if (state.activeImageId === id) {
            const next = state.images[index] || state.images[index - 1] || null;
            state.activeImageId = next ? next.id : null;
        }

        renderImages();
        schedulePreview();
    }

    function renderImages() {
        const list = els.imageList;
        list.innerHTML = "";

        if (!state.images.length) {
            const empty = document.createElement("p");
            empty.className = "hint";
            empty.textContent = "Nenhuma imagem ainda. Adicione um screenshot para começar.";
            list.appendChild(empty);
        }

        state.images.forEach(function (image) {
            const item = document.createElement("div");
            item.className = "image-item" + (image.id === state.activeImageId ? " is-active" : "");
            item.dataset.id = image.id;
            item.setAttribute("role", "listitem");
            item.tabIndex = 0;

            const thumb = document.createElement("img");
            thumb.className = "image-item__thumb";
            thumb.src = image.thumbUrl;
            thumb.alt = "";
            thumb.loading = "lazy";

            const info = document.createElement("div");
            info.className = "image-item__info";

            const name = document.createElement("span");
            name.className = "image-item__name";
            name.textContent = image.name;

            if (image.isDemo) {
                const badge = document.createElement("span");
                badge.className = "image-item__badge";
                badge.textContent = "exemplo";
                name.appendChild(badge);
            }

            const meta = document.createElement("span");
            meta.className = "image-item__meta";
            meta.textContent = image.width + " × " + image.height + " px";

            info.appendChild(name);
            info.appendChild(meta);

            const removeBtn = document.createElement("button");
            removeBtn.type = "button";
            removeBtn.className = "icon-btn icon-btn--danger";
            removeBtn.title = "Remover imagem";
            removeBtn.setAttribute("aria-label", "Remover imagem " + image.name);
            removeBtn.textContent = "×";
            removeBtn.addEventListener("click", function (event) {
                event.stopPropagation();
                removeImage(image.id);
            });

            item.appendChild(thumb);
            item.appendChild(info);
            item.appendChild(removeBtn);

            item.addEventListener("click", function (event) {
                if (event.target.closest("button")) return;
                setActiveImage(image.id);
            });
            item.addEventListener("keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setActiveImage(image.id);
                }
            });

            list.appendChild(item);
        });

        els.imageCount.textContent = String(state.images.length);
        updateEmptyState();
        updateBatchSummary();
    }

    function updateEmptyState() {
        const hasImages = state.images.length > 0;
        els.emptyState.hidden = hasImages;
        els.previewCanvas.hidden = !hasImages;
    }

    // ------------------------------------------------------------------
    // Preview
    // ------------------------------------------------------------------

    function schedulePreview() {
        if (previewRaf) cancelAnimationFrame(previewRaf);
        previewRaf = requestAnimationFrame(function () {
            previewRaf = 0;
            renderPreview();
        });
    }

    async function renderPreview() {
        const token = ++state.previewToken;
        const image = activeImage();
        const translation = activeTranslation();

        if (!image) {
            updateEmptyState();
            els.previewMeta.textContent = "Nenhuma imagem selecionada";
            els.previewHint.textContent = "";
            updateActionStates();
            return;
        }

        updateEmptyState();

        if (translation && String(translation.text || "").trim()) {
            const family = resolveFontFamily(translation.lang, state.settings.fontFamily);
            await ensureFont(family, translation.text);
            if (token !== state.previewToken) return;
        }

        try {
            const scale = Math.min(1, PREVIEW_MAX_SIDE / Math.max(image.width, image.height));
            const result = renderComposite(
                image,
                translation ? translation.text : "",
                translation ? translation.lang : "en",
                state.settings,
                scale
            );

            if (token !== state.previewToken) return;

            const canvas = els.previewCanvas;
            canvas.width = result.width;
            canvas.height = result.height;
            const ctx = canvas.getContext("2d");
            ctx.clearRect(0, 0, result.width, result.height);
            ctx.drawImage(result.canvas, 0, 0);

            const langLabel = translation
                ? (String(translation.lang || "").trim() || "sem idioma")
                : "sem texto";
            const sizeLabel = result.layout
                ? Math.round(result.layout.size / scale) + "px"
                : "—";

            els.previewMeta.textContent = image.name + " • " +
                image.width + "×" + image.height + " • " +
                langLabel + " • fonte " + sizeLabel;

            if (!translation) {
                els.previewHint.textContent = "Adicione uma tradução para visualizar o texto sobre a imagem.";
            } else if (!String(translation.text || "").trim()) {
                els.previewHint.textContent = "Esta tradução está vazia. Digite um texto para ver o overlay.";
            } else if (result.layout) {
                const lines = result.layout.lines.filter(function (line) { return line.text; }).length;
                els.previewHint.textContent = "Prévia ao vivo • " + lines +
                    " linha(s) • o lote final será gerado na resolução original (" +
                    image.width + "×" + image.height + ").";
            }

            updateActionStates();
        } catch (error) {
            console.error(error);
            els.previewHint.textContent = "Não foi possível renderizar a prévia: " + error.message;
        }
    }

    async function downloadCurrentImage() {
        const image = activeImage();
        const translation = activeTranslation();

        if (!image || !translation || !String(translation.text || "").trim()) {
            showToast("Selecione uma imagem e uma tradução com texto.", "danger");
            return;
        }

        const button = els.downloadCurrentBtn;
        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = "Gerando…";

        try {
            const family = resolveFontFamily(translation.lang, state.settings.fontFamily);
            await ensureFont(family, translation.text);

            const settings = cloneSettings(state.settings);
            const result = renderComposite(image, translation.text, translation.lang, settings, 1);
            const exported = await canvasToBlob(result.canvas, settings.format, settings.quality);
            const filename = imageSlug(fileStem(image.name)) + "-" +
                languageSlug(translation.lang) + "." + exported.format;

            downloadBlob(exported.blob, filename);
            showToast("Imagem baixada: " + filename, "success");
        } catch (error) {
            console.error(error);
            showToast("Erro ao baixar a imagem: " + error.message, "danger");
        } finally {
            button.textContent = originalText;
            updateActionStates();
        }
    }

    // ------------------------------------------------------------------
    // Batch generation
    // ------------------------------------------------------------------

    function appendResultCard(result) {
        const card = document.createElement("article");
        card.className = "result-card";

        const media = document.createElement("div");
        media.className = "result-card__media";

        const img = document.createElement("img");
        img.src = result.thumbUrl;
        img.alt = "Prévia de " + result.name;
        img.loading = "lazy";
        media.appendChild(img);

        const name = document.createElement("span");
        name.className = "result-card__name";
        name.textContent = result.name;
        name.title = result.name;

        const meta = document.createElement("span");
        meta.className = "result-card__meta";
        meta.textContent = result.width + "×" + result.height + " • " +
            result.format.toUpperCase() + " • " + result.lang;

        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn--ghost btn--sm";
        button.textContent = "Baixar";
        button.addEventListener("click", function () {
            downloadBlob(result.blob, result.name);
            showToast("Baixando " + result.name, "success");
        });

        card.appendChild(media);
        card.appendChild(name);
        card.appendChild(meta);
        card.appendChild(button);
        els.resultsGrid.appendChild(card);
    }

    function updateResultsSummary() {
        els.resultsSummary.textContent = state.results.length
            ? state.results.length + " arquivo(s) pronto(s) para download."
            : "Nenhum arquivo gerado ainda.";
        updateActionStates();
    }

    function clearResults() {
        state.results = [];
        els.resultsGrid.innerHTML = "";
        els.resultsSection.hidden = true;
        els.progressWrap.hidden = true;
        updateResultsSummary();
    }

    function setProgress(percent, text) {
        const value = clamp(percent, 0, 100);
        els.progressBar.style.width = value + "%";
        els.progressTrack.setAttribute("aria-valuenow", String(Math.round(value)));
        if (typeof text === "string") els.progressText.textContent = text;
    }

    async function generateBatch() {
        if (state.generating) return;

        const translations = validTranslations();
        const images = state.images.slice();
        const settings = cloneSettings(state.settings);

        if (!images.length) {
            showToast("Adicione pelo menos uma imagem.", "danger");
            return;
        }
        if (!translations.length) {
            showToast("Adicione pelo menos uma tradução com texto.", "danger");
            return;
        }

        clearResults();
        state.generating = true;
        state.results = [];
        els.resultsSection.hidden = false;
        els.progressWrap.hidden = false;
        els.resultsGrid.innerHTML = "";
        setProgress(0, "Preparando o lote…");
        updateActionStates();

        const total = images.length * translations.length;
        const usedNames = new Set();
        let done = 0;

        try {
            for (const image of images) {
                for (const translation of translations) {
                    const family = resolveFontFamily(translation.lang, settings.fontFamily);
                    await ensureFont(family, translation.text);

                    setProgress(
                        (done / total) * 100,
                        "Gerando " + (done + 1) + " de " + total + " — " +
                        (translation.lang || "sem idioma")
                    );

                    const result = renderComposite(
                        image,
                        translation.text,
                        translation.lang,
                        settings,
                        1
                    );

                    const exported = await canvasToBlob(
                        result.canvas,
                        settings.format,
                        settings.quality
                    );

                    const base = imageSlug(fileStem(image.name)) + "-" +
                        languageSlug(translation.lang);
                    const filename = uniqueName(base, exported.format, usedNames);

                    const item = {
                        id: nextId("res"),
                        name: filename,
                        blob: exported.blob,
                        format: exported.format,
                        width: result.canvas.width,
                        height: result.canvas.height,
                        lang: String(translation.lang || "").trim() || "—",
                        imageName: image.name,
                        thumbUrl: makeThumbnail(result.canvas, 260)
                    };

                    state.results.push(item);
                    appendResultCard(item);

                    done += 1;
                    setProgress((done / total) * 100, "Gerando " + done + " de " + total + "…");

                    // Let the UI breathe between heavy renders.
                    if (done % 2 === 0) {
                        await delay(0);
                    }
                }
            }

            setProgress(100, "Concluído: " + total + " arquivo(s) gerado(s).");
            updateResultsSummary();
            showToast(total + " arquivo(s) gerado(s). Baixe individualmente ou em ZIP.", "success");
        } catch (error) {
            console.error(error);
            els.progressText.textContent = "Erro ao gerar o lote: " + error.message;
            showToast("Erro ao gerar o lote: " + error.message, "danger");
        } finally {
            state.generating = false;
            updateActionStates();
            updateResultsSummary();
        }
    }

    async function downloadZip() {
        if (!state.results.length) {
            showToast("Gere um lote primeiro.", "danger");
            return;
        }

        const button = els.downloadZipBtn;
        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = "Montando ZIP…";

        try {
            const entries = [];

            for (const result of state.results) {
                const buffer = new Uint8Array(await result.blob.arrayBuffer());
                entries.push({ name: result.name, data: buffer });
            }

            const zip = createZip(entries);
            const filename = "playstore-screenshots-" + timestampForFile() + ".zip";
            downloadBlob(zip, filename);
            showToast("ZIP baixado: " + filename, "success");
        } catch (error) {
            console.error(error);
            showToast("Erro ao montar o ZIP: " + error.message, "danger");
        } finally {
            button.textContent = originalText;
            updateActionStates();
        }
    }

    // ------------------------------------------------------------------
    // Settings & action state
    // ------------------------------------------------------------------

    function updateActionStates() {
        const hasImages = state.images.length > 0;
        const hasTranslations = validTranslations().length > 0;
        const canGenerate = hasImages && hasTranslations && !state.generating;

        els.generateBtn.disabled = !canGenerate;
        els.generateBtn.textContent = state.generating ? "Gerando…" : "Gerar lote";

        els.downloadCurrentBtn.disabled = !canGenerate ||
            !activeImage() ||
            !activeTranslation() ||
            !String((activeTranslation() || {}).text || "").trim();

        els.downloadZipBtn.disabled = state.generating || state.results.length === 0;
        els.clearResultsBtn.disabled = state.generating || state.results.length === 0;
    }

    function updateBatchSummary() {
        const imageCount = state.images.length;
        const translationCount = validTranslations().length;
        const total = imageCount * translationCount;

        if (!imageCount && !translationCount) {
            els.batchSummary.textContent = "Adicione imagens e traduções para gerar o lote.";
        } else if (!imageCount) {
            els.batchSummary.textContent = "Adicione imagens para gerar o lote.";
        } else if (!translationCount) {
            els.batchSummary.textContent = "Adicione traduções com texto para gerar o lote.";
        } else {
            els.batchSummary.textContent = imageCount + " imagem(ns) × " +
                translationCount + " tradução(ões) = " + total + " arquivo(s).";
        }

        updateActionStates();
    }

    function updateOutputs() {
        const settings = state.settings;

        els.marginOut.textContent = Math.round(settings.margin * 1000) / 10 + "%";
        els.maxWidthOut.textContent = Math.round(settings.maxWidth * 100) + "%";
        els.maxHeightOut.textContent = Math.round(settings.maxHeight * 100) + "%";
        els.fontSizeOut.textContent = settings.fontSize > 0
            ? settings.fontSize + " px"
            : "Auto";
        els.opacityOut.textContent = String(settings.opacity);
        els.offsetXOut.textContent = settings.offsetX + " px";
        els.offsetYOut.textContent = settings.offsetY + " px";

        els.brightnessOut.textContent = settings.edits.brightness + "%";
        els.contrastOut.textContent = settings.edits.contrast + "%";
        els.saturationOut.textContent = settings.edits.saturation + "%";
        els.blurOut.textContent = settings.edits.blur + " px";
    }

    function syncControlsFromSettings() {
        const settings = state.settings;

        els.styleSelect.value = settings.style;
        els.themeSelect.value = settings.theme;
        els.positionSelect.value = settings.position;
        els.accentInput.value = settings.accent;
        els.fontSelect.value = settings.fontFamily;
        els.formatSelect.value = settings.format;

        els.marginInput.value = String(settings.margin * 100);
        els.maxWidthInput.value = String(settings.maxWidth * 100);
        els.maxHeightInput.value = String(settings.maxHeight * 100);
        els.fontSizeInput.value = String(settings.fontSize);
        els.opacityInput.value = String(settings.opacity);
        els.offsetXInput.value = String(settings.offsetX);
        els.offsetYInput.value = String(settings.offsetY);
        els.shadowInput.checked = settings.shadow;

        els.brightnessInput.value = String(settings.edits.brightness);
        els.contrastInput.value = String(settings.edits.contrast);
        els.saturationInput.value = String(settings.edits.saturation);
        els.blurInput.value = String(settings.edits.blur);
        els.backgroundInput.value = settings.edits.background;

        updateOutputs();
    }

    function resetAllSettings() {
        state.settings = cloneSettings(DEFAULT_SETTINGS);
        syncControlsFromSettings();
        schedulePreview();
        showToast("Configurações restauradas.", "success");
    }

    function resetEdits() {
        state.settings.edits = cloneSettings(DEFAULT_SETTINGS.edits);
        syncControlsFromSettings();
        schedulePreview();
        showToast("Edições de imagem restauradas.", "success");
    }

    // ------------------------------------------------------------------
    // Event wiring
    // ------------------------------------------------------------------

    function bindEvents() {
        // --- Translations ---
        els.addTranslationBtn.addEventListener("click", function () {
            addTranslation("", "");
        });

        els.importBulkBtn.addEventListener("click", function () {
            try {
                importBulkTranslations(els.bulkTranslations.value);
                els.bulkTranslations.value = "";
            } catch (error) {
                showToast(error.message, "danger");
            }
        });

        els.translationFile.addEventListener("change", async function () {
            const file = els.translationFile.files && els.translationFile.files[0];
            if (!file) return;

            try {
                const raw = await file.text();
                importBulkTranslations(raw);
            } catch (error) {
                showToast(error.message, "danger");
            } finally {
                els.translationFile.value = "";
            }
        });

        els.clearTranslationsBtn.addEventListener("click", function () {
            if (!state.translations.length) return;
            if (!window.confirm("Remover todas as traduções?")) return;

            state.translations = [];
            state.activeTranslationId = null;
            renderTranslations();
            schedulePreview();
        });

        els.previewTranslationSelect.addEventListener("change", function () {
            if (!els.previewTranslationSelect.value) return;
            setActiveTranslation(els.previewTranslationSelect.value);
        });

        // --- Images ---
        els.addImagesBtn.addEventListener("click", function () {
            els.imageInput.click();
        });

        els.emptyAddBtn.addEventListener("click", function () {
            els.imageInput.click();
        });

        els.useExampleBtn.addEventListener("click", function () {
            loadDemoImage(true);
        });

        els.imageInput.addEventListener("change", function () {
            if (els.imageInput.files && els.imageInput.files.length) {
                addImageFiles(els.imageInput.files);
            }
            els.imageInput.value = "";
        });

        els.imageDropzone.addEventListener("click", function (event) {
            if (event.target.closest("button") || event.target.closest("input")) return;
            els.imageInput.click();
        });

        els.clearImagesBtn.addEventListener("click", function () {
            if (!state.images.length) return;
            if (!window.confirm("Remover todas as imagens?")) return;

            state.images.forEach(function (image) {
                if (image.thumbUrl && image.thumbUrl.indexOf("blob:") === 0) {
                    URL.revokeObjectURL(image.thumbUrl);
                }
            });
            state.images = [];
            state.activeImageId = null;
            renderImages();
            schedulePreview();
        });

        // --- Drag & drop ---
        [els.previewStage, els.imageDropzone].forEach(function (zone) {
            zone.addEventListener("dragenter", function (event) {
                event.preventDefault();
                dragDepth += 1;
                els.previewStage.classList.add("is-dragover");
            });

            zone.addEventListener("dragover", function (event) {
                event.preventDefault();
                if (event.dataTransfer) {
                    event.dataTransfer.dropEffect = "copy";
                }
            });

            zone.addEventListener("dragleave", function (event) {
                event.preventDefault();
                dragDepth = Math.max(0, dragDepth - 1);
                if (dragDepth === 0) {
                    els.previewStage.classList.remove("is-dragover");
                }
            });

            zone.addEventListener("drop", function (event) {
                event.preventDefault();
                dragDepth = 0;
                els.previewStage.classList.remove("is-dragover");

                if (event.dataTransfer && event.dataTransfer.files.length) {
                    addImageFiles(event.dataTransfer.files);
                }
            });
        });

        document.addEventListener("dragover", function (event) {
            event.preventDefault();
        });

        document.addEventListener("drop", function (event) {
            event.preventDefault();
        });

        // --- Paste images ---
        document.addEventListener("paste", function (event) {
            const clipboard = event.clipboardData;
            if (!clipboard) return;

            const files = [];

            if (clipboard.files && clipboard.files.length) {
                Array.prototype.forEach.call(clipboard.files, function (file) {
                    if (isImageFile(file)) files.push(file);
                });
            } else if (clipboard.items && clipboard.items.length) {
                Array.prototype.forEach.call(clipboard.items, function (item) {
                    if (item.type && item.type.indexOf("image/") === 0) {
                        const file = item.getAsFile();
                        if (file) files.push(file);
                    }
                });
            }

            if (files.length) {
                event.preventDefault();
                addImageFiles(files);
            }
        });

        // --- Toolbar ---
        els.styleSelect.addEventListener("change", function () {
            state.settings.style = els.styleSelect.value;
            schedulePreview();
        });

        els.themeSelect.addEventListener("change", function () {
            state.settings.theme = els.themeSelect.value;
            schedulePreview();
        });

        els.positionSelect.addEventListener("change", function () {
            state.settings.position = els.positionSelect.value;
            schedulePreview();
        });

        els.accentInput.addEventListener("input", function () {
            state.settings.accent = els.accentInput.value;
            schedulePreview();
        });

        els.fontSelect.addEventListener("change", function () {
            state.settings.fontFamily = els.fontSelect.value;
            schedulePreview();
        });

        els.advancedToggle.addEventListener("click", function () {
            const isOpen = !els.advancedPanel.hidden;
            els.advancedPanel.hidden = isOpen;
            els.advancedToggle.setAttribute("aria-expanded", String(!isOpen));
            els.advancedToggle.textContent = isOpen ? "Ajustes finos" : "Ocultar ajustes";
        });

        // --- Text settings ---
        els.marginInput.addEventListener("input", function () {
            state.settings.margin = Number(els.marginInput.value) / 100;
            updateOutputs();
            schedulePreview();
        });

        els.maxWidthInput.addEventListener("input", function () {
            state.settings.maxWidth = Number(els.maxWidthInput.value) / 100;
            updateOutputs();
            schedulePreview();
        });

        els.maxHeightInput.addEventListener("input", function () {
            state.settings.maxHeight = Number(els.maxHeightInput.value) / 100;
            updateOutputs();
            schedulePreview();
        });

        els.fontSizeInput.addEventListener("input", function () {
            state.settings.fontSize = Number(els.fontSizeInput.value);
            updateOutputs();
            schedulePreview();
        });

        els.opacityInput.addEventListener("input", function () {
            state.settings.opacity = Number(els.opacityInput.value);
            updateOutputs();
            schedulePreview();
        });

        els.offsetXInput.addEventListener("input", function () {
            state.settings.offsetX = Number(els.offsetXInput.value);
            updateOutputs();
            schedulePreview();
        });

        els.offsetYInput.addEventListener("input", function () {
            state.settings.offsetY = Number(els.offsetYInput.value);
            updateOutputs();
            schedulePreview();
        });

        els.shadowInput.addEventListener("change", function () {
            state.settings.shadow = els.shadowInput.checked;
            schedulePreview();
        });

        // --- Image edits ---
        els.brightnessInput.addEventListener("input", function () {
            state.settings.edits.brightness = Number(els.brightnessInput.value);
            updateOutputs();
            schedulePreview();
        });

        els.contrastInput.addEventListener("input", function () {
            state.settings.edits.contrast = Number(els.contrastInput.value);
            updateOutputs();
            schedulePreview();
        });

        els.saturationInput.addEventListener("input", function () {
            state.settings.edits.saturation = Number(els.saturationInput.value);
            updateOutputs();
            schedulePreview();
        });

        els.blurInput.addEventListener("input", function () {
            state.settings.edits.blur = Number(els.blurInput.value);
            updateOutputs();
            schedulePreview();
        });

        els.backgroundInput.addEventListener("input", function () {
            state.settings.edits.background = els.backgroundInput.value;
            schedulePreview();
        });

        els.formatSelect.addEventListener("change", function () {
            state.settings.format = els.formatSelect.value;
        });

        els.rotateBtn.addEventListener("click", function () {
            state.settings.edits.rotation = (state.settings.edits.rotation + 90) % 360;
            schedulePreview();
        });

        els.flipHBtn.addEventListener("click", function () {
            state.settings.edits.flipH = !state.settings.edits.flipH;
            schedulePreview();
        });

        els.flipVBtn.addEventListener("click", function () {
            state.settings.edits.flipV = !state.settings.edits.flipV;
            schedulePreview();
        });

        els.resetEditsBtn.addEventListener("click", resetEdits);
        els.resetAllBtn.addEventListener("click", resetAllSettings);

        // --- Output ---
        els.downloadCurrentBtn.addEventListener("click", downloadCurrentImage);
        els.generateBtn.addEventListener("click", generateBatch);
        els.downloadZipBtn.addEventListener("click", downloadZip);
        els.clearResultsBtn.addEventListener("click", clearResults);

        // --- Keyboard shortcut: Ctrl/Cmd + Enter generates the batch ---
        document.addEventListener("keydown", function (event) {
            if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                event.preventDefault();
                if (!els.generateBtn.disabled) generateBatch();
            }
        });
    }

    // ------------------------------------------------------------------
    // Init
    // ------------------------------------------------------------------

    function init() {
        state.translations = [
            { id: nextId("tr"), lang: "en", text: "Track your progress" },
            { id: nextId("tr"), lang: "pt-BR", text: "Acompanhe seu progresso" },
            { id: nextId("tr"), lang: "es", text: "Sigue tu progreso" }
        ];
        state.activeTranslationId = state.translations[0].id;

        syncControlsFromSettings();
        renderTranslations();
        renderImages();
        bindEvents();
        updateBatchSummary();
        schedulePreview();

        // Load the illustration as a friendly first preview.
        loadDemoImage(false);

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(function () {
                schedulePreview();
            });
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
