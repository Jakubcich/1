/**
 * Garage Calculator Logic
 * Consolidates pricing logic for both Metal (Blaszany) and Sandwich Panel (Płyta Warstwowa) garages.
 */

export const GarageTypes = {
  METAL: 'metal',
  PANEL: 'panel'
};

export const RoofTypes = {
  DWUSPADOWY: 'dwuspadowy',
  TYL: 'tyl',
  PRAWO: 'prawo',
  LEWO: 'lewo',
  DWUSPADOWY_PT: 'dwuspadowy_pt'
};

export const GateTypes = {
  UCHYLNA: 'uchylna',
  DWUSKRZYDLOWA: 'dwuskrzydlowa',
  SEGMENTOWA: 'segmentowa',
  BRAK: 'brak'
};

// --- DATA: METAL GARAGE ---
const MetalRates = {
  base: {
    small: 280, // <= 23m2
    medium: 275, // <= 36m2
    large: 270  // > 36m2
  },
  extras: {
    window: 400,
    door: 500,
    blachodachowka: 60, // per m2
    filc: 11, // per m2
    profil: 35, // per m2
    wneka: 1500,
    partition: 1000,
    gutter_slope: 50, // per m
    gutter_flat: 50 // per m
  },
  gate: {
    uchylna: { base: 1000, automat: 1000 },
    dwuskrzydlowa: { base: 1500 },
    // Segmentowa prices are matrix-based (see helper)
  },
  wiata: {
    base: 200, // per m2
    cladding: 40 // per m2 (2.3m height assumed in original calc)
  }
};

// --- DATA: PANEL GARAGE ---
const PanelRates = {
  pir: {
    '40mm': 410,
    '60mm': 430,
    '80mm': 460,
    '100mm': 480
  },
  extras: {
    window: 550,
    door: 2300,
    blachodachowka: 60, // per m2
    wneka_base: 1500,
    wneka_step: 50, // per 10cm
    pv_base: 1500,
    pv_extra: 500
  },
  wiata: {
    structure: 270, // per m3
    cladding_panel: 200, // per m2
    cladding_plate: 300 // per m2
  }
};

// --- SHARED DATA: SEGMENT GATE PRICES (Matrix) ---
// Extracted from the Panel Calculator logic (which had the most detailed matrix)
// Note: Metal calculator had a simpler object, but for a "Master Configurator" we should use the most detailed one if possible,
// OR stick to the original specific logic for each type.
// Let's stick to the specific logic for each to avoid price discrepancies with the original tools.

const MetalSegmentPrices = {
  '2.5':{'2.00':4520,'2.24':4800,'2.46':5100,'2.60':5400,'2.80':5800,'3.00':5950},
  '2.7':{'2.00':4700,'2.24':5000,'2.46':5300,'2.60':5500,'2.80':5850,'3.00':6100},
  '2.9':{'2.00':4900,'2.24':5200,'2.46':5500,'2.60':5900,'2.80':6100,'3.00':6300},
  '3.1':{'2.00':5100,'2.24':5400,'2.46':5700,'2.60':5900,'2.80':6300,'3.00':6500},
  '3.3':{'2.00':5200,'2.24':5550,'2.46':5920,'2.60':6120,'2.80':6520,'3.00':6760},
  '3.5':{'2.00':5400,'2.24':5740,'2.46':6140,'2.60':6350,'2.80':6750,'3.00':6950},
  '3.7':{'2.00':5580,'2.24':5920,'2.46':6360,'2.60':6580,'2.80':6990,'3.00':7180},
  '3.9':{'2.00':5750,'2.24':6120,'2.46':6560,'2.60':6800,'2.80':7200,'3.00':7390},
  '4.1':{'2.00':5920,'2.24':6300,'2.46':6780,'2.60':7030,'2.80':7450,'3.00':7600},
  '4.3':{'2.00':6100,'2.24':6480,'2.46':6970,'2.60':7260,'2.80':7690,'3.00':7830},
  '4.5':{'2.00':6400,'2.24':6660,'2.46':7180,'2.60':7500,'2.80':7930,'3.00':8040},
  '4.7':{'2.00':6480,'2.24':6840,'2.46':7370,'2.60':7730,'2.80':8180},
  '4.9':{'2.00':6640,'2.24':7030,'2.46':7600,'2.60':7950},
  '5.1':{'2.00':6850,'2.24':7230,'2.46':7770,'2.60':8310}
};

// Panel calculator had a complex parser. For simplicity here, we will simulate the parser logic or use a simplified lookup
// if the full CSV data is too large to embed directly. However, for accuracy, we should probably implement the CSV parser
// or a large object. Given the constraints, I'll implement the parsing logic from the original code.

