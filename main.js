const padGrid = document.getElementById("padGrid");
const chipStatus = document.getElementById("chipStatus");
const exportCPPButton = document.getElementById("exportCPPButton");
const exportINOButton = document.getElementById("exportINOButton");
const exportZIPButton = document.getElementById("exportZIPButton");
const shortcutIndex = buildShortcutIndex(shortcuts);
let zip = new JSZip();

let draggedChip = null;
let draggedFromSlot = null;

let boundShortcuts = [];

let assignedCount = {
    number: 0,

    get count() {
        return this.number;
    },

    set count(newValue) {
        this.number = newValue;
        checkIfCanExport(newValue);
    }
};

const keyMap = {
    Ctrl: "KEY_LEFT_CTRL",
    Shift: "KEY_LEFT_SHIFT",
    Alt: "KEY_LEFT_ALT",
    Up: "KEY_UP_ARROW",
    Down: "KEY_DOWN_ARROW",
    Left: "KEY_LEFT_ARROW",
    Right: "KEY_RIGHT_ARROW",
    Del: "KEY_DELETE",
    Esc: "KEY_ESC",
    Ins: "KEY_INSERT",
    Home: "KEY_HOME",
    End: "KEY_END",
    PgUp: "KEY_PAGE_UP",
    PgDn: "KEY_PAGE_DOWN",
    Return: "KEY_RETURN",
    Space: "' '"
};

for (let i = 0; i < 32; i++) {
    boundShortcuts.push({});
}

padGrid.addEventListener("dragover", (e) => {
    const slot = e.target.closest(".slot");
    if (!slot) return;
    e.preventDefault();
    slot.classList.add("drag-over");
});

padGrid.addEventListener("dragleave", (e) => {
    const slot = e.target.closest(".slot");
    if (slot) slot.classList.remove("drag-over");
});

padGrid.addEventListener("drop", (e) => {
    const slot = e.target.closest(".slot");
    if (!slot || !draggedChip) return;
    e.preventDefault();
    slot.classList.remove("drag-over");

    const targetIndex = slot.dataset.index;

    if (draggedFromSlot !== null && draggedFromSlot === targetIndex) {
        draggedChip = null;
        draggedFromSlot = null;
        return;
    }

    const originIndex = draggedFromSlot;
    fillSlot(slot, draggedChip);

    if (originIndex !== null) {
        const originSlot = padGrid.querySelector(`.slot[data-index="${originIndex}"]`);
        if (originSlot) unbindSlot(originSlot);
    }

    draggedChip = null;
    draggedFromSlot = null;
});

for (let i = 0; i <= 31; i++) {
    const slot = document.createElement("div");
    slot.className = "slot";
    slot.dataset.index = i;
    slot.addEventListener("mouseenter", function () {
        if (slot.getAttribute("customHint")) {
            setChipStatus("Slot S" + i, slot.getAttribute("customHint"), "", 1);
        } else {
            setChipStatus("Slot S" + i, "Row " + ((i % 8) + 1) + " Column " + Math.floor(i / 8 + 1), "", 0);
        }
    });
    slot.addEventListener("focus", function () {
        if (slot.getAttribute("customHint")) {
            setChipStatus("Slot S" + i, slot.getAttribute("customHint"), "", 1);
        } else {
            setChipStatus("Slot S" + i, "Row " + ((i % 8) + 1) + " Column " + Math.floor(i / 8 + 1), "", 0);
        }
    });
    slot.addEventListener("click", function () {
        unbindSlot(slot);
    });
    slot.innerHTML = `<span class="idx">S${i}</span>`;
    if (getShortcutByIndex(i)) {
        fillSlot(slot, getShortcutByIndex(i));
    }
    padGrid.appendChild(slot);
}

