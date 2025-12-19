// scripts/cpu_charts.js

let cpus = [];
let clockChart, cacheChartA, cacheChartB, valueChart;
let sortByValue = false; // NEW: Add sort state tracking
let resizeTimeout; // For resize handling

// Store event listeners for cleanup
let cpuAListener, cpuBListener, swapListener, shareListener, toggleSortListener;

// --- utils ---
function getQueryParam(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

function setQueryParams(cpuA, cpuB) {
    const params = new URLSearchParams(window.location.search);
    params.set("cpu1", cpuA);
    params.set("cpu2", cpuB);
    // Remove any old/conflicting parameters
    params.delete("cpu");
    params.delete("cpuA");
    params.delete("cpuB");
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    history.replaceState(null, "", newUrl);
}

function setStatus(msg, color = "text-red-400") {
    const el = document.getElementById("statusMsg");
    if (!el) return;
    el.className = `text-sm ${color} text-center mb-4`;
    el.textContent = msg || "";
}

// --- validate CPU data structure ---
function validateCPU(cpu) {
    const required = ['name', 'base_clock', 'boost_clock', 'l1_cache', 'l2_cache', 'l3_cache', 'score', 'price'];
    const valid = required.every(prop => {
        if (!(prop in cpu)) {
            console.warn(`CPU ${cpu.name || 'unknown'} missing property: ${prop}`);
            return false;
        }
        return true;
    });
    return valid;
}

// --- load CPUs from JSON ---
async function loadCPUs() {
    try {
        const res = await fetch("data/cpus.json");
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        const data = await res.json();

        if (!Array.isArray(data) || data.length === 0) {
            throw new Error("Empty or invalid CPU list");
        }

        // Validate and filter CPUs
        cpus = data.filter(cpu => {
            if (!cpu.name) {
                console.warn("CPU entry missing name, skipping");
                return false;
            }
            if (!validateCPU(cpu)) {
                console.warn(`Invalid CPU data for: ${cpu.name}`);
                return false;
            }
            return true;
        });

        if (cpus.length === 0) {
            throw new Error("No valid CPUs found in data");
        }

        console.log(`Loaded ${cpus.length} valid CPUs`);
        populateCPUSelects();
        updateCharts(); // initial render
        setStatus("");
    } catch (err) {
        console.error("Failed to load CPUs:", err);
        setStatus("Failed to load CPUs: " + err.message);
    }
}

// --- populate selects, respecting URL params ---
function populateCPUSelects() {
    const cpuASelect = document.getElementById("cpuA");
    const cpuBSelect = document.getElementById("cpuB");

    if (!cpuASelect || !cpuBSelect) {
        setStatus("Missing CPU select elements in the page.");
        return;
    }

    // Clear existing options
    cpuASelect.innerHTML = "";
    cpuBSelect.innerHTML = "";

    // Get URL parameters (support both old and new parameter names)
    const cpuAFromUrl = getQueryParam("cpu1") || getQueryParam("cpuA");
    const cpuBFromUrl = getQueryParam("cpu2") || getQueryParam("cpuB");

    // Add options
    cpus.forEach(cpu => {
        const optA = document.createElement("option");
        optA.value = cpu.name;
        optA.textContent = cpu.name;
        cpuASelect.appendChild(optA);

        const optB = document.createElement("option");
        optB.value = cpu.name;
        optB.textContent = cpu.name;
        cpuBSelect.appendChild(optB);
    });

    // Apply selection logic
    let cpuAValue = "Intel Core i9-13900K"; // default
    let cpuBValue = "AMD Ryzen 9 7950X"; // default

    if (cpuAFromUrl && cpus.some(c => c.name === cpuAFromUrl)) {
        cpuAValue = cpuAFromUrl;
    }
    if (cpuBFromUrl && cpus.some(c => c.name === cpuBFromUrl)) {
        cpuBValue = cpuBFromUrl;
    }

    // Make sure we don't select the same CPU for both
    if (cpuAValue === cpuBValue && cpus.length > 1) {
        cpuBValue = cpus.find(c => c.name !== cpuAValue)?.name || cpus[0].name;
    }

    cpuASelect.value = cpuAValue;
    cpuBSelect.value = cpuBValue;

    // Sync URL to reflect what's actually selected
    setQueryParams(cpuASelect.value, cpuBSelect.value);

    // Remove old event listeners
    if (cpuAListener) cpuASelect.removeEventListener("change", cpuAListener);
    if (cpuBListener) cpuBSelect.removeEventListener("change", cpuBListener);

    // Add new event listeners
    cpuAListener = handleSelectionChange;
    cpuBListener = handleSelectionChange;
    cpuASelect.addEventListener("change", cpuAListener);
    cpuBSelect.addEventListener("change", cpuBListener);

    // Swap button
    const swapBtn = document.getElementById("swapBtn");
    if (swapBtn) {
        if (swapListener) swapBtn.removeEventListener("click", swapListener);
        swapListener = () => {
            const a = cpuASelect.value;
            cpuASelect.value = cpuBSelect.value;
            cpuBSelect.value = a;
            handleSelectionChange();
        };
        swapBtn.addEventListener("click", swapListener);
    }

    // Share button
    const shareBtn = document.getElementById("shareBtn") ||
    document.querySelector("button[aria-label='Share Comparison']");
    if (shareBtn) {
        if (shareListener) shareBtn.removeEventListener("click", shareListener);
        shareListener = () => {
            const url = window.location.href;
            navigator.clipboard
            .writeText(url)
            .then(() => {
                setStatus("✅ Comparison link copied!", "text-green-400");
                setTimeout(() => setStatus(""), 3000);
            })
            .catch(() => setStatus("Could not copy link.", "text-yellow-400"));
        };
        shareBtn.addEventListener("click", shareListener);
    }

    // Toggle Sort button
    const toggleSortBtn = document.getElementById("toggleSort");
    if (toggleSortBtn) {
        if (toggleSortListener) toggleSortBtn.removeEventListener("click", toggleSortListener);
        toggleSortListener = () => {
            sortByValue = !sortByValue;
            updateCharts();
        };
        toggleSortBtn.addEventListener("click", toggleSortListener);
        // Update button text based on current sort state
        toggleSortBtn.innerHTML = `<i class="fas fa-sort"></i> ${sortByValue ? "Showing highest value first" : "Default order"}`;
    }
}

function handleSelectionChange() {
    const cpuAName = document.getElementById("cpuA").value;
    const cpuBName = document.getElementById("cpuB").value;
    setQueryParams(cpuAName, cpuBName);
    updateCharts();
}

// --- update all charts ---
function updateCharts() {
    const cpuAName = document.getElementById("cpuA")?.value;
    const cpuBName = document.getElementById("cpuB")?.value;

    if (!cpuAName || !cpuBName) {
        setStatus("Please select CPUs to compare.");
        return;
    }

    const cpuA = cpus.find(c => c.name === cpuAName);
    const cpuB = cpus.find(c => c.name === cpuBName);

    if (!cpuA || !cpuB) {
        setStatus("Selected CPUs not found in data.");
        return;
    }

    setStatus("");

    renderClockChart(cpuA, cpuB);
    renderCacheCharts(cpuA, cpuB);
    renderValueChart(cpuA, cpuB);
}

// --- Safe chart destruction ---
function destroyChart(chart) {
    if (chart && typeof chart.destroy === 'function') {
        try {
            chart.destroy();
        } catch (e) {
            console.warn("Error destroying chart:", e);
        }
    }
}

// --- Clock Speed Chart ---
function renderClockChart(cpuA, cpuB) {
    const canvas = document.getElementById("clockChart");
    if (!canvas) {
        console.warn("Clock chart canvas not found");
        return;
    }

    try {
        const ctx = canvas.getContext("2d");
        if (!ctx) {
            console.error("Failed to get canvas context for clock chart");
            return;
        }

        destroyChart(clockChart);

        // FIX: Set explicit height
        canvas.style.height = '300px';

        clockChart = new Chart(ctx, {
            type: "bar",
            data: {
                labels: ["Base Clock", "Boost Clock"],
                datasets: [
                    {
                        label: cpuA.name,
                        data: [cpuA.base_clock, cpuA.boost_clock],
                        backgroundColor: "rgba(96,165,250,0.7)",
                               borderColor: "rgba(96,165,250,1)",
                               borderWidth: 1
                    },
                    {
                        label: cpuB.name,
                        data: [cpuB.base_clock, cpuB.boost_clock],
                        backgroundColor: "rgba(244,114,182,0.7)",
                               borderColor: "rgba(244,114,182,1)",
                               borderWidth: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: "#e6e9ef" }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + context.parsed.y.toFixed(2) + ' GHz';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: "GHz", color: "#e6e9ef" },
                        ticks: { color: "#e6e9ef" }
                    },
                    x: {
                        ticks: { color: "#e6e9ef" }
                    }
                }
            }
        });
    } catch (error) {
        console.error("Error rendering clock chart:", error);
        setStatus("Failed to render clock speed chart");
    }
}