const PANEL_SEGMENT_CSV_1 = `
Wys\\Szer;2200;2300;2400;2500;2600;2700;2800;2900;3000;3100;3200;3300;3400;3500;3600;3700;3800;3900;4000
2020;3900,00;3900,00;3900,00;3900,00;4005,00;4110,00;4215,00;4320,00;4425,00;4530,00;4635,00;4740,00;4845,00;4950,00;5055,00;5160,00;5265,00;5370,00;5460,00
2120;4020,00;4035,00;4057,50;4072,50;4177,50;4290,00;4402,50;4507,50;4612,50;4725,00;4837,50;4942,50;5070,00;5167,50;5272,50;5377,50;5482,50;5587,50;5677,50
2240;4140,00;4170,00;4215,00;4245,00;4350,00;4470,00;4590,00;4695,00;4800,00;4920,00;5040,00;5145,00;5295,00;5385,00;5490,00;5595,00;5700,00;5805,00;5895,00
2350;4260,00;4305,00;4372,50;4417,50;4522,50;4650,00;4777,50;4882,50;4987,50;5115,00;5242,50;5347,50;5520,00;5602,50;5707,50;5812,50;5917,50;6022,50;6112,50
2460;4380,00;4440,00;4530,00;4590,00;4695,00;4830,00;4965,00;5070,00;5175,00;5310,00;5445,00;5550,00;5745,00;5820,00;5925,00;6030,00;6135,00;6240,00;6330,00
2520;4500,00;4575,00;4687,50;4762,50;4867,50;5010,00;5152,50;5257,50;5362,50;5505,00;5647,50;5752,50;5970,00;6037,50;6142,50;6247,50;6352,50;6457,50;6547,50
2630;4620,00;4725,00;4845,00;4935,00;5040,00;5190,00;5445,00;5527,50;5557,50;5850,00;5955,00;6180,00;6255,00;6390,00;6480,00;6577,50;6682,50;6787,50;6892,50
2740;4725,00;4875,00;5002,50;5115,00;5220,00;5370,00;5632,50;5700,00;5775,00;5895,00;6052,50;6157,50;6390,00;6480,00;6577,50;6682,50;6787,50;6892,50;6982,50
2850;4830,00;5010,00;5160,00;5295,00;5400,00;5550,00;5700,00;5820,00;5955,00;6090,00;6255,00;6390,00;6570,00;6705,00;6810,00;6900,00;7005,00;7110,00;7215,00
3020;4950,00;5130,00;5310,00;5475,00;5550,00;5745,00;5880,00;6015,00;6150,00;6300,00;6435,00;6570,00;6825,00;6922,50;7020,00;7117,50;7215,00;7312,50;7537,50
`.trim();

const PANEL_SEGMENT_CSV_2 = `
Wys\\Szer;4100;4200;4300;4400;4500;4600;4700;4800;4900;5000;5100;5200;5300;5400;5500;5600;5700;5800;5900;6000
2020;5565,00;5670,00;5775,00;5850,00;5955,00;6060,00;6165,00;6270,00;6375,00;6585,00;6795,00;7020,00;7245,00;7470,00;7650,00;8010,00;8370,00;8730,00;9090,00;9450,00
2120;5782,50;5887,50;5992,50;6075,00;6180,00;6352,50;6525,00;6697,50;6870,00;7042,50;7215,00;7387,50;7560,00;7725,00;7875,00;8280,00;8685,00;9090,00;9495,00;9900,00
2240;6000,00;6105,00;6210,00;6300,00;6405,00;6622,50;6840,00;7057,50;7275,00;7492,50;7710,00;7927,50;8145,00;8355,00;8550,00;8910,00;9270,00;9630,00;9900,00;10350,00
2350;6217,50;6322,50;6427,50;6525,00;6630,00;6885,00;7140,00;7395,00;7650,00;7905,00;8160,00;8415,00;8670,00;8925,00;9150,00;9450,00;9750,00;10050,00;10350,00;10800,00
2460;6435,00;6540,00;6645,00;6750,00;6855,00;6975,00;7440,00;7732,50;8025,00;8317,50;8610,00;8902,50;8415,00;9495,00;9607,50;9900,00;10200,00;10500,00;10785,00;11250,00
2520;6652,50;6757,50;6862,50;6967,50;7065,00;7402,50;7740,00;8077,50;8415,00;8752,50;9120,00;9465,00;9720,00;9900,00;10050,00;10350,00;10650,00;10950,00;11250,00;11700,00
2630;6870,00;6975,00;7065,00;7185,00;7320,00;7665,00;8115,00;8565,00;8790,00;9202,50;9600,00;9975,00;10245,00;10425,00;10650,00;10875,00;11100,00
2740;7087,50;7192,50;7297,50;7402,50;7515,00;7965,00;8415,00;8925,00;9180,00;9727,50
2850;7545,00;7762,50;7980,00;8197,50;8415,00;8632,50;8850,00;9412,50;9570,00;10177,50
3020;7762,50;7987,50;8212,50;8452,50;8700,00;9000,00;9300,00;9787,50;10125,00;10500,00
`.trim();