function fillSlot(slot, targetChip) {
    const slotIndex = slot.dataset.index;
    const wasAlreadyFilled = slot.classList.contains("filled");

    const img = document.createElement("img");
    img.src = targetChip.icon !== null ? targetChip.icon : "./Icons/MuseScore/NoIcon.svg";
    img.className = "chip-icon";
    img.alt = targetChip.name || "";
    img.draggable = true;

    img.addEventListener("dragstart", (e) => {
        draggedChip = { ...targetChip };
        draggedFromSlot = slotIndex;
        e.dataTransfer.effectAllowed = "move";
        e.stopPropagation();
    });

    slot.innerHTML = "";
    slot.appendChild(img);
    slot.classList.add("filled");

    bindShortcut(targetChip, slot, slotIndex, wasAlreadyFilled);
}

function bindShortcut(targetChip, slot, index, wasAlreadyFilled = false) {
    localStorage.setItem(`S${index}`, JSON.stringify(targetChip));
    slot.setAttribute("customHint", `${targetChip.name}: ${targetChip.desc}`);
    boundShortcuts[index].key1 = targetChip.key1;
    boundShortcuts[index].key2 = targetChip.key2;
    boundShortcuts[index].key3 = targetChip.key3;
    if (!wasAlreadyFilled) assignedCount.count++;
}

function checkIfCanExport(number = assignedCount.count) {
    if (number < 32) {
        exportCPPButton.disabled = true;
        exportINOButton.disabled = true;
        exportZIPButton.disabled = true;
        return false;
    } else {
        exportCPPButton.disabled = false;
        exportINOButton.disabled = false;
        exportZIPButton.disabled = false;
        return true;
    }
}

function unbindSlot(slot) {
    if (!slot.classList.contains("filled")) return;

    const index = slot.dataset.index;
    localStorage.removeItem(`S${index}`);
    slot.removeAttribute("customHint");
    slot.classList.remove("filled");
    slot.innerHTML = `<span class="idx">S${index}</span>`;

    assignedCount.count--;
}

function getShortcutByIndex(index) {
    return JSON.parse(localStorage.getItem(`S${index}`));
}

function setChipStatus(name, desc, shortcut, divider) {
    //chipStatus.textContent = desc ? `${name}: ${desc} - ${shortcut}`: "";

    if (divider < 2) {
        chipStatus.textContent = desc ? `${name}${divider == 0 ? ":" : " -"} ${desc}` : "";
    } else {
        chipStatus.textContent = name;
    }
}

function buildShortcutChips(shortcuts, sidebarSelector = "#menuContent") {
    const sidebar = document.querySelector(sidebarSelector);
    sidebar.querySelectorAll(".category").forEach((el) => el.remove());

    for (const [categoryName, items] of Object.entries(shortcuts)) {
        const categoryEl = document.createElement("div");
        categoryEl.className = "category";

        const heading = document.createElement("h2");
        heading.textContent = categoryName.replace(/\s*\p{Extended_Pictographic}\s*$/u, "").trim();
        categoryEl.appendChild(heading);

        const chipGrid = document.createElement("div");
        chipGrid.className = "chip-grid";

        items.forEach((item) => {
            const chip = document.createElement("div");
            chip.className = "chip";
            chip.draggable = true;
            chip.dataset.name = item.title;
            chip.dataset.desc = item.description;
            chip.setAttribute("shortcut", compileShortcutText(item.shortkey1, item.shortkey2, item.shortkey3));
            if (item.icon) chip.dataset.icon = item.icon;

            if (item.icon) {
                const img = document.createElement("img");
                img.src = item.icon;
                img.alt = item.title;
                img.className = "chip-icon";
                chip.appendChild(img);
            } else {
                const fallback = document.createElement("span");
                fallback.className = "chip-fallback";
                fallback.textContent = item.title.charAt(0);
                chip.appendChild(fallback);
            }

            /*const tooltip = document.createElement("div");
            tooltip.className = "tooltip";
            tooltip.innerHTML = `<span class="name">${item.title}</span><span class="desc">${item.description}</span>`;
            chip.appendChild(tooltip);*/

            chip.addEventListener("dragstart", (e) => {
                draggedChip = {
                    icon: item.icon || null,
                    name: item.title,
                    desc: item.description,
                    key1: item.shortkey1,
                    key2: item.shortkey2,
                    key3: item.shortkey3
                };
                draggedFromSlot = null; // NEW
                e.dataTransfer.effectAllowed = "copy";
            });

            chip.addEventListener("mouseenter", () =>
                setChipStatus(item.title, item.description, chip.getAttribute("shortcut"), 0)
            );
            //chip.addEventListener("mouseleave", () => setChipStatus());
            chip.addEventListener("focus", () =>
                setChipStatus(item.title, item.description, chip.getAttribute("shortcut"), 0)
            );
            //chip.addEventListener("blur", () => setChipStatus());

            chipGrid.appendChild(chip);
        });

        categoryEl.appendChild(chipGrid);
        sidebar.appendChild(categoryEl);
    }
}