// --- Cache Charts ---
function renderCacheCharts(cpuA, cpuB) {
    const labels = ["L1", "L2", "L3"];
    const elA = document.getElementById("cacheChartA");
    const elB = document.getElementById("cacheChartB");

    if (!elA || !elB) {
        console.warn("Cache chart canvases not found");
        return;
    }

    try {
        const ctxA = elA.getContext("2d");
        const ctxB = elB.getContext("2d");

        if (!ctxA || !ctxB) {
            console.error("Failed to get canvas context for cache charts");
            return;
        }

        destroyChart(cacheChartA);
        destroyChart(cacheChartB);

        // FIX: Set explicit heights
        elA.style.height = '300px';
        elB.style.height = '300px';

        const chartOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: "#e6e9ef" }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + context.parsed + ' KB';
                        }
                    }
                }
            }
        };

        cacheChartA = new Chart(ctxA, {
            type: "pie",
            data: {
                labels,
                datasets: [{
                    data: [cpuA.l1_cache, cpuA.l2_cache, cpuA.l3_cache],
                    backgroundColor: ["#60a5fa", "#34d399", "#f472b6"],
                    borderColor: "#1f2937",
                    borderWidth: 2
                }]
            },
            options: chartOptions
        });

        cacheChartB = new Chart(ctxB, {
            type: "pie",
            data: {
                labels,
                datasets: [{
                    data: [cpuB.l1_cache, cpuB.l2_cache, cpuB.l3_cache],
                    backgroundColor: ["#60a5fa", "#34d399", "#f472b6"],
                    borderColor: "#1f2937",
                    borderWidth: 2
                }]
            },
            options: chartOptions
        });

        // Update titles
        const titleA = document.getElementById("cacheTitleA");
        const titleB = document.getElementById("cacheTitleB");
        if (titleA) titleA.textContent = cpuA.name;
        if (titleB) titleB.textContent = cpuB.name;

        // Update delta text - ENHANCED with color coding
        const delta = document.getElementById("cacheDelta");
        if (delta) {
            delta.innerHTML = `
            <span class="text-blue-400">L1:</span> ${cpuA.l1_cache}KB vs ${cpuB.l1_cache}KB &nbsp;|&nbsp;
            <span class="text-green-400">L2:</span> ${cpuA.l2_cache}KB vs ${cpuB.l2_cache}KB &nbsp;|&nbsp;
            <span class="text-pink-400">L3:</span> ${cpuA.l3_cache}KB vs ${cpuB.l3_cache}KB
            `;
        }
    } catch (error) {
        console.error("Error rendering cache charts:", error);
        setStatus("Failed to render cache charts");
    }
}

