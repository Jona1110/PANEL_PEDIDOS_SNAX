/* S.N.A.X. TERMINAL POS - DYNAMIC SHEETS CMS v4.4
   Sincronizado con SNAX_DB_Catalogo y S.N.A.X. ENTERPRISE BACKEND CORE
*/

const POS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzKHLXqqbt-z2i1B-7sDF4njCIJyRjN5-fcDJPTYiAe2NE6tW6BOHHuYlccmUcssfGR/exec';
const POS_CACHE_KEY = 'snax_catalogo_cache_v4'; // Nueva clave limpia para descartar caché corrupto anterior

const POS_FALLBACK_CATALOG = [
    { id: "PROT-01", categoria: "PROTEINA", nombre: "SNAX Wings", subtitulo: "Ch: $85 (6pz) | Gr: $145 (12pz)", box_desc: "8 alitas + papas", precio_ind: 85, precio_box: 115, extra_grande: 60, css_clase: "", activo: "SI" },
    { id: "PROT-02", categoria: "PROTEINA", nombre: "SNAX Boneless", subtitulo: "Ch: $90 | Gr: $150", box_desc: "Boneless + papas", precio_ind: 90, precio_box: 120, extra_grande: 60, css_clase: "", activo: "SI" },
    { id: "GUARN-01", categoria: "GUARNICION", nombre: "Francesas", subtitulo: "PAPAS FRANCESAS (+$0)", precio_ind: 0, precio_box: 0, extra_grande: 0, css_clase: "", activo: "SI" },
    { id: "GUARN-02", categoria: "GUARNICION", nombre: "Gajo", subtitulo: "PAPAS GAJO (+$10)", precio_ind: 10, precio_box: 10, extra_grande: 0, css_clase: "", activo: "SI" },
    { id: "SALSA-00", categoria: "SALSA", nombre: "Naturales", subtitulo: "N4: NATURALES", precio_ind: 0, precio_box: 0, extra_grande: 0, css_clase: "n4-natural", activo: "SI" },
    { id: "SALSA-01", categoria: "SALSA", nombre: "BBQ", subtitulo: "N0: BBQ", precio_ind: 0, precio_box: 0, extra_grande: 0, css_clase: "n0-bbq", activo: "SI" },
    { id: "SALSA-02", categoria: "SALSA", nombre: "Lemon", subtitulo: "N1: LEMON", precio_ind: 0, precio_box: 0, extra_grande: 0, css_clase: "n1-lemon", activo: "SI" },
    { id: "SALSA-03", categoria: "SALSA", nombre: "Buffalo", subtitulo: "N2: BUFFALO", precio_ind: 0, precio_box: 0, extra_grande: 0, css_clase: "n2-buffalo", activo: "SI" },
    { id: "SALSA-04", categoria: "SALSA", nombre: "Mango Habanero", subtitulo: "N3: MANGO", precio_ind: 0, precio_box: 0, extra_grande: 0, css_clase: "n3-mango", activo: "SI" },
    { id: "SALSA-06", categoria: "SALSA", nombre: "Piña Habanero", subtitulo: "N3: PIÑA HABANERO", precio_ind: 0, precio_box: 0, extra_grande: 0, css_clase: "n3-pina", activo: "SI" },
    { id: "SALSA-05", categoria: "SALSA", nombre: "Atomic", subtitulo: "NX: ATOMIC", precio_ind: 0, precio_box: 0, extra_grande: 0, css_clase: "nX-atomic", activo: "SI" },
    { id: "ADDON-01", categoria: "ADDON", nombre: "Francesa Fries", subtitulo: "Orden individual", precio_ind: 55, precio_box: 0, extra_grande: 0, css_clase: "", activo: "SI" },
    { id: "ADDON-02", categoria: "ADDON", nombre: "Gajo Chips", subtitulo: "Orden individual", precio_ind: 65, precio_box: 0, extra_grande: 0, css_clase: "", activo: "SI" }
];

let currentCombo = { 
    mode: "individual",
    protein: null, 
    fries: "Francesas",
    friesAdd: 0,
    sauces: [],
    price: 0, 
    size: "Chica", 
    sizeAdd: 0,
    basePrice: 0 
};
let finalCart = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Limpiar cachés viejas de versiones anteriores
    localStorage.removeItem('snax_catalogo_cache_v2');
    localStorage.removeItem('snax_catalogo_cache_v3');

    initStaticEvents();
    await loadPosCatalog();
    updateInterface();
    
    const dateElement = document.getElementById('current-date');
    if (dateElement) {
        const today = new Date();
        dateElement.textContent = today.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
    }
});