function searchShortcuts(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [...shortcutIndex.values()];

    return [...shortcutIndex.values()].filter(
        (item) => item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)
    );
}

function buildShortcutIndex(shortcuts) {
    const index = new Map();

    for (const [category, items] of Object.entries(shortcuts)) {
        items.forEach((item) => {
            index.set(item.title, { ...item, category });
        });
    }

    return index;
}

function compileShortcutText(key1, key2, key3) {
    return `${key1}${key2 !== "" ? " + " : ""}${key2}${key3 !== "" ? " + " : ""}${key3}`;
}

function updateCategoryVisibility() {
    document.querySelectorAll(".category").forEach((category) => {
        const hasVisibleChip = [...category.querySelectorAll(".chip")].some((chip) => chip.style.display !== "none");

        category.style.display = hasVisibleChip ? "" : "none";
    });
}

function buildCPP() {
    if (checkIfCanExport() === true) {
        for (let r = 0; r < 32; r++) {
            for (let c = 0; c < 3; c++) {
                mainCPP = mainCPP.replace(`R${r + 1}C${c + 1}`, stringToKey(boundShortcuts[r][`key${c + 1}`]));
            }
        }
        navigator.clipboard
            .writeText(mainCPP)
            .then(() => setChipStatus("Successfully copied built C++ code to clipboard!", "", "", 2))
            .catch((error) => setChipStatus("Did not copy built C++ code to clipboard" + error, "", "", ""));
        return mainCPP;
    } else {
        console.warn("Can't export INO. Not all of the slots are filled in!");
    }
}

function buildINO() {
    if (checkIfCanExport() === true) {
        for (let r = 0; r < 32; r++) {
            for (let c = 0; c < 3; c++) {
                MusicMatrixINO = MusicMatrixINO.replace(
                    `R${r + 1}C${c + 1}`,
                    stringToKey(boundShortcuts[r][`key${c + 1}`])
                );
            }
        }
        navigator.clipboard
            .writeText(MusicMatrixINO)
            .then(() => setChipStatus("Successfully copied built C++ code to clipboard!", "", "", 2))
            .catch((error) => setChipStatus("Did not copy built C++ code to clipboard" + error, "", "", ""));
        return MusicMatrixINO;
    } else {
        console.warn("Can't export INO. Not all of the slots are filled in!");
    }
}

function stringToKey(input) {
    if (input == null || input === "") return "0";
    if (keyMap[input]) return keyMap[input];
    if (/^F\d{1,2}$/.test(input)) return `KEY_${input}`;
    return `'${input.toLowerCase()}'`;
}