// --- Value Chart ---
function renderValueChart(cpuA, cpuB) {
    const canvas = document.getElementById("valueChart");
    if (!canvas) {
        console.warn("Value chart canvas not found");
        return;
    }

    try {
        const ctx = canvas.getContext("2d");
        if (!ctx) {
            console.error("Failed to get canvas context for value chart");
            return;
        }

        destroyChart(valueChart);

        // FIX: Set explicit height
        canvas.style.height = '300px';

        const valA = safeValue(cpuA.score, cpuA.price);
        const valB = safeValue(cpuB.score, cpuB.price);

        // MODIFIED: Support sorting based on value
        let labels, data, backgroundColor, borderColor;

        if (sortByValue) {
            // Sort by performance per dollar value
            const sortedData = [
                { name: cpuA.name, value: valA, bg: "rgba(96,165,250,0.7)", border: "rgba(96,165,250,1)" },
                { name: cpuB.name, value: valB, bg: "rgba(244,114,182,0.7)", border: "rgba(244,114,182,1)" }
            ].sort((a, b) => b.value - a.value); // Sort high to low

            labels = sortedData.map(item => item.name);
            data = sortedData.map(item => item.value);
            backgroundColor = sortedData.map(item => item.bg);
            borderColor = sortedData.map(item => item.border);
        } else {
            // Use original order
            labels = [cpuA.name, cpuB.name];
            data = [valA, valB];
            backgroundColor = ["rgba(96,165,250,0.7)", "rgba(244,114,182,0.7)"];
            borderColor = ["rgba(96,165,250,1)", "rgba(244,114,182,1)"];
        }

        valueChart = new Chart(ctx, {
            type: "bar",
            data: {
                labels: labels,
                datasets: [{
                    label: "Performance per Dollar",
                    data: data,
                    backgroundColor: backgroundColor,
                    borderColor: borderColor,
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return 'Score/$: ' + context.parsed.y.toFixed(2);
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: "Score per Dollar", color: "#e6e9ef" },
                        ticks: { color: "#e6e9ef" }
                    },
                    x: {
                        ticks: {
                            color: "#e6e9ef",
                            maxRotation: 45,
                            minRotation: 0
                        }
                    }
                }
            }
        });

        // Add price info below chart
        const priceInfo = document.getElementById("priceInfo");
        if (priceInfo) {
            priceInfo.innerHTML = `
            <div class="text-sm text-gray-400 mt-2">
            ${cpuA.name}: $${cpuA.price} (Score: ${cpuA.score.toLocaleString()}) |
            ${cpuB.name}: $${cpuB.price} (Score: ${cpuB.score.toLocaleString()})
            </div>
            `;
        }

        // NEW: Update the toggle sort button text
        const toggleSortBtn = document.getElementById("toggleSort");
        if (toggleSortBtn) {
            toggleSortBtn.innerHTML = `<i class="fas fa-sort"></i> ${sortByValue ? "Showing highest value first" : "Default order"}`;
        }
    } catch (error) {
        console.error("Error rendering value chart:", error);
        setStatus("Failed to render value chart");
    }
}

