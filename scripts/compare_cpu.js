const menu_Toggle = document.getElementById("menuToggle");
const Mobile_MENU = document.getElementById("mobileMenu");
menu_Toggle.addEventListener("click", () => {
    Mobile_MENU.classList.toggle("hidden");
});

document.addEventListener("DOMContentLoaded", () => {
    const LOADING_indicator = document.getElementById("loadingIndicator");
    if (LOADING_indicator) {
        LOADING_indicator.classList.remove("hidden");
    }

    const Check_CpusLoaded = setInterval(() => {
        if (typeof cpus !== 'undefined' && cpus.length > 0) {
            clearInterval(Check_CpusLoaded);
            if (LOADING_indicator) {
                LOADING_indicator.classList.add("hidden");
            }
            Update_CPU_Cards();
            update_QuickStats();
            UPDATE_specsTable();
            Update_recommendation();
        }
    }, 100);

    function Update_CPU_Cards() {
        const cards_CONTAINER = document.getElementById("cpuCards");
        if (!cards_CONTAINER) {
            return;
        }

        const CPU_A_name = document.getElementById("cpuA")?.value;
        const cpuB_Name = document.getElementById("cpuB")?.value;
        const cpu_A = cpus.find(function(C) {
            return C.name === CPU_A_name;
        });
        const CPU_b = cpus.find(c => c.name === cpuB_Name);

        if (!cpu_A || !CPU_b) {
            return;
        }

        cards_CONTAINER.innerHTML = Render_CpuCard(cpu_A, "A") + Render_CpuCard(CPU_b, "B");
    }

    function Render_CpuCard(CPU_object, LABEL) {
        const Score = Number(CPU_object.score) || 0;
        const width_PCT = Math.min(100, (Score / 25000) * 100).toFixed(1);
        const VALUE_score = Safe_Value(CPU_object.score, CPU_object.price);

        return `
        <div class="cpu-card p-6 flex flex-col">
        <div class="flex justify-between items-start mb-4">
        <h2 class="text-2xl font-bold">${CPU_object.name}</h2>
        <div class="text-gray-400 text-sm">CPU ${LABEL}</div>
        </div>
        <div class="flex-1">
        <div class="spec-item">
        <div class="text-gray-400 mb-1">Performance Score</div>
        <div class="progress-bar mb-1">
        <div class="progress-fill" style="width: ${width_PCT}%"></div>
        </div>
        <div class="text-right text-sm">${Score.toLocaleString()} pts</div>
        </div>
        <div class="spec-item">
        <div class="text-gray-400 mb-1">Base / Boost Clock</div>
        <div class="text-xl">${CPU_object.base_clock || "-"} / ${CPU_object.boost_clock || "-"} GHz</div>
        </div>
        <div class="spec-item">
        <div class="text-gray-400 mb-1">Cores / Threads</div>
        <div class="text-xl">${CPU_object.cores || "-"} / ${CPU_object.threads || "-"}</div>
        </div>
        <div class="spec-item">
        <div class="text-gray-400 mb-1">TDP</div>
        <div class="text-xl">${CPU_object.tdp || "-"}W</div>
        </div>
        <div class="spec-item">
        <div class="text-gray-400 mb-1">Price</div>
        <div class="text-xl">$${CPU_object.price ? CPU_object.price.toLocaleString() : "-"}</div>
        </div>
        <div class="spec-item">
        <div class="text-gray-400 mb-1">Value (pts/$)</div>
        <div class="text-xl">${VALUE_score}</div>
        </div>
        </div>
        </div>`;
    }

    function update_QuickStats() {
        const Stats_Container = document.getElementById("quickStats");
        if (!Stats_Container) {
            return;
        }

        const cpuA_NAME = document.getElementById("cpuA")?.value;
        const CPU_B_name = document.getElementById("cpuB")?.value;
        const CPU_a = cpus.find(function(cpu_item) {
            return cpu_item.name === cpuA_NAME;
        });
        const cpu_B = cpus.find(C => C.name === CPU_B_name);

        if (!CPU_a || !cpu_B) {
            return;
        }

        const STATS = Stats_Container.querySelectorAll(".text-2xl.font-bold");
        if (STATS.length >= 4) {
            const score_A = Number(CPU_a.score) || 0;
            const SCORE_b = Number(cpu_B.score) || 0;
            STATS[0].textContent = `${score_A.toLocaleString()} vs ${SCORE_b.toLocaleString()}`;
            STATS[1].textContent = `$${CPU_a.price || "-"} vs $${cpu_B.price || "-"}`;
            STATS[2].textContent = `${CPU_a.tdp || "-"}W vs ${cpu_B.tdp || "-"}W`;
            STATS[3].textContent = `${Safe_Value(CPU_a.score, CPU_a.price)} vs ${Safe_Value(cpu_B.score, cpu_B.price)}`;
        }
    }

    function UPDATE_specsTable() {
        const TABLE = document.getElementById("specsTable");
        const header_A = document.getElementById("specHeaderA");
        const Header_B = document.getElementById("specHeaderB");
        if (!TABLE) {
            return;
        }

        const CPU_a_name = document.getElementById("cpuA")?.value;
        const cpuBname = document.getElementById("cpuB")?.value;
        const cpuA = cpus.find(c => c.name === CPU_a_name);
        const CPU_B = cpus.find(function(CPU) {
            return CPU.name === cpuBname;
        });

        if (!cpuA || !CPU_B) {
            return;
        }

        if (header_A) {
            header_A.textContent = cpuA.name;
        }
        if (Header_B) {
            Header_B.textContent = CPU_B.name;
        }

        TABLE.innerHTML = `
        <tr class="border-b border-gray-800">
        <td class="py-3 px-4">Brand</td>
        <td class="text-right py-3 px-4">${cpuA.brand || "-"}</td>
        <td class="text-right py-3 px-4">${CPU_B.brand || "-"}</td>
        </tr>
        <tr class="border-b border-gray-800">
        <td class="py-3 px-4">Cores / Threads</td>
        <td class="text-right py-3 px-4">${cpuA.cores || "-"} / ${cpuA.threads || "-"}</td>
        <td class="text-right py-3 px-4">${CPU_B.cores || "-"} / ${CPU_B.threads || "-"}</td>
        </tr>
        <tr class="border-b border-gray-800">
        <td class="py-3 px-4">Base Clock</td>
        <td class="text-right py-3 px-4">${cpuA.base_clock || "-"} GHz</td>
        <td class="text-right py-3 px-4">${CPU_B.base_clock || "-"} GHz</td>
        </tr>
        <tr class="border-b border-gray-800">
        <td class="py-3 px-4">Boost Clock</td>
        <td class="text-right py-3 px-4">${cpuA.boost_clock || "-"} GHz</td>
        <td class="text-right py-3 px-4">${CPU_B.boost_clock || "-"} GHz</td>
        </tr>
        <tr class="border-b border-gray-800">
        <td class="py-3 px-4">L1 Cache</td>
        <td class="text-right py-3 px-4">${cpuA.l1_cache || "-"} KB</td>
        <td class="text-right py-3 px-4">${CPU_B.l1_cache || "-"} KB</td>
        </tr>
        <tr class="border-b border-gray-800">
        <td class="py-3 px-4">L2 Cache</td>
        <td class="text-right py-3 px-4">${cpuA.l2_cache || "-"} KB</td>
        <td class="text-right py-3 px-4">${CPU_B.l2_cache || "-"} KB</td>
        </tr>
        <tr class="border-b border-gray-800">
        <td class="py-3 px-4">L3 Cache</td>
        <td class="text-right py-3 px-4">${cpuA.l3_cache || "-"} KB</td>
        <td class="text-right py-3 px-4">${CPU_B.l3_cache || "-"} KB</td>
        </tr>
        <tr class="border-b border-gray-800">
        <td class="py-3 px-4">TDP</td>
        <td class="text-right py-3 px-4">${cpuA.tdp || "-"} W</td>
        <td class="text-right py-3 px-4">${CPU_B.tdp || "-"} W</td>
        </tr>
        <tr>
        <td class="py-3 px-4">Socket</td>
        <td class="text-right py-3 px-4">${cpuA.socket || "-"}</td>
        <td class="text-right py-3 px-4">${CPU_B.socket || "-"}</td>
        </tr>
        `;
    }

    function Update_recommendation() {
        const REC_box = document.getElementById("recommendationContent");
        if (!REC_box) {
            return;
        }

        const cpuA_name = document.getElementById("cpuA")?.value;
        const CPU_b_NAME = document.getElementById("cpuB")?.value;
        const CPU_A = cpus.find(function(c) {
            return c.name === cpuA_name;
        });
        const cpu_b = cpus.find(C => C.name === CPU_b_NAME);

        if (!CPU_A || !cpu_b) {
            return;
        }

        const score_DIFF = (Number(CPU_A.score) || 0) - (Number(cpu_b.score) || 0);
        const PRICE_diff = (Number(CPU_A.price) || 0) - (Number(cpu_b.price) || 0);
        const value_A = safeValueNum(CPU_A.score, CPU_A.price);
        const VALUE_B = safeValueNum(cpu_b.score, cpu_b.price);
        const Value_Diff = value_A - VALUE_B;

        let Better_CPU, REASON;

        if (score_DIFF > 1000 && PRICE_diff < 50) {
            Better_CPU = CPU_A.name;
            REASON = "offers significantly better performance for nearly the same price";
        } else if (score_DIFF < -1000 && PRICE_diff > 50) {
            Better_CPU = cpu_b.name;
            REASON = "offers significantly better performance for not much more money";
        } else if (Value_Diff > 0.2) {
            Better_CPU = CPU_A.name;
            REASON = "offers better value (performance per dollar)";
        } else if (Value_Diff < -0.2) {
            Better_CPU = cpu_b.name;
            REASON = "offers better value (performance per dollar)";
        } else if (score_DIFF > 0) {
            Better_CPU = CPU_A.name;
            REASON = "has slightly better performance";
        } else {
            Better_CPU = cpu_b.name;
            REASON = "has slightly better performance";
        }

        REC_box.innerHTML = `
        <i class="fas fa-trophy text-5xl text-yellow-400 mb-4"></i>
        <h3 class="text-xl font-bold mb-2">We recommend the <span class="text-purple-400">${Better_CPU}</span></h3>
        <p class="text-gray-300 max-w-md mx-auto">The ${Better_CPU} ${REASON}.</p>
        `;
    }

    const cpuA_SELECT = document.getElementById("cpuA");
    const CPU_B_select = document.getElementById("cpuB");

    if (cpuA_SELECT && CPU_B_select) {
        cpuA_SELECT.addEventListener("change", () => {
            Update_CPU_Cards();
            update_QuickStats();
            UPDATE_specsTable();
            Update_recommendation();
        });

        CPU_B_select.addEventListener("change", () => {
            Update_CPU_Cards();
            update_QuickStats();
            UPDATE_specsTable();
            Update_recommendation();
        });
    }

    function Safe_Value(SCORE, price) {
        const S = Number(SCORE);
        const P = Number(price);
        if (!isFinite(S) || !isFinite(P) || P <= 0) {
            return "N/A";
        }
        return (S / P).toFixed(2);
    }

    function safeValueNum(Score, PRICE) {
        const s = Number(Score);
        const p = Number(PRICE);
        if (!isFinite(s) || !isFinite(p) || p <= 0) {
            return 0;
        }
        return s / p;
    }
});