function downloadGeneratedCode(filename, codeString) {
    const blob = new Blob([codeString], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
}

async function buildZIP() {
    if (checkIfCanExport() === true) {
        zip = new JSZip()
        let content;
        const fetchPromises = [];

        const sortedKeys = Object.keys(localStorage).sort((a, b) => {
            const numA = parseInt(a.slice(1), 10);
            const numB = parseInt(b.slice(1), 10);
            return numA - numB;
        });

        zip.file("firmware/main.cpp", buildCPP());
        zip.file("firmware/MusicMatrix.ino", buildINO());

        for (const key of sortedKeys) {
            const entry = JSON.parse(localStorage[key]);
            if (typeof entry.icon === "string" && entry.icon.length > 0) {
                const nameMatch = entry.icon.match(/([^/]+)\.svg$/);
                if (nameMatch == null) { continue; }
                const name = nameMatch[1];

                let fileBlob = await returnFileBlob(`./Models/MuseScore/${name}.stl`);
                if (fileBlob == null) { throw new Error(`returnFileBlob(${name}) returned null!`); }
                zip.file(`icons/${name}.stl`, fileBlob);
                content = await zip.generateAsync({ type: "blob" });
                console.log(`compiled ZIP for ${name}`);
            }
        }

        let fileBlob = await returnFileBlob(`./Models/Blank Key.stl`);
        if (fileBlob == null) { throw new Error(`returnFileBlob(Blank Key) returned null!`); }
        zip.file(`icons/Blank Key.stl`, fileBlob);
        content = await zip.generateAsync({ type: "blob" });
        console.log(`compiled ZIP for Blank Key`);

        downloadZIP(content, "Music_Matrix_Export.zip");
    } else {
        console.warn("Can't export ZIP. Not all of the slots are filled in!")
    }
}

async function downloadZIP(content, name) {
    const url = URL.createObjectURL(content);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

async function returnFileBlob(filePath) {
    try {
        const response = await fetch(filePath);

        if (!response.ok) {
            throw new Error('Network response was not ok');
        }

        const fileBlob = await response.blob();
        return fileBlob;
    } catch (error) {
        console.error('Error reading file:', error);
        return null;
    }
}

document.getElementById("search").addEventListener("input", (e) => {
    const results = searchShortcuts(e.target.value);
    const matchingTitles = new Set(results.map((r) => r.title));

    document.querySelectorAll(".chip").forEach((chip) => {
        chip.style.display = matchingTitles.has(chip.dataset.name) ? "" : "none";
    });

    updateCategoryVisibility();
});

document.getElementById("chipStatus").addEventListener("click", function () {
    document.getElementById("search").focus();
});

document.addEventListener("keydown", (event) => {
    if (document.getElementById("engraverDialog").open) return;
    if (event.ctrlKey && event.key === "k") {
        event.preventDefault();
        document.getElementById("search").focus();
    }
    if (event.key === "/" && !document.getElementById("search").matches(":focus")) {
        event.preventDefault();
        document.getElementById("search").focus();
    }
    if (event.key === "Escape") {
        document.getElementById("search").blur();
    }
});

document.getElementById("settingsButton").addEventListener("click", function () {
    localStorage.clear();
    window.location.reload();
});

exportCPPButton.addEventListener("click", function () {
    downloadGeneratedCode("main.cpp", buildCPP());
});

exportINOButton.addEventListener("click", function () {
    downloadGeneratedCode("MusicMatrix.ino", buildINO());
});

exportZIPButton.addEventListener("click", function () {
    buildZIP();
});

buildShortcutChips(shortcuts);
checkIfCanExport();

// Keycap engraver: native modal, no npm or additional imports.
function setupKeycapEngraver() {
    const dialog = document.getElementById("engraverDialog");
    const openButton = document.getElementById("openEngraverButton");
    const closeButton = document.getElementById("closeEngraverButton");
    const form = document.getElementById("engraverForm");
    const iconSelect = document.getElementById("engraverIcon");
    const svgInput = document.getElementById("engraverSVG");
    const depthInput = document.getElementById("engraverDepth");
    const darkMask = document.getElementById("engraverDarkMask");
    const preview = document.getElementById("engraverPreview");
    const placeholder = document.getElementById("engraverPlaceholder");
    const status = document.getElementById("engraverStatus");
    const generateButton = document.getElementById("generateEngravingButton");

    let blankKeyPromise;
    let previewURL;
    let job = 0;

    async function fetchBlob(path) {
        const response = await fetch(path);
        if (!response.ok) throw new Error("Could not load " + path + " (" + response.status + ")");
        return response.blob();
    }

    function getBlankKey() {
        // Cache only successful loads so a temporary network error can be retried.
        if (!blankKeyPromise) {
            blankKeyPromise = fetchBlob("./Models/Blank Key.stl").catch(error => {
                blankKeyPromise = undefined;
                throw error;
            });
        }
        return blankKeyPromise;
    }

    function setStatus(message, kind = "") {
        status.textContent = message;
        status.dataset.kind = kind;
    }

    function refreshPreview() {
        if (previewURL) URL.revokeObjectURL(previewURL);
        previewURL = undefined;
        const uploaded = svgInput.files[0];
        if (uploaded) previewURL = URL.createObjectURL(uploaded);
        const src = previewURL || iconSelect.value;
        preview.hidden = !src;
        placeholder.hidden = !!src;
        if (src) preview.src = src;
        else preview.removeAttribute("src");
    }

    function refreshIcons() {
        const previous = iconSelect.value;
        iconSelect.replaceChildren(new Option("Choose an assigned icon", ""));
        // Read the current pad assignments each time the popup opens.
        for (let i = 0; i < 32; i++) {
            const shortcut = getShortcutByIndex(i);
            if (shortcut && shortcut.icon && /[.]svg(?:[?#].*)?$/i.test(shortcut.icon)) {
                iconSelect.add(new Option("S" + i + " — " + shortcut.name, shortcut.icon));
            }
        }
        if ([...iconSelect.options].some(option => option.value === previous)) {
            iconSelect.value = previous;
        }
    }

    openButton.addEventListener("click", () => {
        refreshIcons();
        refreshPreview();
        generateButton.disabled = false;
        setStatus("");
        dialog.showModal();
    });

    // Native dialog disables interaction with the page behind it. Override
    // Escape dismissal, and do not add a backdrop click-to-close handler.
    dialog.addEventListener("cancel", event => event.preventDefault());
    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
        job++;
        if (previewURL) URL.revokeObjectURL(previewURL);
        previewURL = undefined;
    });

    iconSelect.addEventListener("change", () => {
        svgInput.value = "";
        refreshPreview();
        setStatus("");
    });
    svgInput.addEventListener("change", () => {
        if (svgInput.files.length) iconSelect.value = "";
        refreshPreview();
        setStatus("");
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const depth = Number(depthInput.value);
        const uploaded = svgInput.files[0];
        const iconPath = iconSelect.value;
        if (!uploaded && !iconPath) {
            setStatus("Choose an assigned icon or upload an SVG first.", "error");
            return;
        }
        if (!Number.isFinite(depth) || depth <= 0 || depth >= 3) {
            setStatus("Depth must be greater than 0 and less than 3 mm.", "error");
            return;
        }
        if (typeof window.engraveKeycap !== "function") {
            setStatus("The engraving engine is missing. Check engraveKeycap.standalone.js.", "error");
            return;
        }
        const currentJob = ++job;
        generateButton.disabled = true;
        setStatus("Generating keycap…");
        try {
            const [stl, svg] = await Promise.all([
                getBlankKey(),
                uploaded || fetchBlob(iconPath)
            ]);
            if (currentJob !== job || !dialog.open) return;
            // Yield to the browser to display the status before geometry work.
            await new Promise(resolve => setTimeout(resolve, 30));
            if (currentJob !== job || !dialog.open) return;
            const result = await window.engraveKeycap(stl, svg, {
                depth,
                mask: darkMask.checked ? "dark" : "alpha"
            });
            if (currentJob !== job || !dialog.open) return;
            const sourceName = uploaded ? uploaded.name : iconPath.split("/").pop();
            const name = sourceName.replace(/[.]svg(?:[?#].*)?$/i, "").replace(/[^a-zA-Z0-9_-]/g, "_");
            window.downloadSTL(result, (name || "keycap") + "-engraved.stl");
            setStatus("Download ready. You can engrave another icon.", "success");
        } catch (error) {
            if (currentJob === job && dialog.open) {
                setStatus(error.message || "Unable to generate the STL.", "error");
            }
        } finally {
            if (currentJob === job) generateButton.disabled = false;
        }
    });
}

setupKeycapEngraver();