/**
 * 1. CARGA DEL CATÁLOGO DESDE GOOGLE SHEETS CON PROTECCIÓN CONTRA ERRORES
 */
async function loadPosCatalog() {
    // Renderizado inmediato de respaldo para que NUNCA se quede en "Cargando..."
    renderPosCatalog(POS_FALLBACK_CATALOG);

    const cached = localStorage.getItem(POS_CACHE_KEY);
    if (cached) {
        try {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
                renderPosCatalog(parsed);
            }
        } catch (e) {
            localStorage.removeItem(POS_CACHE_KEY);
        }
    }

    try {
        const res = await fetch(`${POS_SCRIPT_URL}?action=getCatalogo&t=${Date.now()}`, {
            cache: 'no-store'
        });
        const freshData = await res.json();
        if (Array.isArray(freshData) && freshData.length > 0) {
            localStorage.setItem(POS_CACHE_KEY, JSON.stringify(freshData));
            renderPosCatalog(freshData);
        }
    } catch (err) {
        console.warn("Modo offline POS / usando catálogo local:", err);
    }
}

/**
 * 2. RENDERIZADO DINÁMICO DEL CATÁLOGO EN LA INTERFAZ POS
 */
function renderPosCatalog(items) {
    if (!Array.isArray(items) || items.length === 0) return;

    const proteinas = items.filter(i => String(i.categoria || '').toUpperCase() === 'PROTEINA');
    const guarniciones = items.filter(i => String(i.categoria || '').toUpperCase() === 'GUARNICION');
    const salsas = items.filter(i => String(i.categoria || '').toUpperCase() === 'SALSA');
    const addons = items.filter(i => String(i.categoria || '').toUpperCase() === 'ADDON');

    // A) Proteínas
    const proteinGrid = document.getElementById('pos-protein-grid');
    if (proteinGrid && proteinas.length > 0) {
        proteinGrid.innerHTML = proteinas.map(p => {
            const pInd = parseFloat(p.precio_ind) || 0;
            const pBox = parseFloat(p.precio_box) || 0;
            const extraGr = parseFloat(p.extra_grande) || 60;
            const label = formatPosProteinSubtitle(p, currentCombo.mode);
            const isSelected = currentCombo.protein === p.nombre ? 'selected' : '';

            return `
                <div class="product-card select-protein ${isSelected}" 
                     data-type="protein" 
                     data-name="${p.nombre}" 
                     data-price-ind="${pInd}" 
                     data-price-box="${pBox}"
                     data-extra-grande="${extraGr}"
                     data-raw-sub="${p.subtitulo || ''}"
                     data-box-desc="${p.box_desc || ''}">
                    <h3>${p.nombre}</h3>
                    <p class="pos-protein-label">${label}</p>
                </div>
            `;
        }).join('');
    }

    // B) Guarniciones (Papas en Box)
    const friesGrid = document.getElementById('pos-fries-grid');
    if (friesGrid && guarniciones.length > 0) {
        friesGrid.innerHTML = guarniciones.map((g, idx) => {
            const addPrice = parseFloat(g.precio_ind) || 0;
            const isSelected = (currentCombo.fries === g.nombre || (!currentCombo.fries && idx === 0)) ? 'selected' : '';
            if (isSelected) {
                currentCombo.fries = g.nombre;
                currentCombo.friesAdd = addPrice;
            }
            const label = g.subtitulo || `${g.nombre} (+$${addPrice})`;
            return `<button type="button" class="fries-btn ${isSelected}" data-fries="${g.nombre}" data-add="${addPrice}">${label}</button>`;
        }).join('');
    }

    // C) Salsas (Asigna color automático si css_clase viene vacío en Sheets)
    const sauceGrid = document.getElementById('pos-sauce-grid');
    if (sauceGrid && salsas.length > 0) {
        sauceGrid.innerHTML = salsas.map(s => {
            const isSelected = currentCombo.sauces.includes(s.nombre) ? 'selected' : '';
            let sauceClass = String(s.css_clase || '').trim();
            if (!sauceClass) {
                const nameLower = String(s.nombre).toLowerCase();
                if (nameLower.includes('piña')) sauceClass = 'n3-pina';
                else if (nameLower.includes('mango')) sauceClass = 'n3-mango';
                else if (nameLower.includes('buffalo')) sauceClass = 'n2-buffalo';
                else if (nameLower.includes('lemon')) sauceClass = 'n1-lemon';
                else if (nameLower.includes('bbq')) sauceClass = 'n0-bbq';
                else if (nameLower.includes('atomic')) sauceClass = 'nX-atomic';
                else if (nameLower.includes('natural')) sauceClass = 'n4-natural';
            }
            return `<button type="button" class="sauce-btn ${sauceClass} ${isSelected}" data-name="${s.nombre}">${s.nombre}</button>`;
        }).join('');
    }

    // D) Add-Ons Directos
    const addonsGrid = document.getElementById('pos-addons-grid');
    if (addonsGrid && addons.length > 0) {
        addonsGrid.innerHTML = addons.map(a => {
            const price = parseFloat(a.precio_ind) || 0;
            return `
                <div class="product-card direct-addon" data-name="${a.nombre}" data-price="${price}">
                    <h3>${a.nombre}</h3>
                    <p class="price-tag">$${price.toFixed(2)}</p>
                </div>
            `;
        }).join('');
    }

    bindDynamicPosEvents();
    recalculatePosPrice();
}

