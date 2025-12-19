const cpuList = document.getElementById("cpu-list");
const searchInput = document.getElementById("searchInput");
const brandFilter = document.getElementById("brandFilter");
const cpuCompareA = document.getElementById("cpuCompareA");
const cpuCompareB = document.getElementById("cpuCompareB");
const cpuADropdown = document.getElementById("cpuA-dropdown");
const cpuBDropdown = document.getElementById("cpuB-dropdown");
const compareBtn = document.getElementById("compareBtn");

let cpusData = [];
let filteredCpus = [];
let displayedCount = 0;
const LOAD_AMOUNT = 15;
const loadMoreBtn = document.createElement("button");
loadMoreBtn.innerHTML = 'Load More <span class="spinner hidden"></span>';
loadMoreBtn.className = "mt-6 px-6 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg neon-border hover:bg-blue-500 transition flex items-center justify-center gap-2";
const spinnerHTML = `<svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
</svg>`;
loadMoreBtn.querySelector(".spinner").innerHTML = spinnerHTML;

loadMoreBtn.addEventListener("click", async () => {
    const spinner = loadMoreBtn.querySelector(".spinner");
    spinner.classList.remove("hidden");
    loadMoreBtn.disabled = true;
    setTimeout(() => {
        renderCPUs(filteredCpus);
        spinner.classList.add("hidden");
        loadMoreBtn.disabled = false;
    }, 300);
});

async function loadCPUs() {
    try {
        cpuList.innerHTML = `<div class="col-span-full text-center py-8"><svg class="animate-spin h-10 w-10 mx-auto text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
        </svg></div>`;

        const res = await fetch("data/cpus.json");
        cpusData = await res.json();

        populateBrandFilter();
        filteredCpus = [...cpusData];
        displayedCount = 0;
        cpuList.innerHTML = "";
        renderCPUs(filteredCpus);
    } catch (err) {
        cpuList.innerHTML = `<p class="text-red-500 text-center">Failed to load CPU data.</p>`;
        console.error(err);
    }
}

function populateBrandFilter() {
    const brands = [...new Set(cpusData.map(cpu => cpu.brand))].sort();
    brands.forEach(brand => {
        const option = document.createElement("option");
        option.value = brand;
        option.textContent = brand;
        brandFilter.appendChild(option);
    });
}

function renderCPUs(cpus) {
    const nextCpus = cpus.slice(displayedCount, displayedCount + LOAD_AMOUNT);

    nextCpus.forEach(cpu => {
        const card = document.createElement("div");
        card.className = "bg-black bg-opacity-70 border border-blue-500 rounded-2xl p-4 shadow-lg flex flex-col items-center text-center hover:scale-105 transition-transform";
        card.innerHTML = `
        <img src="images/cpus/${cpu.image}" alt="${cpu.name}" class="w-32 h-32 object-contain mb-4">
        <h2 class="font-bold text-lg mb-1">
        <a href="${cpu.link}" target="_blank" class="hover:text-blue-400 transition-colors">${cpu.name}</a>
        </h2>
        <p class="text-gray-400 mb-1">Brand: ${cpu.brand}</p>
        <p class="text-gray-400 mb-1">Cores/Threads: ${cpu.cores}/${cpu.threads}</p>
        <p class="text-gray-400 mb-1">Base/Boost: ${cpu.base_clock} / ${cpu.boost_clock} GHz</p>
        <p class="text-gray-400 mb-1">Cache: L1 ${cpu.l1_cache}, L2 ${cpu.l2_cache}, L3 ${cpu.l3_cache}</p>
        <p class="text-blue-400 font-bold text-lg mt-2">Benchmark: ${cpu.score.toLocaleString()}</p>
        `;
        cpuList.appendChild(card);
    });
    displayedCount += nextCpus.length;
    if (displayedCount < cpus.length) {
        if (!cpuList.contains(loadMoreBtn)) cpuList.appendChild(loadMoreBtn);
    } else {
        loadMoreBtn.remove();
    }

    if (!cpus.length) cpuList.innerHTML = `<p class="text-gray-400 text-center col-span-full">No CPUs found.</p>`;
}
function createDropdownOptions(input, dropdown) {
    dropdown.innerHTML = '<div class="flex justify-center p-2"><svg class="animate-spin h-5 w-5 text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path></svg></div>';
    dropdown.classList.remove("hidden");

    setTimeout(() => {
        dropdown.innerHTML = "";
        const searchText = input.value.toLowerCase();
        const brand = brandFilter.value.toLowerCase();

        const filtered = cpusData.filter(cpu =>
        cpu.name.toLowerCase().includes(searchText) &&
        (brand ? cpu.brand.toLowerCase() === brand : true)
        ).slice(0, 5);

        filtered.forEach(cpu => {
            const div = document.createElement("div");
            div.className = "p-2 hover:bg-blue-500 cursor-pointer";
            div.textContent = cpu.name;
            div.addEventListener("click", () => {
                input.value = cpu.name;
                dropdown.classList.add("hidden");
            });
            dropdown.appendChild(div);
        });

        filtered.length ? dropdown.classList.remove("hidden") : dropdown.classList.add("hidden");
    }, 200);
}
cpuCompareA.addEventListener("focus", () => createDropdownOptions(cpuCompareA, cpuADropdown));
cpuCompareB.addEventListener("focus", () => createDropdownOptions(cpuCompareB, cpuBDropdown));
cpuCompareA.addEventListener("input", () => createDropdownOptions(cpuCompareA, cpuADropdown));
cpuCompareB.addEventListener("input", () => createDropdownOptions(cpuCompareB, cpuBDropdown));

document.addEventListener("click", e => {
    if(!cpuCompareA.contains(e.target) && !cpuADropdown.contains(e.target)) cpuADropdown.classList.add("hidden");
    if(!cpuCompareB.contains(e.target) && !cpuBDropdown.contains(e.target)) cpuBDropdown.classList.add("hidden");
});
searchInput.addEventListener("input", () => {
    const searchText = searchInput.value.toLowerCase();
    const brand = brandFilter.value;
    filteredCpus = cpusData.filter(cpu => (brand ? cpu.brand === brand : true) && cpu.name.toLowerCase().includes(searchText));
    displayedCount = 0;
    cpuList.innerHTML = "";
    renderCPUs(filteredCpus);
});
brandFilter.addEventListener("change", () => searchInput.dispatchEvent(new Event("input")));
compareBtn.addEventListener("click", () => {
    const cpuA = cpuCompareA.value;
    const cpuB = cpuCompareB.value;
    if (!cpuA || !cpuB) {
        alert("Please select both CPUs to compare!");
        return;
    }
    window.location.href = `compare_cpu.html?cpu1=${encodeURIComponent(cpuA)}&cpu2=${encodeURIComponent(cpuB)}`;
});
loadCPUs();
