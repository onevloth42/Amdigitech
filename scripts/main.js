document.addEventListener("DOMContentLoaded", () => {
    const GPU_list = document.getElementById("gpuList");
    const brand_Filter = document.getElementById("brandFilter");
    const SortFilter = document.getElementById("sortFilter") || document.getElementById("sort") || null;
    const search_input1 = document.getElementById("searchInput1");
    const SearchInput2 = document.getElementById("searchInput2");
    const SUGGESTIONS1 = document.getElementById("suggestions1");
    const suggestions_2 = document.getElementById("suggestions2");
    const compare_BUTTON = document.getElementById("compareButton");
    const Reset_Button = document.getElementById("resetButton");
    const comparison_result = document.getElementById("comparisonResult");

    const MODAL = document.getElementById("linkWarningModal");
    const modal_LinkTarget = document.getElementById("modalLinkTarget");
    const cancel_redirect = document.getElementById("cancelRedirect");
    const ConfirmRedirect = document.getElementById("confirmRedirect");
    let pending_URL = null;

    let GPU_array = [];
    let displayed_COUNT = 0;
    const ITEMS_perPage = 12;
    let is_Animating = false;

    const LoadMoreBTN = document.createElement("button");
    LoadMoreBTN.textContent = "Load More";
    LoadMoreBTN.className = "btn btn-cyber mx-auto mt-6 px-6 py-2 press-start block";

    const SPINNER_element = document.createElement("div");
    SPINNER_element.id = "gpu-loading-spinner";
    SPINNER_element.style.display = "none";
    SPINNER_element.style.width = "18px";
    SPINNER_element.style.height = "18px";
    SPINNER_element.style.border = "3px solid rgba(255,255,255,0.18)";
    SPINNER_element.style.borderTop = "3px solid #00fff2";
    SPINNER_element.style.borderRadius = "50%";
    SPINNER_element.style.margin = "12px auto";
    SPINNER_element.style.boxSizing = "border-box";
    if (GPU_list && GPU_list.parentNode) {
        GPU_list.parentNode.insertBefore(SPINNER_element, GPU_list);
    }

    const spinner_STYLE = document.createElement("style");
    spinner_STYLE.textContent = `
    @keyframes adg-spin { to { transform: rotate(360deg); } }
    #gpu-loading-spinner { animation: adg-spin 0.7s linear infinite; }
    `;
    document.head.appendChild(spinner_STYLE);

    fetch("data/gpus.json")
    .then(response => {
        if (!response.ok) {
            throw new Error("Could not load gpus.json");
        }
        return response.json();
    })
    .then(DATA => {
        GPU_array = DATA;
        Render_GPUs(true);
    })
    .catch(ERROR => {
        console.error("ERROR loading GPU data:", ERROR);
        if (GPU_list) {
            GPU_list.innerHTML = `<p class="text-red-500">Failed to load GPU data.</p>`;
        }
    });

    function get_FilteredSortedList() {
        const selected_BRAND = brand_Filter?.value || "";
        let LIST = selected_BRAND ? GPU_array.filter(function(gpu_item) {
            return gpu_item.brand === selected_BRAND;
        }) : [...GPU_array];
        const sort_BY = SortFilter ? SortFilter.value : "";

        return LIST.slice().sort((GPU_a, GPU_b) => {
            switch (sort_BY) {
                case "price-desc":
                    return (GPU_b.price ?? 0) - (GPU_a.price ?? 0);
                case "price-asc":
                    return (GPU_a.price ?? 0) - (GPU_b.price ?? 0);
                case "perf-desc":
                    return (GPU_b.benchmark ?? 0) - (GPU_a.benchmark ?? 0);
                case "perf-asc":
                    return (GPU_a.benchmark ?? 0) - (GPU_b.benchmark ?? 0);
                case "date-desc":
                    return new Date(GPU_b.release_date) - new Date(GPU_a.release_date);
                case "date-asc":
                    return new Date(GPU_a.release_date) - new Date(GPU_b.release_date);
                default:
                    return (GPU_b.benchmark ?? 0) - (GPU_a.benchmark ?? 0);
            }
        });
    }

    function Create_GPU_Element(GPU_object) {
        const CURRENT_year = new Date().getFullYear();
        const Value = GPU_object.price ? (GPU_object.benchmark / GPU_object.price).toFixed(2) : "N/A";
        const years_OLD = GPU_object.release_date ? (CURRENT_year - parseInt(GPU_object.release_date, 10)) : "N/A";

        const wrapper_DIV = document.createElement("div");
        wrapper_DIV.className = "gpu-card block border border-neon-blue rounded p-4 bg-dark-bg gpu-fade opacity-0 hover:scale-[1.02] transition-all";

        wrapper_DIV.innerHTML = `
        <div class="flex justify-between items-start gap-4">
        <div class="flex-1">
        <h2 class="text-xl mb-2">
        <a href="${GPU_object.url || '#'}" target="_blank" rel="nofollow noopener noreferrer" class="gpu-name-link">
        ${GPU_object.name}
        </a>
        </h2>
        <p><strong>Brand:</strong> ${GPU_object.brand ?? "N/A"}</p>
        <p><strong>VRAM:</strong> ${GPU_object.vram ?? "N/A"} GB</p>
        <p><strong>Base Clock:</strong> ${GPU_object.base_clock ?? "N/A"} MHz</p>
        <p><strong>Boost Clock:</strong> ${GPU_object.boost_clock ?? "N/A"} MHz</p>
        <p><strong>TDP:</strong> ${GPU_object.tdp ?? "N/A"} W</p>
        <p><strong>Benchmark:</strong> ${GPU_object.benchmark ?? "N/A"} pts</p>
        <p><strong>Price:</strong> $${GPU_object.price ?? 'N/A'}</p>
        <p><strong>Value:</strong> ${Value} pts/$</p>
        <p><strong>Release Age:</strong> ${years_OLD} years</p>
        </div>
        ${GPU_object.image ? `
            <div class="w-32 h-32 overflow-hidden flex-shrink-0">
            <img src="${GPU_object.image}" alt="${GPU_object.name}" class="object-contain w-full h-full rotate-[270deg] scale-110 gpu-image-link" loading="lazy" data-link="${GPU_object.url || ''}">
            </div>` : ""}
            </div>
            `;
            return wrapper_DIV;
    }

    function append_Slice(SLICE_array, animate_flag = true) {
        SLICE_array.forEach((gpu_ITEM, INDEX) => {
            const element = Create_GPU_Element(gpu_ITEM);
            GPU_list.appendChild(element);
            setTimeout(() => {
                element.classList.remove("opacity-0");
                element.classList.add("opacity-100");
            }, animate_flag ? (30 * INDEX + 20) : 0);
        });
    }

    function AttachLoadMoreIfNeeded(total_LENGTH) {
        if (displayed_COUNT < total_LENGTH) {
            if (!GPU_list.parentNode.contains(LoadMoreBTN)) {
                GPU_list.parentNode.appendChild(LoadMoreBTN);
            }
        } else {
            if (LoadMoreBTN.parentNode) {
                LoadMoreBTN.remove();
            }
        }
    }

    function Render_GPUs(RESET = true) {
        if (!GPU_array || is_Animating) {
            return;
        }
        const sorted_LIST = get_FilteredSortedList();

        if (RESET) {
            displayed_COUNT = 0;
            const new_SLICE = sorted_LIST.slice(0, ITEMS_perPage);
            displayed_COUNT = new_SLICE.length;
            const EXISTING_elements = Array.from(GPU_list.children);

            if (EXISTING_elements.length > 0) {
                is_Animating = true;
                SPINNER_element.style.display = "block";
                EXISTING_elements.forEach((ELEMENT, i) => {
                    setTimeout(() => {
                        ELEMENT.classList.remove("opacity-100");
                        ELEMENT.classList.add("opacity-0");
                    }, i * 20);
                });

                setTimeout(() => {
                    GPU_list.innerHTML = "";
                    append_Slice(new_SLICE, true);
                    AttachLoadMoreIfNeeded(sorted_LIST.length);
                    setTimeout(() => {
                        is_Animating = false;
                        SPINNER_element.style.display = "none";
                    }, Math.min(700, 30 * new_SLICE.length + 300));
                }, 350 + EXISTING_elements.length * 20);
            } else {
                SPINNER_element.style.display = "block";
                setTimeout(() => {
                    GPU_list.innerHTML = "";
                    append_Slice(new_SLICE, true);
                    AttachLoadMoreIfNeeded(sorted_LIST.length);
                    setTimeout(() => {
                        is_Animating = false;
                        SPINNER_element.style.display = "none";
                    }, Math.min(700, 30 * new_SLICE.length + 250));
                }, 80);
            }
        } else {
            const Next_slice = sorted_LIST.slice(displayed_COUNT, displayed_COUNT + ITEMS_perPage);
            displayed_COUNT = displayed_COUNT + Next_slice.length;
            append_Slice(Next_slice, true);
            AttachLoadMoreIfNeeded(sorted_LIST.length);
        }
    }

    LoadMoreBTN.addEventListener("click", () => {
        Render_GPUs(false);
    });

    document.body.addEventListener("click", (EVENT) => {
        const anchor_ELEMENT = EVENT.target.closest("a.gpu-name-link");
        const IMAGE_element = EVENT.target.closest("img.gpu-image-link");

        if (IMAGE_element && IMAGE_element.dataset.link) {
            EVENT.preventDefault();
            pending_URL = IMAGE_element.dataset.link;
        } else if (anchor_ELEMENT && anchor_ELEMENT.href && anchor_ELEMENT.target === "_blank") {
            EVENT.preventDefault();
            pending_URL = anchor_ELEMENT.href;
        }

        if (pending_URL) {
            modal_LinkTarget.textContent = pending_URL;
            MODAL.classList.remove("hidden");
            setTimeout(() => {
                MODAL.classList.add("opacity-100");
            }, 10);
        }
    });

    cancel_redirect.addEventListener("click", () => {
        MODAL.classList.remove("opacity-100");
        setTimeout(() => {
            MODAL.classList.add("hidden");
            pending_URL = null;
        }, 300);
    });

    ConfirmRedirect.addEventListener("click", () => {
        if (pending_URL) {
            window.open(pending_URL, "_blank", "noopener,noreferrer");
            MODAL.classList.remove("opacity-100");
            setTimeout(() => {
                MODAL.classList.add("hidden");
                pending_URL = null;
            }, 300);
        }
    });

    function setup_Autocomplete(INPUT_field, suggestion_BOX) {
        let selected_INDEX = -1;
        INPUT_field.addEventListener("input", () => {
            const TERM = INPUT_field.value.trim().toLowerCase();
            suggestion_BOX.innerHTML = "";
            selected_INDEX = -1;

            if (!TERM) {
                return suggestion_BOX.classList.add("hidden");
            }

            const matches_array = GPU_array.filter(function(g) {
                return g.name.toLowerCase().includes(TERM);
            });
            if (matches_array.length === 0) {
                return suggestion_BOX.classList.add("hidden");
            }

            matches_array.forEach((GPU, idx) => {
                const LI_element = document.createElement("li");
                LI_element.textContent = GPU.name;
                LI_element.className = "px-4 py-2 bg-gray-800 hover:bg-gray-700 cursor-pointer";
                LI_element.dataset.index = idx;
                LI_element.addEventListener("click", () => {
                    INPUT_field.value = GPU.name;
                    suggestion_BOX.classList.add("hidden");
                });
                suggestion_BOX.appendChild(LI_element);
            });
            suggestion_BOX.classList.remove("hidden");
        });

        INPUT_field.addEventListener("keydown", (e_EVENT) => {
            const ITEMS = suggestion_BOX.querySelectorAll("li");
            if (e_EVENT.key === "ArrowDown") {
                e_EVENT.preventDefault();
                if (ITEMS.length > 0) {
                    selected_INDEX = (selected_INDEX + 1) % ITEMS.length;
                    Highlight_Item(ITEMS, selected_INDEX);
                }
            } else if (e_EVENT.key === "ArrowUp") {
                e_EVENT.preventDefault();
                if (ITEMS.length > 0) {
                    selected_INDEX = (selected_INDEX - 1 + ITEMS.length) % ITEMS.length;
                    Highlight_Item(ITEMS, selected_INDEX);
                }
            } else if (e_EVENT.key === "Enter" && selected_INDEX >= 0) {
                e_EVENT.preventDefault();
                INPUT_field.value = ITEMS[selected_INDEX].textContent;
                suggestion_BOX.classList.add("hidden");
            }
        });

        document.addEventListener("click", (E) => {
            if (!suggestion_BOX.contains(E.target) && E.target !== INPUT_field) {
                suggestion_BOX.classList.add("hidden");
            }
        });

        function Highlight_Item(items_LIST, INDEX_num) {
            items_LIST.forEach((ITEM, i) => {
                ITEM.classList.toggle("bg-gray-700", i === INDEX_num);
            });
        }
    }

    setup_Autocomplete(search_input1, SUGGESTIONS1);
    setup_Autocomplete(SearchInput2, suggestions_2);

    compare_BUTTON.addEventListener("click", () => {
        const NAME1 = search_input1.value.trim();
        const name_2 = SearchInput2.value.trim();
        if (!NAME1 || !name_2) {
            comparison_result.innerHTML = `<p class="text-neon-pink">Please enter both GPU names.</p>`;
            return;
        }
        window.location.href = `compare.html?gpu1=${encodeURIComponent(NAME1)}&gpu2=${encodeURIComponent(name_2)}`;
    });

    Reset_Button.addEventListener("click", () => {
        search_input1.value = "";
        SearchInput2.value = "";
        brand_Filter.value = "";
        if (SortFilter) {
            SortFilter.value = "";
        }
        Render_GPUs(true);
    });

    brand_Filter.addEventListener("change", () => {
        Render_GPUs(true);
    });
    if (SortFilter) {
        SortFilter.addEventListener("change", () => {
            Render_GPUs(true);
        });
    }
});