function formatPosProteinSubtitle(p, mode) {
    const pInd = parseFloat(p.precio_ind) || 0;
    const pBox = parseFloat(p.precio_box) || 0;
    const extraGr = parseFloat(p.extra_grande) || 60;
    const rawSub = String(p.subtitulo || '');

    if (mode === 'box') {
        const defaultBoxDesc = String(p.nombre).toLowerCase().includes('wing')
            ? '8 alitas + papas'
            : 'Boneless + papas';
        const desc = p.box_desc || defaultBoxDesc;
        return `Box: $${pBox} (${desc})`;
    } else {
        const parts = rawSub.split('|');
        const matchCh = parts[0] ? parts[0].match(/\([^)]+\)/) : null;
        const matchGr = parts[1] ? parts[1].match(/\([^)]+\)/) : null;
        const extraCh = matchCh ? ` ${matchCh[0]}` : '';
        const extraGrTxt = matchGr ? ` ${matchGr[0]}` : '';

        return `Ch: $${pInd}${extraCh} | Gr: $${pInd + extraGr}${extraGrTxt}`;
    }
}

/**
 * 3. EVENTOS DE ELEMENTOS DINÁMICOS
 */
function bindDynamicPosEvents() {
    document.querySelectorAll('.select-protein').forEach(el => {
        el.addEventListener('click', function() {
            document.querySelectorAll('.select-protein').forEach(i => i.classList.remove('selected'));
            this.classList.add('selected');
            currentCombo.protein = this.dataset.name;
            recalculatePosPrice();
        });
    });

    document.querySelectorAll('.fries-btn').forEach(el => {
        el.addEventListener('click', function() {
            document.querySelectorAll('.fries-btn').forEach(i => i.classList.remove('selected'));
            this.classList.add('selected');
            currentCombo.fries = this.dataset.fries;
            currentCombo.friesAdd = parseFloat(this.dataset.add) || 0;
            recalculatePosPrice();
        });
    });

    document.querySelectorAll('.sauce-btn').forEach(el => {
        el.addEventListener('click', function() {
            const sauceName = this.dataset.name;
            
            if (currentCombo.sauces.includes(sauceName)) {
                currentCombo.sauces = currentCombo.sauces.filter(s => s !== sauceName);
                this.classList.remove('selected');
            } else {
                if (currentCombo.sauces.length >= 2) {
                    const removedSauce = currentCombo.sauces.shift();
                    document.querySelectorAll('.sauce-btn').forEach(btn => {
                        if (btn.dataset.name === removedSauce) btn.classList.remove('selected');
                    });
                }
                currentCombo.sauces.push(sauceName);
                this.classList.add('selected');
            }
            recalculatePosPrice();
        });
    });

    document.querySelectorAll('.direct-addon').forEach(el => {
        el.addEventListener('click', function() {
            const precioExtra = parseFloat(this.dataset.price) || 0;
            const nombreVisible = this.dataset.name; 

            finalCart.push({
                title: nombreVisible,
                subtitle: `Extra directo`,
                desc: `${nombreVisible} ($${precioExtra.toFixed(2)})`,
                price: precioExtra
            });
            
            this.style.borderColor = 'var(--success-green)';
            setTimeout(() => {
                this.style.borderColor = 'var(--border-color)';
            }, 250);

            updateInterface();
        });
    });
}

/**
 * 4. EVENTOS ESTÁTICOS
 */
