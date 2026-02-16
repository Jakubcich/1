import { GarageCalculator, GarageTypes, RoofTypes, GateTypes } from './calculator.js';
import { GarageVisualizer } from './visualizer.js';

// --- UI DATA ---
const UI_DATA = {
    dims: {
        width: Array.from({length: 21}, (_, i) => (2 + i * 0.5).toFixed(1)), // 2.0 to 12.0
        length: Array.from({length: 27}, (_, i) => (2 + i * 0.5).toFixed(1)).concat(['5.8']), // 2.0 to 15.0 + 5.8
    },
    colors: [
        { name: 'Złoty dąb', hex: '#DAA520' },
        { name: 'Ciemny Orzech', hex: '#5D4037' },
        { name: 'Winchester', hex: '#D2B48C' },
        { name: 'Antracyt (RAL7016)', hex: '#37474F' },
        { name: 'Biały (RAL9010)', hex: '#FFFFFF' },
        { name: 'Brąz (RAL8017)', hex: '#5D4037' },
        { name: 'Srebrny (RAL9006)', hex: '#C0C0C0' },
        { name: 'Czerwony (RAL3011)', hex: '#B71C1C' },
        { name: 'Zielony (RAL6005)', hex: '#2E7D32' },
        { name: 'Piaskowy (RAL1002)', hex: '#FBC02D' },
        { name: 'Czarny (RAL9005)', hex: '#000000' }
    ],
    roofs: [
        { val: 'dwuspadowy', label: 'Dwuspadowy' },
        { val: 'tyl', label: 'Spad w tył' },
        { val: 'lewo', label: 'Spad w lewo' },
        { val: 'prawo', label: 'Spad w prawo' },
        { val: 'dwuspadowy_pt', label: 'Dwuspadowy PT' } // Metal only usually
    ],
    gates: [
        { val: 'uchylna', label: 'Uchylna', types: ['metal'] },
        { val: 'dwuskrzydlowa', label: 'Dwuskrzydłowa', types: ['metal'] },
        { val: 'segmentowa', label: 'Segmentowa', types: ['metal', 'panel'] },
        { val: 'brak', label: 'Brak bramy', types: ['metal', 'panel'] }
    ]
};

class App {
    constructor() {
        this.calculator = new GarageCalculator();
        this.visualizer = new GarageVisualizer('visualizer-canvas');
        this.currentStep = 1;
        this.totalSteps = 5;

        this.els = {
            typeRadios: document.querySelectorAll('input[name="garageType"]'),
            stepPanels: document.querySelectorAll('.step-panel'),
            prevBtn: document.getElementById('btn-prev'),
            nextBtn: document.getElementById('btn-next'),
            priceDisplay: document.getElementById('total-price'),
            summaryList: document.getElementById('summary-list'),
            progressBar: document.getElementById('progress-fill'),
            stepsNav: document.getElementById('steps-nav'),
            form: document.getElementById('config-form')
        };

        this.init();
    }

    init() {
        this.setupSelects();
        this.setupListeners();
        this.updateTypeUI(); // Initial state
        this.updatePrice();
        this.updateNav();
    }

    setupSelects() {
        // Dimensions
        const wSel = document.getElementById('inp-width');
        const lSel = document.getElementById('inp-length');

        UI_DATA.dims.width.forEach(v => wSel.add(new Option(`${v} m`, v)));
        UI_DATA.dims.length.forEach(v => lSel.add(new Option(`${v} m`, v)));

        // Defaults
        wSel.value = "3.0";
        lSel.value = "5.0";

        // Roof Types
        const rDiv = document.getElementById('opt-roof-type');
        UI_DATA.roofs.forEach(r => {
            const btn = document.createElement('div');
            btn.className = 'opt-card';
            btn.dataset.val = r.val;
            btn.textContent = r.label;
            btn.onclick = () => this.selectOption('roofSlope', r.val, 'opt-roof-type');
            rDiv.appendChild(btn);
        });
        // Select first
        this.selectOption('roofSlope', 'dwuspadowy', 'opt-roof-type');

        // Roof Cover
        const rcDiv = document.getElementById('opt-roof-cover');
        ['trapezowa', 'blachodachowka'].forEach(c => {
             const btn = document.createElement('div');
             btn.className = 'opt-card';
             btn.dataset.val = c;
             btn.textContent = c === 'trapezowa' ? 'Blacha Trapezowa' : 'Blachodachówka';
             btn.onclick = () => this.selectOption('roofCover', c, 'opt-roof-cover');
             rcDiv.appendChild(btn);
        });
        this.selectOption('roofCover', 'trapezowa', 'opt-roof-cover');

        // Colors (Generic helper)
        const setupColors = (containerId, stateKey) => {
            const div = document.getElementById(containerId);
            UI_DATA.colors.forEach(c => {
                const btn = document.createElement('div');
                btn.className = 'opt-card';
                btn.dataset.val = c.name;
                btn.innerHTML = `<div class="color-swatch" style="background:${c.hex}"></div>${c.name}`;
                btn.onclick = () => this.selectOption(stateKey, c.name, containerId);
                div.appendChild(btn);
            });
            // Select first
            this.selectOption(stateKey, UI_DATA.colors[3].name, containerId); // Antracyt default
        };

        setupColors('opt-roof-color', 'roofColor'); // Mapped to calculator state logic later
        setupColors('opt-wall-color', 'wallColor');
        setupColors('opt-gate-color', 'gateColor');

        // Gates
        const gDiv = document.getElementById('opt-gate-type');
        UI_DATA.gates.forEach(g => {
            const btn = document.createElement('div');
            btn.className = 'opt-card gate-opt'; // Class to filter later
            btn.dataset.val = g.val;
            btn.dataset.types = JSON.stringify(g.types);
            btn.textContent = g.label;
            btn.onclick = () => {
                this.selectOption('gateType', g.val, 'opt-gate-type');
                this.renderGateParams();
            };
            gDiv.appendChild(btn);
        });
        this.selectOption('gateType', 'uchylna', 'opt-gate-type');
        this.renderGateParams(); // Initial render

        // Wiata
        const wwSel = document.getElementById('inp-wiata-width');
        const wlSel = document.getElementById('inp-wiata-length');
        UI_DATA.dims.width.slice(0, 10).forEach(v => wwSel.add(new Option(`${v} m`, v))); // Smaller range for wiata
        UI_DATA.dims.length.forEach(v => wlSel.add(new Option(`${v} m`, v)));
    }

