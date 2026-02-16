export class GarageVisualizer {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.container.innerHTML = ''; // Clear loading text

    // Create SVG element
    this.svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this.svg.setAttribute("width", "100%");
    this.svg.setAttribute("height", "100%");
    this.svg.setAttribute("viewBox", "0 0 800 600");
    this.svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    this.container.appendChild(this.svg);

    // Groups for layers
    this.gBack = this.createGroup('layer-back');
    this.gStructure = this.createGroup('layer-structure');
    this.gRoof = this.createGroup('layer-roof');
    this.gFront = this.createGroup('layer-front'); // Gates/Windows
  }

  createGroup(id) {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.id = id;
    this.svg.appendChild(g);
    return g;
  }

  clear() {
    this.gBack.innerHTML = '';
    this.gStructure.innerHTML = '';
    this.gRoof.innerHTML = '';
    this.gFront.innerHTML = '';
  }

  update(state) {
    this.clear();

    // 1. Dimensions & Scaling
    // Real world: Width (e.g. 3m), Length (e.g. 5m), Height (2.13m typ)
    const W = parseFloat(state.width) || 3.0;
    const L = parseFloat(state.length) || 5.0;
    const H = 2.3; // Base wall height (approx)

    // Isometric Projection Constants
    // Origin (Front-Bottom-Left corner on screen)
    const originX = 400;
    const originY = 500;
    const scale = 80; // pixels per meter

    // Vectors
    // X-axis (Width) goes right-up
    const vecW = { x: 1 * scale, y: -0.2 * scale };
    // Y-axis (Length) goes left-up (to show side)
    const vecL = { x: -0.6 * scale, y: -0.3 * scale };
    // Z-axis (Height) goes up
    const vecH = { x: 0, y: -1 * scale };

    // Calculate Corners
    // P0: Front-Bottom-Left
    const p0 = { x: originX, y: originY };
    // P1: Front-Bottom-Right
    const p1 = { x: p0.x + W * vecW.x, y: p0.y + W * vecW.y };
    // P2: Back-Bottom-Left
    const p2 = { x: p0.x + L * vecL.x, y: p0.y + L * vecL.y };
    // P3: Back-Bottom-Right (Hidden usually)

    // Top Walls
    // P4: Front-Top-Left
    const p4 = { x: p0.x + H * vecH.x, y: p0.y + H * vecH.y };
    // P5: Front-Top-Right
    const p5 = { x: p1.x + H * vecH.x, y: p1.y + H * vecH.y };
    // P6: Back-Top-Left
    const p6 = { x: p2.x + H * vecH.x, y: p2.y + H * vecH.y };
    // P7: Back-Top-Right
    const p7 = { x: p1.x + L * vecL.x + H * vecH.x, y: p1.y + L * vecL.y + H * vecH.y };

    // Colors
    const colorWall = this.getColorCode(state.wallColor || state.color_walls, '#eeeeee');
    const colorRoof = this.getColorCode(state.roofColor || state.color_roof, '#555555');
    const colorGate = this.getColorCode(state.gateColor || state.color_gate, colorWall);
    const colorInside = '#333333';

    // 2. Draw Structure

    // Side Wall (Left: P2-P0-P4-P6)
    // Always visible in this projection
    this.drawPoly(this.gStructure, [p2, p0, p4, p6], this.shadeColor(colorWall, -0.2));

    // Front Wall (P0-P1-P5-P4)
    this.drawPoly(this.gStructure, [p0, p1, p5, p4], colorWall);

    // 3. Draw Roof
    // Logic for slopes
    const slope = state.roofSlope;
    const roofH = 0.5 * scale; // Peak height relative to wall top

    // Roof Points
    let r0, r1, r2, r3; // Top corners of walls (P4, P5, P7, P6)
    // But we need peak points.

    if (slope === 'dwuspadowy' || slope === 'dwuspadowy_pt') {
        // Peak is in the middle of Width
        const midFront = { x: (p4.x + p5.x)/2, y: (p4.y + p5.y)/2 };
        const midBack = { x: (p6.x + p7.x)/2, y: (p6.y + p7.y)/2 };

        const peakFront = { x: midFront.x + vecH.x * 0.5, y: midFront.y + vecH.y * 0.5 }; // Add height
        const peakBack = { x: midBack.x + vecH.x * 0.5, y: midBack.y + vecH.y * 0.5 };

        // Triangle Front (Gable)
        this.drawPoly(this.gStructure, [p4, p5, peakFront], colorWall);

        // Roof Left Plane (Visible)
        this.drawPoly(this.gRoof, [p4, peakFront, peakBack, p6], colorRoof);

        // Roof Right Plane (Visible?)
        // In this projection (Front-Left), Right plane is P5-PeakFront-PeakBack-P7
        // It might be hidden or visible depending on angle.
        // vecW is (1, -0.2), vecL is (-0.6, -0.3). Looking from slightly left.
        // Left plane is definitely visible. Right plane is partially visible.
        this.drawPoly(this.gRoof, [p5, peakFront, peakBack, p7], this.shadeColor(colorRoof, -0.1));

    } else if (slope === 'tyl') {
        // Spad w tyl: Front is higher.
        // We raise P4 and P5.
        const rise = vecH.y * 0.3; // 30cm rise
        const p4High = { x: p4.x, y: p4.y + rise };
        const p5High = { x: p5.x, y: p5.y + rise };

        // Front Trapezoid
        // Need to redraw/cover the top part of Front Wall which is now higher
        // Or just extend the Front Wall polygon in step 2.
        // Let's just draw the "Gable" part (rectangle extension)
        this.drawPoly(this.gStructure, [p4, p5, p5High, p4High], colorWall);

        // Roof Plane (P4High, P5High, P7, P6)
        this.drawPoly(this.gRoof, [p4High, p5High, p7, p6], colorRoof);

        // Side Triangle (Left)
        this.drawPoly(this.gStructure, [p4, p6, p4High], colorWall);

    } else if (slope === 'lewo') {
        // Spad w lewo (Left is lower). Right is higher.
        const rise = vecH.y * 0.3;
        const p5High = { x: p5.x, y: p5.y + rise };
        const p7High = { x: p7.x, y: p7.y + rise };

        // Front Triangle
        this.drawPoly(this.gStructure, [p4, p5, p5High], colorWall);
        // Roof
        this.drawPoly(this.gRoof, [p4, p5High, p7High, p6], colorRoof);
        // Side (Left) - nothing extra, it's the low side

    } else if (slope === 'prawo') {
        // Spad w prawo (Right is lower). Left is higher.
        const rise = vecH.y * 0.3;
        const p4High = { x: p4.x, y: p4.y + rise };
        const p6High = { x: p6.x, y: p6.y + rise };

        // Front Triangle
        this.drawPoly(this.gStructure, [p4, p5, p4High], colorWall);
        // Roof
        this.drawPoly(this.gRoof, [p4High, p5, p7, p6High], colorRoof);
        // Side Rectangle extension
        this.drawPoly(this.gStructure, [p4, p6, p6High, p4High], colorWall);
    }

    // 4. Draw Gates
    // Gate is on Front Wall (P0-P1-P5-P4)
    if (state.gateType !== 'brak') {
        const count = state.gateCount || 1;
        const totalGap = 0.2; // 20cm gap between gates
        const wallW = W;
        // Assume gates are centered
        const gateW = parseFloat(state.gateParams?.width) || 3.0;
        const gateH = parseFloat(state.gateParams?.height) || 2.0;

        // We can't fit 2x3m gates on a 4m wall. Logic check?
        // Let's just draw what fits or scale down.

        // Start X on wall (relative to P0, along vecW)
        // Center the group of gates
        const totalGateW = count * gateW + (count - 1) * 0.1;
        let startX = (wallW - totalGateW) / 2;

        for (let i=0; i<count; i++) {
            const gw = Math.min(gateW, wallW); // Clamp

            // Base point on line P0->P1
            const gP0 = {
                x: p0.x + (startX * vecW.x),
                y: p0.y + (startX * vecW.y)
            };

            // Draw Gate Rect
            // P0_g -> P1_g (width) -> P2_g (height) -> P3_g
            const gP1 = { x: gP0.x + gw * vecW.x, y: gP0.y + gw * vecW.y };
            const gP2 = { x: gP1.x + gateH * vecH.x, y: gP1.y + gateH * vecH.y };
            const gP3 = { x: gP0.x + gateH * vecH.x, y: gP0.y + gateH * vecH.y };

            this.drawPoly(this.gFront, [gP0, gP1, gP2, gP3], colorGate, '#333');

            // Texture lines for Segmentowa
            if (state.gateType === 'segmentowa') {
                this.drawLines(this.gFront, [gP0, gP3], [gP1, gP2], 5, '#000', 0.1);
            }
            // Texture X for Uchylna
            if (state.gateType === 'uchylna') {
                 // Draw X
            }

            startX += gateW + 0.1;
        }
    }

    // 5. Draw Wiata (Simplified)
    if (state.wiata && state.wiata.active) {
        // Draw a simple ghost box next to it?
        // Or properly attach.
        // Assuming attached to Right side (P1-P5-P7)
        // Vector along W
        const wW = parseFloat(state.wiata.width);
        const wP0 = p1; // Front-Bottom-Right of Garage
        const wP1 = { x: wP0.x + wW * vecW.x, y: wP0.y + wW * vecW.y };
        // Roof
        const wP4 = p5; // Front-Top-Right of Garage
        const wP5 = { x: wP4.x + wW * vecW.x, y: wP4.y + wW * vecW.y }; // Flat roof continuation?

        // Draw Pillars at wP1
        this.drawLine(this.gStructure, wP1, wP5, '#333', 2);
        // Roof line
        this.drawLine(this.gRoof, wP4, wP5, colorRoof, 2);
    }
  }

  drawPoly(group, points, fill, stroke) {
    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    const pts = points.map(p => `${p.x},${p.y}`).join(" ");
    poly.setAttribute("points", pts);
    poly.setAttribute("fill", fill);
    if (stroke) {
        poly.setAttribute("stroke", stroke);
        poly.setAttribute("stroke-width", "1");
    }
    group.appendChild(poly);
    return poly;
  }

  drawLine(group, p1, p2, color, width) {
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", p1.x);
      line.setAttribute("y1", p1.y);
      line.setAttribute("x2", p2.x);
      line.setAttribute("y2", p2.y);
      line.setAttribute("stroke", color);
      line.setAttribute("stroke-width", width || 1);
      group.appendChild(line);
  }

  drawLines(group, startLine, endLine, count, color, opacity) {
      // Draw parallel lines between two vertical lines
      // startLine = [bottom, top], endLine = [bottom, top]
      for(let i=1; i<count; i++) {
          const t = i/count;
          const p1 = {
              x: startLine[0].x + (startLine[1].x - startLine[0].x)*t,
              y: startLine[0].y + (startLine[1].y - startLine[0].y)*t
          };
          const p2 = {
              x: endLine[0].x + (endLine[1].x - endLine[0].x)*t,
              y: endLine[0].y + (endLine[1].y - endLine[0].y)*t
          };
          const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
          l.setAttribute("x1", p1.x);
          l.setAttribute("y1", p1.y);
          l.setAttribute("x2", p2.x);
          l.setAttribute("y2", p2.y);
          l.setAttribute("stroke", color);
          l.setAttribute("stroke-opacity", opacity);
          group.appendChild(l);
      }
  }

  getColorCode(name, fallback) {
      if (!name) return fallback;
      const n = name.toLowerCase();
      const map = {
          'złoty': '#D4A017',
          'dąb': '#D4A017',
          'orzech': '#5D4037',
          'winchester': '#CD853F',
          'antracyt': '#2F4F4F',
          '7016': '#2F4F4F',
          'biały': '#F5F5F5',
          '9010': '#F5F5F5',
          'czerwony': '#8B0000',
          '3011': '#8B0000',
          'brąz': '#4E342E',
          '8017': '#4E342E',
          'srebrny': '#C0C0C0',
          '9006': '#C0C0C0',
          'czarny': '#1a1a1a',
          '9005': '#1a1a1a',
          'zielony': '#228B22',
          'piaskowy': '#F4A460'
      };

      for (const [key, val] of Object.entries(map)) {
          if (n.includes(key)) return val;
      }
      return fallback;
  }

  shadeColor(color, percent) {
      // Simple HEX shader
      var f=parseInt(color.slice(1),16),t=percent<0?0:255,p=percent<0?percent*-1:percent,R=f>>16,G=f>>8&0x00FF,B=f&0x0000FF;
      return "#"+(0x1000000+(Math.round((t-R)*p)+R)*0x10000+(Math.round((t-G)*p)+G)*0x100+(Math.round((t-B)*p)+B)).toString(16).slice(1);
  }
}
