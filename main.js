const iconSearch = document.getElementById("iconSearch");
const iconGrid = document.getElementById("iconGrid");
const svgUpload = document.getElementById("svgUpload");
const embossDepth = document.getElementById("embossDepth");
const darkMask = document.getElementById("darkMask");
const artworkSize = document.getElementById("artworkSize");
const artworkSizeValue = document.getElementById("artworkSizeValue");
const artworkThickness = document.getElementById("artworkThickness");
const artworkThicknessValue = document.getElementById("artworkThicknessValue");
const artPreview = document.getElementById("artPreview");
const previewPlaceholder = document.getElementById("previewPlaceholder");
const status = document.getElementById("status");
const downloadButton = document.getElementById("downloadButton");

let selectedIcon = "";
let previewURL = "";
let blankKeyPromise;
let job = 0;

function setStatus(message, kind = "") {
    status.textContent = message;
    status.dataset.kind = kind;
}

async function fetchBlob(path) {
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error(`Could not load ${path} (${response.status})`);
    }
    return response.blob();
}

function getBlankKey() {
    if (!blankKeyPromise) {
        blankKeyPromise = fetchBlob("./Models/Blank Key.stl").catch(error => {
            blankKeyPromise = undefined;
            throw error;
        });
    }
    return blankKeyPromise;
}

function clearPreviewURL() {
    if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = "";
    }
}

function refreshArtworkAdjustments() {
    if (!artPreview.hidden) {
        const size = Number(artworkSize.value);
        const previewPercent = (size / 15) * 100;
        artPreview.style.width = `${previewPercent}%`;
        artPreview.style.height = `${previewPercent}%`;
    }

    const thickness = Number(artworkThickness.value);
    if (thickness <= 0) {
        artPreview.style.filter = "none";
    } else {
        const radius = Math.max(1, thickness * 2);
        artPreview.style.filter = [
            `drop-shadow(${radius}px 0 0 #24272c)`,
            `drop-shadow(${-radius}px 0 0 #24272c)`,
            `drop-shadow(0 ${radius}px 0 #24272c)`,
            `drop-shadow(0 ${-radius}px 0 #24272c)`,
            `drop-shadow(${radius}px ${radius}px 0 #24272c)`,
            `drop-shadow(${-radius}px ${radius}px 0 #24272c)`,
            `drop-shadow(${radius}px ${-radius}px 0 #24272c)`,
            `drop-shadow(${-radius}px ${-radius}px 0 #24272c)`
        ].join(" ");
    }
}

function refreshPreview() {
    clearPreviewURL();
    const uploaded = svgUpload.files[0];
    const source = uploaded ? (previewURL = URL.createObjectURL(uploaded)) : selectedIcon;

    artPreview.hidden = !source;
    previewPlaceholder.hidden = !!source;
    downloadButton.disabled = !source;
    if (source) {
        artPreview.src = source;
        refreshArtworkAdjustments();
    } else {
        artPreview.removeAttribute("src");
        artPreview.style.filter = "none";
    }
}

async function prepareSVG(svg, thickness) {
    const xml = await svg.text();
    const thicknessValue = Number(thickness);
    if (thicknessValue <= 0) return new Blob([xml], { type: "image/svg+xml" });

    const doc = new DOMParser().parseFromString(xml, "image/svg+xml");
    const root = doc.documentElement;
    if (doc.querySelector("parsererror") || root.localName !== "svg") {
        throw new Error("Invalid SVG document.");
    }

    let viewWidth = 24;
    let viewHeight = 24;
    const viewBox = root.getAttribute("viewBox");
    if (viewBox) {
        const parts = viewBox.trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
            viewWidth = parts[2];
            viewHeight = parts[3];
        }
    }

    const ns = "http://www.w3.org/2000/svg";
    const defs = doc.createElementNS(ns, "defs");
    const filter = doc.createElementNS(ns, "filter");
    filter.setAttribute("id", "embossArtworkDilation");
    filter.setAttribute("x", "-50%");
    filter.setAttribute("y", "-50%");
    filter.setAttribute("width", "200%");
    filter.setAttribute("height", "200%");
    filter.setAttribute("color-interpolation-filters", "sRGB");

    const morphology = doc.createElementNS(ns, "feMorphology");
    morphology.setAttribute("operator", "dilate");
    morphology.setAttribute("radius", `${thicknessValue * viewWidth / 13.6} ${thicknessValue * viewHeight / 13.6}`);
    filter.appendChild(morphology);
    defs.appendChild(filter);
    root.insertBefore(defs, root.firstChild);

    const group = doc.createElementNS(ns, "g");
    group.setAttribute("filter", "url(#embossArtworkDilation)");
    while (defs.nextSibling) group.appendChild(defs.nextSibling);
    root.appendChild(group);

    return new Blob([new XMLSerializer().serializeToString(doc)], { type: "image/svg+xml" });
}