// --- Utility function for safe division ---
function safeValue(score, price) {
    const s = Number(score);
    const p = Number(price);
    if (!isFinite(s) || !isFinite(p) || p <= 0) {
        console.warn(`Invalid score/price: score=${score}, price=${price}`);
        return 0;
    }
    return s / p;
}

// --- Initialize on page load ---
document.addEventListener("DOMContentLoaded", () => {
    console.log("CPU Charts initializing...");

    // FIX: Add CSS to prevent chart shrinking
    const style = document.createElement('style');
    style.textContent = `
    .chart-wrapper canvas {
        min-height: 250px !important;
    }
    #clockChart, #valueChart, #cacheChartA, #cacheChartB {
    min-height: 250px !important;
    height: 300px !important; /* Force height */
    }
    /* Fix parent container heights */
    .chart-wrapper {
        min-height: 300px;
    }
    `;
    document.head.appendChild(style);

    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        setStatus("Chart.js library not loaded. Please include Chart.js before this script.");
        console.error("Chart.js is not loaded");
        return;
    }

    // Set Chart.js defaults for dark theme
    Chart.defaults.color = '#e6e9ef';
    Chart.defaults.borderColor = '#374151';

    loadCPUs();

    // FIX: Add window resize handler to redraw charts
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            console.log("Window resized, redrawing charts");
            updateCharts();
        }, 250); // Wait 250ms after resize stops
    });
});

// --- Cleanup on page unload ---
window.addEventListener('beforeunload', () => {
    // Destroy all charts to prevent memory leaks
    destroyChart(clockChart);
    destroyChart(cacheChartA);
    destroyChart(cacheChartB);
    destroyChart(valueChart);

    // Remove resize listener
    window.removeEventListener('resize', () => {
        clearTimeout(resizeTimeout);
    });
});