function initStaticEvents() {
    document.querySelectorAll('.mode-btn').forEach(el => {
        el.addEventListener('click', function() {
            document.querySelectorAll('.mode-btn').forEach(i => i.classList.remove('selected'));
            this.classList.add('selected');

            currentCombo.mode = this.dataset.mode;
            const friesSection = document.getElementById('pos-fries-section');
            const sizeSection = document.getElementById('pos-size-section');

            if (currentCombo.mode === 'box') {
                friesSection.classList.remove('hidden');
                if (sizeSection) sizeSection.classList.add('hidden');
                currentCombo.size = "Estándar";
                currentCombo.sizeAdd = 0;
            } else {
                friesSection.classList.add('hidden');
                if (sizeSection) sizeSection.classList.remove('hidden');
                const activeSizeBtn = document.querySelector('.size-btn.selected');
                currentCombo.size = activeSizeBtn ? activeSizeBtn.dataset.size : "Chica";

                const firstFries = document.querySelector('.fries-btn');
                if (firstFries) {
                    document.querySelectorAll('.fries-btn').forEach(f => f.classList.remove('selected'));
                    firstFries.classList.add('selected');
                    currentCombo.fries = firstFries.dataset.fries;
                    currentCombo.friesAdd = parseFloat(firstFries.dataset.add) || 0;
                }
            }

            document.querySelectorAll('.select-protein').forEach(card => {
                const labelEl = card.querySelector('.pos-protein-label');
                if (labelEl) {
                    labelEl.textContent = formatPosProteinSubtitle({
                        nombre: card.dataset.name,
                        subtitulo: card.dataset.rawSub,
                        box_desc: card.dataset.boxDesc,
                        precio_ind: card.dataset.priceInd,
                        precio_box: card.dataset.priceBox,
                        extra_grande: card.dataset.extraGrande
                    }, currentCombo.mode);
                }
            });

            recalculatePosPrice();
        });
    });

    document.querySelectorAll('.size-btn').forEach(el => {
        el.addEventListener('click', function() {
            document.querySelectorAll('.size-btn').forEach(i => i.classList.remove('selected'));
            this.classList.add('selected');
            currentCombo.size = this.dataset.size;
            recalculatePosPrice();
        });
    });

    const addComboBtn = document.getElementById('add-combo-btn');
    if (addComboBtn) {
        addComboBtn.addEventListener('click', () => {
            let salsaText = currentCombo.sauces.length === 2 ? 
                `Mitad y Mitad: ${currentCombo.sauces[0]} / ${currentCombo.sauces[1]}` : 
                (currentCombo.sauces[0] === 'Naturales' ? 'Sin Salsa - Naturales' : 'Salsa: ' + currentCombo.sauces[0]);
                
            let subtitleText = currentCombo.sauces.length === 2 ?
                `Mitad: ${currentCombo.sauces[0]} / ${currentCombo.sauces[1]}` :
                (currentCombo.sauces[0] === 'Naturales' ? 'Sin Salsa - Naturales' : `Baño: ${currentCombo.sauces[0]}`);

            const portionDetail = currentCombo.protein === 'SNAX Wings'
                ? `8 Alitas + Papas ${currentCombo.fries}`
                : `Boneless + Papas ${currentCombo.fries}`;

            const titleText = currentCombo.mode === 'box'
                ? `SNAX Box (${portionDetail})`
                : `${currentCombo.protein} (${currentCombo.size})`;

            const descText = currentCombo.mode === 'box'
                ? `SNAX Box (${portionDetail}) [${salsaText}]`
                : `${currentCombo.protein} (${currentCombo.size}) [${salsaText}]`;

            finalCart.push({
                title: titleText,
                subtitle: subtitleText,
                desc: descText,
                price: currentCombo.price
            });

            currentCombo.protein = null;
            currentCombo.sauces = [];
            currentCombo.price = 0;
            currentCombo.size = currentCombo.mode === 'box' ? "Estándar" : "Chica";
            currentCombo.sizeAdd = 0;
            currentCombo.basePrice = 0;

            document.querySelectorAll('.select-protein, .sauce-btn').forEach(i => i.classList.remove('selected'));
            document.querySelectorAll('.size-btn').forEach(i => i.classList.remove('selected'));
            
            const defaultSize = document.querySelector('[data-size="Chica"]');
            if (defaultSize) defaultSize.classList.add('selected');

            const firstFries = document.querySelector('.fries-btn');
            if (firstFries) {
                document.querySelectorAll('.fries-btn').forEach(f => f.classList.remove('selected'));
                firstFries.classList.add('selected');
                currentCombo.fries = firstFries.dataset.fries;
                currentCombo.friesAdd = parseFloat(firstFries.dataset.add) || 0;
            }
            
            recalculatePosPrice();
            updateInterface();
        });
    }

    const finalizeBtn = document.getElementById('btn-finalize');
    if (finalizeBtn) {
        finalizeBtn.addEventListener('click', sendOrder);
    }
}