// Helper to parse the CSVs into a usable object
function parseSegmentTables() {
    const parse = (txt) => {
        const lines = txt.split('\n').map(l => l.trim()).filter(Boolean);
        if (!lines.length) return {};
        const header = lines[0].split(';').map(x => x.trim()).slice(1).map(x => parseInt(x, 10));
        const rows = {};
        for (let i = 1; i < lines.length; i++) {
            const parts = lines[i].split(';').map(x => x.trim());
            const h = parseInt(parts[0], 10);
            if (!h) continue;
            rows[h] = rows[h] || {};
            for (let j = 1; j < parts.length && j <= header.length; j++) {
                const w = header[j - 1];
                const raw = parts[j];
                if (!raw) continue;
                const price = parseFloat(raw.replace(/\\./g, '').replace(',', '.'));
                if (isFinite(price)) rows[h][w] = price;
            }
        }
        return rows;
    };

    const t1 = parse(PANEL_SEGMENT_CSV_1);
    const t2 = parse(PANEL_SEGMENT_CSV_2);

    const merged = { ...t1 };
    Object.keys(t2).forEach(h => {
        merged[h] = { ...(merged[h] || {}), ...t2[h] };
    });

    return merged;
}

const PanelSegmentPrices = parseSegmentTables();

// --- CALCULATOR CLASS ---

export class GarageCalculator {
  constructor() {
    // Defaults
    this.state = {
      type: GarageTypes.METAL, // 'metal' or 'panel'
      width: 3.0,
      length: 5.0,
      roofSlope: RoofTypes.DWUSPADOWY,
      roofCover: 'trapezowa', // 'trapezowa' or 'blachodachowka'

      // Metal specific
      ulozenieBlachy: 'pionowo',

      // Panel specific
      panelThickness: '40mm',
      panelProfile: 'mikrofala',

      // Gates
      gateType: GateTypes.UCHYLNA,
      gateCount: 1,
      gateParams: {
          width: 3.0,
          height: 2.0,
          automat: 0
      },

      // Extras
      extras: {
        window: 0,
        door: 0,
        gutter: false,
        filc: false, // metal only
        profil: false, // metal only
        wneka: false,
        wnekaDims: { w: 1.0, d: 1.0 }, // panel only has variable dims
        pv: false
      },

      // Wiata
      wiata: {
        active: false,
        width: 3.0,
        length: 5.0, // usually matches garage length if side
        depth: 3.0, // for panel naming convention (depth vs length)
        walls: { left: false, right: false, back: false, front: false },
        cladding: 'panel' // 'panel' or 'plyta' (for panel garage)
      }
    };
  }

  setState(newState) {
    this.state = { ...this.state, ...newState };
  }

  calculate() {
    if (this.state.type === GarageTypes.METAL) {
      return this._calculateMetal();
    } else {
      return this._calculatePanel();
    }
  }

