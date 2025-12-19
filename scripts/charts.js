window.addEventListener("DOMContentLoaded", function () {
    const CTX_clock = document.getElementById("clockChart").getContext("2d");
    const ctx_VRAM = document.getElementById("vramChart").getContext("2d");

    const Clock_CHART = new Chart(CTX_clock, {
        type: "bar",
        data: {
            labels: ["GPU 1", "GPU 2"],
            datasets: [{
                label: "Core Clock (MHz)",
                                  data: [parseInt(gpu1.coreClock), parseInt(gpu2.coreClock)],
                                  backgroundColor: ["#05d9e8", "#ff2a6d"]
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });

    const VRAM_chart = new Chart(ctx_VRAM, {
        type: "bar",
        data: {
            labels: ["GPU 1", "GPU 2"],
            datasets: [{
                label: "VRAM (GB)",
                                 data: [parseInt(gpu1.vram), parseInt(gpu2.vram)],
                                 backgroundColor: ["#d300c5", "#00ff85"]
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
});
