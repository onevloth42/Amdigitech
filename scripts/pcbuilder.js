let allData = {};
let selectedParts = { storage: [] };

let storageCounters = { m2: 0, sata: 0 };
let maxSlots = { m2: 0, sata: 0 };

const dropdownMap = {
    cpus: "cpuSelect",
    gpus: "gpuSelect",
    motherboards: "motherboardSelect",
    ram: "ramSelect",
    storage: "storageSelect",
    psus: "psuSelect",
    cases: "caseSelect"
};

// =====================================================
// 🔹 Load JSON parts
// =====================================================
async function loadAllParts() {
    for (let key of Object.keys(dropdownMap)) {
        try {
            const res = await fetch(`data/${key}.json?nocache=${Date.now()}`, { cache: "no-store" });
            allData[key] = res.ok ? await res.json() : [];
        } catch (err) { allData[key] = []; console.error(err); }
    }
    renderDropdowns();
}

// =====================================================
// 🔹 Render dropdowns
// =====================================================
function renderDropdowns() {
    for (let type in allData) updateDropdown(type, allData[type]);

    const storageSelect = document.getElementById("storageSelect");
    if (storageSelect && !document.getElementById("addStorageBtn")) {
        const btn = document.createElement("button");
        btn.id = "addStorageBtn";
        btn.textContent = "➕ Add Storage";
        btn.className = "px-3 py-1 mt-2 bg-blue-600 text-white rounded hover:bg-blue-500";
        storageSelect.parentElement.appendChild(btn);

        const counterDiv = document.createElement("div");
        counterDiv.id = "storageCounter";
        counterDiv.className = "mt-2 text-sm text-gray-300";
        storageSelect.parentElement.appendChild(counterDiv);

        btn.addEventListener("click", addStorage);
    }
    updateStorageCounter();
}

// =====================================================
// 🔹 Update dropdown with compatibility
// =====================================================
function updateDropdown(type, parts) {
    const select = document.getElementById(dropdownMap[type]);
    if (!select) return;

    let filtered = parts;

    // CPU <-> Motherboard
    if (type === "cpus" && selectedParts.motherboards) {
        filtered = filtered.filter(cpu => cpu.socket === selectedParts.motherboards.socket);
    }
    if (type === "motherboards" && selectedParts.cpus) {
        filtered = filtered.filter(mb => mb.socket === selectedParts.cpus.socket);
    }

    // RAM <-> Motherboard
    if (type === "ram" && selectedParts.motherboards) {
        filtered = filtered.filter(ram => ram.type.toLowerCase() === selectedParts.motherboards.ram_support.toLowerCase());
    }
    if (type === "motherboards" && selectedParts.ram) {
        filtered = filtered.filter(mb => mb.ram_support.toLowerCase() === selectedParts.ram.type.toLowerCase());
    }

    // Storage compatibility
    if (type === "storage" && selectedParts.motherboards) {
        filtered = filtered.filter(p => {
            const t = p.type.toLowerCase();
            if (t.includes("m.2") || t.includes("nvme")) return storageCounters.m2 < maxSlots.m2;
            return storageCounters.sata < maxSlots.sata;
        });
    }

    // GPU compatibility
    if (type === "gpus" && selectedParts.cases) {
        filtered = filtered.filter(gpu => !selectedParts.cases.max_gpu_length || gpu.length <= selectedParts.cases.max_gpu_length);
    }

    select.innerHTML = `<option value="">Select ${capitalize(type)}</option>`;
    filtered.forEach(p => {
        const opt = document.createElement("option");
        opt.value = p.name;
        opt.textContent = `${p.name} ($${p.price || "N/A"})`;
        select.appendChild(opt);
    });

    if (!select.dataset.listenerAttached) {
        select.addEventListener("change", () => {
            if (type === "storage") return;

            selectedParts[type] = parts.find(p => p.name === select.value) || null;

            // Update max storage slots when motherboard changes
            if (type === "motherboards" && selectedParts.motherboards) {
                maxSlots.m2 = selectedParts.motherboards.m2_slots || 0;
                maxSlots.sata = selectedParts.motherboards.sata_ports || 0;
                storageCounters = { m2: 0, sata: 0 };
                selectedParts.storage = [];
                renderStorageCards();
            }

            // Refresh all dropdowns for mutual compatibility
            Object.keys(dropdownMap).forEach(t => updateDropdown(t, allData[t]));

            renderPartCard(selectedParts[type], dropdownMap[type].replace("Select", "Card"), type);
            renderBuildSummary();
        });
        select.dataset.listenerAttached = true;
    }
}

// =====================================================
// 🔹 Add / Remove Storage
// =====================================================
function addStorage() {
    const storageSelect = document.getElementById("storageSelect");
    const chosen = storageSelect.value;
    if (!chosen) return;

    const part = allData.storage.find(p => p.name === chosen);
    if (!part) return;

    const type = part.type.toLowerCase();
    if ((type.includes("m.2") || type.includes("nvme"))) {
        if (storageCounters.m2 >= maxSlots.m2) return;
        storageCounters.m2++;
    } else {
        if (storageCounters.sata >= maxSlots.sata) return;
        storageCounters.sata++;
    }

    selectedParts.storage.push(part);
    renderStorageCards();
    updateDropdown("storage", allData.storage);
    updateStorageCounter();
    renderBuildSummary();
}