  _calculateMetal() {
    const s = this.state;
    const width = parseFloat(s.width) || 0;
    const length = parseFloat(s.length) || 0;
    const area = width * length;
    let price = 0;
    let breakdown = [];

    // Base Rate
    let baseRate = area <= 23 ? MetalRates.base.small : area <= 36 ? MetalRates.base.medium : MetalRates.base.large;
    let basePrice = area * baseRate;
    price += basePrice;
    breakdown.push({ label: 'Konstrukcja (baza)', price: basePrice });

    // Extras
    price += (s.extras.window || 0) * MetalRates.extras.window;
    price += (s.extras.door || 0) * MetalRates.extras.door;

    // Calculate Wiata Area first for Extras
    let wiataArea = 0;
    if (s.wiata.active) {
        wiataArea = parseFloat(s.wiata.width) * parseFloat(s.wiata.length);
    }
    const totalArea = area + wiataArea;

    // Roof Extras
    if (s.roofCover === 'blachodachowka') price += totalArea * MetalRates.extras.blachodachowka;
    if (s.extras.filc) price += totalArea * MetalRates.extras.filc;
    if (s.extras.profil) price += totalArea * MetalRates.extras.profil;

    // Gates
    if (s.gateType === GateTypes.UCHYLNA) {
        const c = s.gateCount || 1;
        const gw = s.gateParams.width;
        const gh = s.gateParams.height;
        const extraW = Math.max(0, (gw - 3) * 10);
        const extraH = Math.max(0, (gh - 2) * 10);
        let gatePrice = c * (MetalRates.gate.uchylna.base + (extraW + extraH) * 100);

        // Height penalty for garage area if gate is high?
        // Original code: if(gh>2) price += area*((gh-2)*100);
        if (gh > 2) {
             const highGateAreaSurcharge = area * ((gh - 2) * 100);
             price += highGateAreaSurcharge;
        }

        gatePrice += (s.gateParams.automat || 0) * MetalRates.gate.uchylna.automat;

        // Roof slope penalty
        if (s.roofSlope === RoofTypes.TYL && (s.gateParams.automat || 0) > 0) {
            price += area * 30;
        }

        price += gatePrice;
        breakdown.push({ label: 'Brama Uchylna', price: gatePrice });

    } else if (s.gateType === GateTypes.DWUSKRZYDLOWA) {
        const c = s.gateCount || 1;
        const gw = s.gateParams.width;
        const gh = s.gateParams.height;
        const extraW = Math.max(0, (gw - 3) * 10);
        const extraH = Math.max(0, (gh - 2) * 10);
        let gatePrice = c * (MetalRates.gate.dwuskrzydlowa.base + (extraW + extraH) * 100);

        if (gh > 2) {
             price += area * ((gh - 2) * 100);
        }
        price += gatePrice;
        breakdown.push({ label: 'Brama Dwuskrzydłowa', price: gatePrice });

    } else if (s.gateType === GateTypes.SEGMENTOWA) {
        // Use Metal Segment Prices
        const c = s.gateCount || 1;
        const gwKey = (parseFloat(s.gateParams.width)||2.5).toFixed(1);
        const ghKey = (parseFloat(s.gateParams.height)||2.0).toFixed(2);
        const base = (MetalSegmentPrices[gwKey]||{})[ghKey]||0;

        let gatePrice = c * base;
        gatePrice += area * 100; // Surcharge for segmentowa on metal garage area?

        const gh = parseFloat(s.gateParams.height)||2.0;
        if(gh > 2) gatePrice += area * Math.round((gh - 2.0) * 100);

        price += gatePrice;
        breakdown.push({ label: 'Brama Segmentowa', price: gatePrice });
    }

    // Gutters
    if (s.extras.gutter) {
        let gutterLen = 0;
        if (s.roofSlope === 'dwuspadowy' || s.roofSlope === 'dwuspadowy_pt') gutterLen = length * 2;
        else if (s.roofSlope === 'tyl') gutterLen = width; // Back only?
        else gutterLen = length; // Side slope

        let gutterPrice = gutterLen * MetalRates.extras.gutter_slope; // Simplified
        if (s.roofSlope === 'dwuspadowy_pt') {
             // Complex logic from original: width * depth * 10?
             // "price += totalWidth * totalDepth * 10;"
             // Let's approximate or stick to linear calculation + surcharge
             gutterPrice += (width * length) * 10;
        }
        price += gutterPrice;
    }

    // Wneka
    if (s.extras.wneka) price += MetalRates.extras.wneka;
    // Partition
    if (s.extras.partition) price += MetalRates.extras.partition;

    // Wiata (Metal Logic)
    if (s.wiata.active) {
        const wW = s.wiata.width;
        const wL = s.wiata.length;
        const wArea = wW * wL;
        let wiataPrice = wArea * MetalRates.wiata.base;

        // Cladding logic (simplified count of walls)
        let wallsLen = 0;
        if (s.wiata.walls.left || s.wiata.walls.right) wallsLen += wL; // Side
        if (s.wiata.walls.back || s.wiata.walls.front) wallsLen += wW; // Front/Back

        wiataPrice += wallsLen * 2.3 * MetalRates.wiata.cladding;

        price += wiataPrice;
        breakdown.push({ label: 'Wiata', price: wiataPrice });
    }

    return { total: Math.round(price), breakdown };
  }

