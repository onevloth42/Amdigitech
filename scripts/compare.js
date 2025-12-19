document.addEventListener('DOMContentLoaded', () => {
    const INPUT_1 = document.getElementById('searchGPU1');
    const input_2 = document.getElementById('searchGPU2');
    const BTN    = document.getElementById('compareBtn');
    const data_list = document.getElementById('gpuOptions');
    const Section = document.getElementById('searchSection');

    const SLUG = function(S) {
        return (S || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    };
    const name_MAP = new Map();
    fetch('data/gpus.json')
    .then(R => {
        if (!R.ok) {
            throw new Error(`HTTP ${R.status}`);
        }
        return R.json();
    })
    .then(GPU_array => {
        data_list.innerHTML = GPU_array
        .map(function(gpu_item) {
            return `<option value="${gpu_item.name.replace(/"/g, '&quot;')}">`;
        })
        .join('');
        GPU_array.forEach(G => {
            name_MAP.set(SLUG(G.name), G.name);
        });
        const P = new URLSearchParams(location.search);
        if (P.get('gpu1')) {
            INPUT_1.value = P.get('gpu1');
        }
        if (P.get('gpu2')) {
            input_2.value = P.get('gpu2');
        }
    })
    .catch(ERROR => {
        console.error('Failed to load GPU list:', ERROR);
    });

    const Show_Err = (MSG) => {
        let element = document.getElementById('searchErr');
        if (!element) {
            element = document.createElement('div');
            element.id = 'searchErr';
            element.className = 'text-red-400 text-sm mt-2';
            Section.after(element);
        }
        element.textContent = MSG;
        setTimeout(() => {
            element.textContent = '';
        }, 3500);
    };

    const GO_compare = () => {
        const V1 = INPUT_1.value.trim();
        const v_2 = input_2.value.trim();
        if (!V1 || !v_2) {
            Show_Err('Please enter two GPU names.');
            return;
        }
        const N1 = name_MAP.get(SLUG(V1)) || V1;
        const n_2 = name_MAP.get(SLUG(v_2)) || v_2;
        const URL_obj = new URL('compare.html', location.origin);
        URL_obj.searchParams.set('gpu1', N1);
        URL_obj.searchParams.set('gpu2', n_2);
        location.href = URL_obj.toString();
    };

    BTN.addEventListener('click', GO_compare);
    [INPUT_1, input_2].forEach(function(INP) {
        INP.addEventListener('keydown', E => {
            if (E.key === 'Enter') {
                E.preventDefault();
                GO_compare();
            }
        });
    });
});