    setupListeners() {
        // Type Switch
        this.els.typeRadios.forEach(r => {
            r.addEventListener('change', (e) => {
                this.calculator.setState({ type: e.target.value });
                this.updateTypeUI();
                this.updatePrice();
            });
        });

        // Nav
        this.els.nextBtn.addEventListener('click', () => this.changeStep(1));
        this.els.prevBtn.addEventListener('click', () => this.changeStep(-1));

        // Inputs (Generic change listener)
        this.els.form.addEventListener('change', (e) => {
            const el = e.target;
            const name = el.name;
            const val = el.type === 'checkbox' ? el.checked : el.value;

            // Map form names to Calculator State
            if (name === 'width') this.calculator.setState({ width: val });
            if (name === 'length') this.calculator.setState({ length: val });
            if (name === 'panelThickness') this.calculator.setState({ panelThickness: val });
            if (name === 'panelProfile') this.calculator.setState({ panelProfile: val });

            // Extras
            if (name.startsWith('extra_')) {
                const key = name.replace('extra_', '');
                const extras = { ...this.calculator.state.extras };
                // If checkbox is for count (window/door), simplistic toggle 0/1 for now
                if (key === 'window' || key === 'door') {
                    extras[key] = val ? 1 : 0;
                } else {
                    extras[key] = val;
                }
                this.calculator.setState({ extras });
            }

            // Wiata
            if (name === 'wiata_active') {
                const w = { ...this.calculator.state.wiata, active: val };
                this.calculator.setState({ wiata: w });
                document.getElementById('wiata-params').style.display = val ? 'block' : 'none';
            }

            this.updatePrice();
        });
    }

    selectOption(key, val, containerId) {
        // Visual selection
        const container = document.getElementById(containerId);
        Array.from(container.children).forEach(c => c.classList.remove('selected'));
        const selected = container.querySelector(`[data-val="${val}"]`);
        if (selected) selected.classList.add('selected');

        // Logic update
        // Handle specific keys mapping
        const update = {};

        // Color mapping fix for Calculator class (it expects state.roofCover, etc)
        // Calculator state keys: roofSlope, roofCover, gateType
        // Colors are just stored for summary, logic doesn't use color for price usually (except wood-like maybe?)
        // Let's assume price is same for all standard colors for now as per extracted logic (except wood-like in metal?)

        // If key is mapped directly
        if (['roofSlope', 'roofCover', 'gateType'].includes(key)) {
            update[key] = val;
        } else {
            // Store colors in state for summary/visualizer
            update[key] = val;
        }

        this.calculator.setState(update);
        this.updatePrice();
    }