function removeStorage(index) {
    const removed = selectedParts.storage.splice(index, 1)[0];
    if (!removed) return;

    const type = removed.type.toLowerCase();
    if ((type.includes("m.2") || type.includes("nvme"))) storageCounters.m2--;
    else storageCounters.sata--;

    renderStorageCards();
    updateDropdown("storage", allData.storage);
    updateStorageCounter();
    renderBuildSummary();
}

// =====================================================
// 🔹 Render storage stacked
// =====================================================
function renderStorageCards() {
    const container = document.getElementById("storageCard");
    if (!container) return;
    container.innerHTML = "";
    selectedParts.storage.forEach((part, idx) => renderPartCard(part, "storageCard", "storage", idx));
}

// =====================================================
// 🔹 Render part card
// =====================================================
function renderPartCard(part, cardId, type, storageIndex = null) {
    const card = document.getElementById(cardId);
    if (!card) return;

    if (type !== "storage") card.innerHTML = "";

    let imgSrc = part.image || 'images/placeholder.png';
    if (type === "cpus" && part.image) imgSrc = 'images/cpus/' + part.image;

    let specsHTML = "";
    if (type === "storage") {
        specsHTML = `
        <p>Brand: ${part.brand || "N/A"}</p>
        <p>Type: ${part.type || "N/A"}</p>
        <p>Capacity: ${part.capacity || "N/A"} GB</p>
        <p>Read Speed: ${part.read_speed || "N/A"} MB/s</p>
        <p>Write Speed: ${part.write_speed || "N/A"} MB/s</p>
        <p>Price: $${part.price || "N/A"}</p>
        ${part.link ? `<p><a href="${part.link}" target="_blank" class="text-blue-400 hover:underline">View Details</a></p>` : ""}
        <button onclick="removeStorage(${storageIndex})" class="mt-2 px-2 py-1 bg-red-600 text-white rounded hover:bg-red-500">Remove</button>
        `;
    } else {
        specsHTML = Object.entries(part).map(([k,v]) => `<p>${capitalize(k)}: ${v}</p>`).join("");
    }

    card.innerHTML += `
    <div class="bg-gray-900 border border-blue-500/40 rounded-xl p-4 flex items-start gap-4 mt-4">
    <img src="${imgSrc}" alt="${part.name}" class="w-24 h-24 object-contain">
    <div class="text-left">
    <h3 class="text-lg font-bold mb-2">${part.name}</h3>
    ${specsHTML}
    </div>
    </div>
    `;
}

// =====================================================
// =====================================================
// 🔹 Build summary
// =====================================================
function renderBuildSummary() {
    const summary = document.getElementById("buildSummary");
    if (!summary) return;
    summary.innerHTML = "";

    let total = 0;
    const order = ["cpus","motherboards","ram","gpus","storage","psus","cases"];
    const labelMap = { cpus:"CPU", gpus:"GPU", motherboards:"Motherboard", ram:"RAM", storage:"Storage", psus:"PSU", cases:"Case" };

    order.forEach(type => {
        if (type === "storage") {
            selectedParts.storage.forEach((s, i) => {
                const line = document.createElement("p");
                line.textContent = `${labelMap[type]} #${i+1}: ${s.name} - $${s.price||0}`;
                summary.appendChild(line);
                if (s.price) total += s.price;
            });
        } else if (selectedParts[type]) {
            const p = selectedParts[type];
            const line = document.createElement("p");
            line.textContent = `${labelMap[type]}: ${p.name} - $${p.price||0}`;
            summary.appendChild(line);
            if (p.price) total += p.price;
        }
    });

    if (total > 0) {
        const totalLine = document.createElement("p");
        totalLine.className = "font-bold text-green-400 mt-4";
        totalLine.textContent = `💰 Total Price: $${total}`;
        summary.appendChild(totalLine);
    }
}

// =====================================================
// 🔹 Redirect to summary page with selected parts
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
    const summarizeBtn = document.getElementById("summarizeBtn");
    if (!summarizeBtn) return;

    summarizeBtn.addEventListener("click", (e) => {
        e.preventDefault();

        // Build query string from selectedParts
        let params = new URLSearchParams();

        for (const key in selectedParts) {
            if (key === "storage") {
                // Multiple storage support: storage1, storage2, etc.
                selectedParts.storage.forEach((s, idx) => {
                    if (s && s.name) params.set(`${key}${idx+1}`, s.name);
                });
            } else if (selectedParts[key] && selectedParts[key].name) {
                params.set(key, selectedParts[key].name);
            }
        }

        // Redirect to summary.html with query params
        window.location.href = `summary.html?${params.toString()}`;
    });
});


// =====================================================
function updateStorageCounter() {
    const counter = document.getElementById("storageCounter");
    if (!counter) return;
    counter.innerHTML = `<p>M.2/NVMe: ${storageCounters.m2}/${maxSlots.m2}</p><p>SATA: ${storageCounters.sata}/${maxSlots.sata}</p>`;
}

function capitalize(str){ return str.charAt(0).toUpperCase() + str.slice(1); }

document.addEventListener("DOMContentLoaded", loadAllParts);