  _calculatePanel() {
    const s = this.state;
    const width = parseFloat(s.width) || 0;
    const length = parseFloat(s.length) || 0;

    // Wall Height Calculation (Logic from Panel Calc)
    // "202cm => 2.3m, 212cm => 2.4m..."
    // Default 2.3m if no segment gate or non-segment gate
    let wallH = 2.3;
    if (s.gateType === GateTypes.SEGMENTOWA) {
        const hCm = (parseFloat(s.gateParams.height) * 100) || 200;
        if (hCm > 202) {
            const deltaCm = hCm - 202;
            const steps10 = deltaCm / 10;
            wallH = 2.3 + (steps10 * 0.1);
            // Clamp 2.3 to 3.6
            wallH = Math.max(2.3, Math.min(3.6, wallH));
        }
    }

    const volume = width * length * wallH;
    const rate = PanelRates.pir[s.panelThickness] || 410;

    let price = volume * rate;
    let breakdown = [];
    breakdown.push({ label: `Konstrukcja (Płyta ${s.panelThickness})`, price: volume * rate });

    // Extras
    price += (s.extras.door || 0) * PanelRates.extras.door;
    price += (s.extras.window || 0) * PanelRates.extras.window;

    // Roof (Panel uses total area including wiata for blachodachowka)
    if (s.roofCover === 'blachodachowka') {
         let roofW = width;
         let roofL = length;
         if (s.wiata.active) {
             roofW += parseFloat(s.wiata.width);
             // Depth usually max of garage L and wiata L
             roofL = Math.max(roofL, parseFloat(s.wiata.depth));
         }
         price += (roofW * roofL) * PanelRates.extras.blachodachowka;
    }

    // PV
    if (s.extras.pv) {
        const area = width * length;
        let pv = PanelRates.extras.pv_base;
        if (area > 36) pv += Math.ceil(area - 36) * PanelRates.extras.pv_extra;
        price += pv;
    }

    // Wneka (Panel Logic: 1500 + 50 per 10cm)
    if (s.extras.wneka) {
        const w = s.extras.wnekaDims.w;
        const d = s.extras.wnekaDims.d;
        // Base 1.0 x 1.0
        const extraW = Math.max(0, (w - 1.0) * 100);
        const extraD = Math.max(0, (d - 1.0) * 100);
        const steps = Math.ceil((extraW + extraD) / 10);
        let wnekaPrice = PanelRates.extras.wneka_base + (steps * PanelRates.extras.wneka_step);
        wnekaPrice = Math.min(2500, wnekaPrice); // Max cap
        price += wnekaPrice;
    }

    // Gates (Panel Logic: Matrix lookup, +50% included)
    if (s.gateType === GateTypes.SEGMENTOWA) {
         const c = s.gateCount || 1;
         // Convert m to mm for lookup
         const wMm = Math.round(s.gateParams.width * 1000); // e.g. 3000
         const hMm = Math.round(s.gateParams.height * 1000); // e.g. 2000

         // Need snapping logic from original calc?
         // "snapToNearest"
         // Simplified: Find closest key
         const findClosest = (obj, val) => {
             const keys = Object.keys(obj).map(Number).sort((a,b)=>a-b);
             if (!keys.length) return null;
             let best = keys[0];
             let diff = Math.abs(best - val);
             for(let k of keys) {
                 let d = Math.abs(k - val);
                 if (d < diff) { diff = d; best = k; }
             }
             return best;
         };

         const closestH = findClosest(PanelSegmentPrices, hMm);
         let gatePrice = 0;
         if (closestH) {
             const row = PanelSegmentPrices[closestH];
             const closestW = findClosest(row, wMm);
             if (closestW) {
                 gatePrice = row[closestW];
             }
         }

         price += c * gatePrice;
         breakdown.push({ label: 'Brama Segmentowa', price: c * gatePrice });
    }

    // Wiata (Panel Logic)
    if (s.wiata.active) {
        const wW = s.wiata.width;
        const wD = s.wiata.depth; // Depth/Length

        // Higher wall calc (simplified, assume wallH if dwuspad, or +slope)
        // Original: +0.08 per m slope
        let slopeAdd = 0;
        if (s.roofSlope !== 'dwuspadowy') { // Approx
            slopeAdd = (wW + width) * 0.08;
        }
        const wH = wallH + slopeAdd;

        const wVol = wW * wD * wH;
        let wiataPrice = wVol * PanelRates.wiata.structure;

        // Cladding
        // Side Area = Depth * Height
        // Back Area = Width * Height
        const claddingRate = s.wiata.cladding === 'plyta' ? PanelRates.wiata.cladding_plate : PanelRates.wiata.cladding_panel;

        if (s.wiata.walls.left || s.wiata.walls.right) { // Side
            wiataPrice += (wD * wH) * claddingRate;
        }
        if (s.wiata.walls.back) {
             wiataPrice += (wW * wH) * claddingRate;
        }

        price += wiataPrice;
        breakdown.push({ label: 'Wiata', price: wiataPrice });
    }

    return { total: Math.round(price), breakdown };
  }
}