function recalculatePosPrice() {
    const selectedProtein = document.querySelector('.select-protein.selected');
    const btnAdd = document.getElementById('add-combo-btn');
    const btnGrande = document.getElementById('pos-btn-grande');

    if (selectedProtein) {
        const extraGrande = parseFloat(selectedProtein.dataset.extraGrande) || 60;
        if (btnGrande) btnGrande.textContent = `GRANDE (+$${extraGrande})`;

        currentCombo.basePrice = currentCombo.mode === 'box'
            ? parseFloat(selectedProtein.dataset.priceBox) || 0
            : parseFloat(selectedProtein.dataset.priceInd) || 0;

        currentCombo.sizeAdd = (currentCombo.mode === 'individual' && currentCombo.size === 'Grande') ? extraGrande : 0;
        const friesExtra = currentCombo.mode === 'box' ? currentCombo.friesAdd : 0;
        currentCombo.price = currentCombo.basePrice + currentCombo.sizeAdd + friesExtra;
    } else {
        currentCombo.basePrice = 0;
        currentCombo.price = 0;
    }

    if (btnAdd) {
        const ready = Boolean(currentCombo.protein && currentCombo.sauces.length > 0);
        btnAdd.disabled = !ready;
        btnAdd.textContent = ready
            ? `Agregar al Ticket ($${currentCombo.price.toFixed(2)})`
            : `Agregar Combo al Ticket`;
    }
}

window.removeItem = function(index) {
    finalCart.splice(index, 1);
    updateInterface();
};

function updateInterface() {
    const cartList = document.getElementById('cart-items-list');
    const totalDisplay = document.getElementById('cart-total-price');
    const finalizeBtn = document.getElementById('btn-finalize');
    
    let total = 0;
    let listHTML = '';

    if (finalCart.length === 0) {
        listHTML = `
            <div class="empty-cart-msg">
                <i class="fa-solid fa-basket-shopping"></i>
                <p>El ticket está vacío</p>
            </div>`;
    } else {
        finalCart.forEach((item, index) => {
            listHTML += `
                <div class="cart-item">
                    <div class="item-details">
                        <h4 class="item-title">${item.title}</h4>
                        <p class="item-subtitle">${item.subtitle}</p>
                    </div>
                    <div class="item-actions">
                        <span class="item-price">$${item.price.toFixed(2)}</span>
                        <button type="button" class="btn-remove" onclick="removeItem(${index})" title="Eliminar del ticket">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </div>`;
            total += item.price;
        });
    }

    if (totalDisplay) totalDisplay.textContent = `$${total.toFixed(2)}`;
    if (cartList) cartList.innerHTML = listHTML;
    if (finalizeBtn) finalizeBtn.disabled = finalCart.length === 0;
}

async function sendOrder() {
    const btnFinalize = document.getElementById('btn-finalize');
    const nombreCliente = document.getElementById('cliente-nombre').value.trim() || "Cliente en Caja";
    
    btnFinalize.disabled = true;
    btnFinalize.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> PROCESANDO...';

    const orderID = "SNX-" + Math.floor(Math.random() * 9000 + 1000);
    let detallesString = finalCart.map(item => `• ${item.desc}`).join("\n");
    let totalAcumulado = finalCart.reduce((acc, item) => acc + item.price, 0);

    const payload = {
        action: "NUEVO_PEDIDO",
        id_orden: orderID, 
        detalles: detallesString,
        total: totalAcumulado,
        cliente: nombreCliente
    };

    try {
        await fetch(POS_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors', 
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(payload)
        });

        localStorage.setItem('lastOrder', JSON.stringify({
            id: orderID,
            total: totalAcumulado,
            items: detallesString
        }));

        let message = `*--- S.N.A.X. ORDER ${orderID} ---*\n\n*Cliente:* ${nombreCliente}\n\n` + detallesString + `\n\n*TOTAL: $${totalAcumulado.toFixed(2)}*`;
        const waUrl = `https://wa.me/523322961969?text=${encodeURIComponent(message)}`;

        window.open(waUrl, '_blank');

        setTimeout(() => {
            window.location.href = `confirmacion.html?orderId=${orderID}`;
        }, 800);

    } catch (error) {
        console.error("Error en el sistema:", error);
        btnFinalize.disabled = false;
        btnFinalize.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> REINTENTAR COBRO';
    }
}