    renderGateParams() {
        const area = document.getElementById('gate-params-area');
        area.innerHTML = '';

        const type = this.calculator.state.gateType;
        if (type === 'brak') return;

        // Count
        const grp = document.createElement('div');
        grp.className = 'field-group';
        grp.innerHTML = `<label>Ilość bram</label><select id="inp-gate-count"><option value="1">1</option><option value="2">2</option></select>`;
        area.appendChild(grp);

        // Dimensions
        const grpD = document.createElement('div');
        grpD.className = 'form-grid';
        grpD.innerHTML = `
            <div><label>Szerokość (m)</label><select id="inp-gate-w"></select></div>
            <div><label>Wysokość (m)</label><select id="inp-gate-h"></select></div>
        `;
        area.appendChild(grpD);

        // Populate Dims based on Type
        const selW = grpD.querySelector('#inp-gate-w');
        const selH = grpD.querySelector('#inp-gate-h');

        // Simplified ranges
        const wRange = type === 'segmentowa' ? UI_DATA.dims.width.slice(0, 15) : ['3.0', '3.5', '4.0'];
        const hRange = ['2.0', '2.1', '2.2', '2.3', '2.4', '2.5', '3.0'];

        wRange.forEach(v => selW.add(new Option(v, v)));
        hRange.forEach(v => selH.add(new Option(v, v)));

        // Listeners for these dynamic fields
        const updateGateParams = () => {
             const gp = {
                 width: selW.value,
                 height: selH.value,
                 automat: 0 // TODO: Add checkbox
             };
             this.calculator.setState({
                 gateCount: parseInt(grp.querySelector('select').value),
                 gateParams: gp
             });
             this.updatePrice();
        };

        selW.onchange = updateGateParams;
        selH.onchange = updateGateParams;
        grp.querySelector('select').onchange = updateGateParams;

        // Set default
        selW.value = "3.0";
        selH.value = "2.0";
        updateGateParams();
    }

    updateTypeUI() {
        const type = this.calculator.state.type; // 'metal' or 'panel'

        // Show/Hide Elements
        document.querySelectorAll('.metal-only').forEach(el => el.style.display = type === 'metal' ? 'block' : 'none');
        document.querySelectorAll('.panel-only').forEach(el => el.style.display = type === 'panel' ? 'block' : 'none');

        // Filter Gate Options
        let currentGateValid = false;
        document.querySelectorAll('.gate-opt').forEach(opt => {
            const allowed = JSON.parse(opt.dataset.types);
            const visible = allowed.includes(type);
            opt.style.display = visible ? 'block' : 'none';
            if (visible && opt.dataset.val === this.calculator.state.gateType) {
                currentGateValid = true;
            }
        });

        // Auto-switch gate if current is invalid for type
        if (!currentGateValid) {
            const defaultGate = type === 'panel' ? 'segmentowa' : 'uchylna';
            this.selectOption('gateType', defaultGate, 'opt-gate-type');
            this.renderGateParams();
        }

        // Toggle Type Cards
        document.querySelectorAll('.type-card').forEach(c => {
             c.classList.toggle('selected', c.dataset.type === type);
        });
    }

    changeStep(delta) {
        const newStep = this.currentStep + delta;
        if (newStep < 1 || newStep > this.totalSteps) return;
        this.currentStep = newStep;
        this.updateNav();
    }

    updateNav() {
        // Show active panel
        this.els.stepPanels.forEach(p => {
            p.classList.toggle('active', parseInt(p.dataset.step) === this.currentStep);
        });

        // Update Progress
        const pct = ((this.currentStep - 1) / (this.totalSteps - 1)) * 100;
        this.els.progressBar.style.width = `${pct}%`;

        // Buttons state
        this.els.prevBtn.disabled = this.currentStep === 1;
        this.els.nextBtn.textContent = this.currentStep === this.totalSteps ? 'Zakończ' : 'Dalej';
        if (this.currentStep === this.totalSteps) {
             this.els.nextBtn.style.display = 'none'; // Hide "Next" on final step, keep "Send" in form
        } else {
             this.els.nextBtn.style.display = 'block';
        }
    }

    updatePrice() {
        const res = this.calculator.calculate();

        // Update Price UI
        this.els.priceDisplay.textContent = `${res.total.toLocaleString()} zł`;

        // Update Summary List
        const s = this.calculator.state;
        let html = `
            <li><strong>Typ:</strong> ${s.type === 'metal' ? 'Blaszany' : 'Płyta Warstwowa'}</li>
            <li><strong>Wymiary:</strong> ${s.width}x${s.length}m</li>
            <li><strong>Dach:</strong> ${s.roofSlope}</li>
        `;

        if (s.gateType !== 'brak') {
            html += `<li><strong>Brama:</strong> ${s.gateType} (${s.gateParams.width}x${s.gateParams.height}m)</li>`;
        }

        if (res.breakdown) {
             html += `<hr style="margin:8px 0; border:0; border-top:1px dashed #ccc;">`;
             res.breakdown.forEach(item => {
                 html += `<li style="font-size:0.85rem; display:flex; justify-content:space-between;">
                    <span>${item.label}</span>
                    <span>${item.price} zł</span>
                 </li>`;
             });
        }

        this.els.summaryList.innerHTML = html;

        // Trigger Visualizer Update
        this.visualizer.update(this.calculator.state);
    }
}

// Start
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