function buildIconGrid() {
    const iconMap = new Map();
    Object.values(shortcuts).forEach(items => {
        items.forEach(item => {
            if (item.icon) iconMap.set(item.title, item);
        });
    });

    iconMap.forEach(item => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "icon-option";
        option.dataset.title = item.title.toLowerCase();
        option.title = item.title;
        option.setAttribute("aria-label", item.title);

        const image = document.createElement("img");
        image.src = item.icon;
        image.alt = "";
        option.appendChild(image);

        option.addEventListener("click", () => {
            svgUpload.value = "";
            selectedIcon = item.icon;
            iconGrid.querySelectorAll(".icon-option").forEach(el => el.classList.remove("selected"));
            option.classList.add("selected");
            refreshPreview();
            setStatus("");
        });

        iconGrid.appendChild(option);
    });
}

iconSearch.addEventListener("input", () => {
    const query = iconSearch.value.trim().toLowerCase();
    iconGrid.querySelectorAll(".icon-option").forEach(option => {
        option.hidden = query ? !option.dataset.title.includes(query) : false;
    });
});

svgUpload.addEventListener("change", () => {
    if (svgUpload.files.length) {
        selectedIcon = "";
        iconGrid.querySelectorAll(".icon-option").forEach(el => el.classList.remove("selected"));
    }
    refreshPreview();
    setStatus("");
});

artworkSize.addEventListener("input", () => {
    artworkSizeValue.textContent = `${Number(artworkSize.value).toFixed(1)} mm`;
    refreshArtworkAdjustments();
    setStatus("");
});

artworkThickness.addEventListener("input", () => {
    artworkThicknessValue.textContent = `${Number(artworkThickness.value).toFixed(1)} mm`;
    refreshArtworkAdjustments();
    setStatus("");
});

downloadButton.addEventListener("click", async () => {
    const depth = Number(embossDepth.value);
    const size = Number(artworkSize.value);
    const thickness = Number(artworkThickness.value);
    const uploaded = svgUpload.files[0];

    if (!uploaded && !selectedIcon) {
        setStatus("Choose an icon or upload an SVG first.", "error");
        return;
    }
    if (!Number.isFinite(depth) || depth <= 0 || depth >= 3) {
        setStatus("Depth must be greater than 0 and less than 3 mm.", "error");
        return;
    }
    if (!Number.isFinite(size) || size < 1 || size > 15) {
        setStatus("Artwork size must be between 1 and 15 mm.", "error");
        return;
    }
    if (!Number.isFinite(thickness) || thickness < 0 || thickness > 1.5) {
        setStatus("Thickness must be between 0 and 1.5 mm.", "error");
        return;
    }
    if (typeof window.engraveKeycap !== "function") {
        setStatus("The embossing engine is missing.", "error");
        return;
    }

    const currentJob = ++job;
    downloadButton.disabled = true;
    setStatus("Generating embossed keycap...");

    try {
        const [stl, svgSource] = await Promise.all([
            getBlankKey(),
            uploaded || fetchBlob(selectedIcon)
        ]);
        const svg = await prepareSVG(svgSource, thickness);
        if (currentJob !== job) return;

        await new Promise(resolve => setTimeout(resolve, 30));
        if (currentJob !== job) return;

        const result = await window.engraveKeycap(stl, svg, {
            depth,
            scale: size / 13.6,
            mask: darkMask.checked ? "dark" : "alpha"
        });
        if (currentJob !== job) return;

        const sourceName = uploaded ? uploaded.name : selectedIcon.split("/").pop();
        const name = sourceName
            .replace(/[.]svg(?:[?#].*)?$/i, "")
            .replace(/[^a-zA-Z0-9_-]/g, "_");

        window.downloadSTL(result, `${name || "keycap"}-embossed.stl`);
        setStatus("Download ready.", "success");
    } catch (error) {
        if (currentJob === job) {
            setStatus(error.message || "Unable to generate the STL.", "error");
        }
    } finally {
        if (currentJob === job) downloadButton.disabled = false;
    }
});

window.addEventListener("beforeunload", clearPreviewURL);
buildIconGrid();
