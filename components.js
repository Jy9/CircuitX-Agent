const GRID = 20;

class Pin {
    constructor(x, y, name, direction) {
        this.x = x;
        this.y = y;
        this.name = name;
        this.direction = direction;
        this.connectedTo = [];
    }
}

class Component {
    constructor(type, x, y, props = {}) {
        this.id = Component._nextId++;
        this.type = type;
        this.x = x;
        this.y = y;
        this.rotation = 0;
        this.props = { ...Component.TYPES[type]?.defaults, ...props };
        this.pins = [];
        this.selected = false;
        this.width = Component.TYPES[type]?.width || 60;
        this.height = Component.TYPES[type]?.height || 30;
        this._buildPins();
    }

    _buildPins() {
        this.pins = [];
        const def = Component.TYPES[this.type];
        if (!def) return;
        const pinDefs = def.pins;
        for (const pd of pinDefs) {
            const pin = new Pin(pd.x, pd.y, pd.name, pd.direction);
            this.pins.push(pin);
        }
    }

    getTransformedPins() {
        const cx = this.width / 2;
        const cy = this.height / 2;
        const rad = (this.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        return this.pins.map(pin => {
            const dx = pin.x - cx;
            const dy = pin.y - cy;
            const rx = dx * cos - dy * sin;
            const ry = dx * sin + dy * cos;
            return {
                x: this.x + rx + cx,
                y: this.y + ry + cy,
                name: pin.name,
                direction: pin.direction
            };
        });
    }

    getWorldPinPos(pinIndex) {
        const tp = this.getTransformedPins();
        return tp[pinIndex] || { x: this.x, y: this.y };
    }

    containsPoint(px, py) {
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        const rad = -(this.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const dx = px - cx;
        const dy = py - cy;
        const lx = dx * cos - dy * sin + this.width / 2;
        const ly = dx * sin + dy * cos + this.height / 2;
        const margin = 5;
        return lx >= -margin && lx <= this.width + margin && ly >= -margin && ly <= this.height + margin;
    }

    snapToGrid() {
        this.x = Math.round(this.x / GRID) * GRID;
        this.y = Math.round(this.y / GRID) * GRID;
    }

    clone() {
        const c = new Component(this.type, this.x + GRID, this.y + GRID, { ...this.props });
        c.rotation = this.rotation;
        return c;
    }

    getLabel() {
        const def = Component.TYPES[this.type];
        if (!def) return this.type;
        return def.label || this.type;
    }

    getDisplayValue() {
        const def = Component.TYPES[this.type];
        if (!def) return '';
        if (def.valueKey && this.props[def.valueKey]) {
            return this.props[def.valueKey];
        }
        return '';
    }
}

Component._nextId = 1;

Component.TYPES = {
    resistor: {
        label: '电阻',
        symbol: '🔧',
        width: 60,
        height: 24,
        defaults: { resistance: '1kΩ', name: 'R' },
        valueKey: 'resistance',
        pins: [
            { x: 0, y: 12, name: '1', direction: 'left' },
            { x: 60, y: 12, name: '2', direction: 'right' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cy = h / 2;
            ctx.beginPath();
            ctx.moveTo(0, cy);
            ctx.lineTo(10, cy);
            const zigzag = [
                [10, cy], [14, cy - 6], [22, cy + 6], [30, cy - 6],
                [38, cy + 6], [46, cy - 6], [50, cy], [w, cy]
            ];
            for (const [zx, zy] of zigzag) {
                ctx.lineTo(zx, zy);
            }
            ctx.stroke();
            if (comp.props.resistance) {
                ctx.fillText(comp.props.resistance, w / 2, cy - 10);
            }
            if (comp.props.name) {
                ctx.fillText(comp.props.name, w / 2, cy + 20);
            }
        }
    },
    capacitor: {
        label: '电容',
        symbol: '⚡',
        width: 40,
        height: 30,
        defaults: { capacitance: '100nF', name: 'C' },
        valueKey: 'capacitance',
        pins: [
            { x: 0, y: 15, name: '1', direction: 'left' },
            { x: 40, y: 15, name: '2', direction: 'right' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cy = h / 2;
            const plateX1 = 16;
            const plateX2 = 24;
            ctx.beginPath();
            ctx.moveTo(0, cy);
            ctx.lineTo(plateX1, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(plateX1, 2);
            ctx.lineTo(plateX1, h - 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(plateX2, 2);
            ctx.lineTo(plateX2, h - 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(plateX2, cy);
            ctx.lineTo(w, cy);
            ctx.stroke();
            if (comp.props.capacitance) {
                ctx.fillText(comp.props.capacitance, w / 2, cy - 10);
            }
            if (comp.props.name) {
                ctx.fillText(comp.props.name, w / 2, cy + 24);
            }
        }
    },
    inductor: {
        label: '电感',
        symbol: '🌀',
        width: 60,
        height: 24,
        defaults: { inductance: '10mH', name: 'L' },
        valueKey: 'inductance',
        pins: [
            { x: 0, y: 12, name: '1', direction: 'left' },
            { x: 60, y: 12, name: '2', direction: 'right' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cy = h / 2;
            ctx.beginPath();
            ctx.moveTo(0, cy);
            ctx.lineTo(10, cy);
            const bumps = 4;
            const bumpW = (w - 20) / bumps;
            for (let i = 0; i < bumps; i++) {
                const bx = 10 + i * bumpW;
                ctx.arc(bx + bumpW / 2, cy, bumpW / 2, Math.PI, 0, false);
            }
            ctx.lineTo(w, cy);
            ctx.stroke();
            if (comp.props.inductance) {
                ctx.fillText(comp.props.inductance, w / 2, cy - 12);
            }
            if (comp.props.name) {
                ctx.fillText(comp.props.name, w / 2, cy + 20);
            }
        }
    },
    vdc: {
        label: '直流电源',
        symbol: '🔋',
        width: 40,
        height: 40,
        defaults: { voltage: '5V', name: 'V' },
        valueKey: 'voltage',
        pins: [
            { x: 20, y: 0, name: '+', direction: 'up' },
            { x: 20, y: 40, name: '-', direction: 'down' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cx = w / 2;
            const cy = h / 2;
            const r = 12;
            ctx.beginPath();
            ctx.moveTo(cx, 0);
            ctx.lineTo(cx, cy - r);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - 5, cy - 5);
            ctx.lineTo(cx + 5, cy - 5);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, cy - 10);
            ctx.lineTo(cx, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - 3, cy + 2);
            ctx.lineTo(cx + 3, cy + 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, cy + 5);
            ctx.lineTo(cx, cy + 10);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, cy + r);
            ctx.lineTo(cx, h);
            ctx.stroke();
            if (comp.props.voltage) {
                ctx.fillText(comp.props.voltage, cx + 18, cy + 4);
            }
            if (comp.props.name) {
                ctx.fillText(comp.props.name, cx + 18, cy + 16);
            }
        }
    },
    vac: {
        label: '交流电源',
        symbol: '〰',
        width: 40,
        height: 40,
        defaults: { voltage: '220V', name: 'VAC' },
        valueKey: 'voltage',
        pins: [
            { x: 20, y: 0, name: '+', direction: 'up' },
            { x: 20, y: 40, name: '-', direction: 'down' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cx = w / 2;
            const cy = h / 2;
            const r = 12;
            ctx.beginPath();
            ctx.moveTo(cx, 0);
            ctx.lineTo(cx, cy - r);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            const waveR = 6;
            ctx.moveTo(cx - waveR, cy);
            ctx.bezierCurveTo(cx - waveR / 2, cy - waveR, cx + waveR / 2, cy + waveR, cx + waveR, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, cy + r);
            ctx.lineTo(cx, h);
            ctx.stroke();
            if (comp.props.voltage) {
                ctx.fillText(comp.props.voltage, cx + 18, cy + 4);
            }
            if (comp.props.name) {
                ctx.fillText(comp.props.name, cx + 18, cy + 16);
            }
        }
    },
    gnd: {
        label: '接地',
        symbol: '⏚',
        width: 30,
        height: 30,
        defaults: { name: 'GND' },
        pins: [
            { x: 15, y: 0, name: '1', direction: 'up' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cx = w / 2;
            ctx.beginPath();
            ctx.moveTo(cx, 0);
            ctx.lineTo(cx, 10);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - 10, 10);
            ctx.lineTo(cx + 10, 10);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - 6, 16);
            ctx.lineTo(cx + 6, 16);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - 2, 22);
            ctx.lineTo(cx + 2, 22);
            ctx.stroke();
        }
    },
    led: {
        label: 'LED',
        symbol: '💡',
        width: 50,
        height: 30,
        defaults: { color: '红', name: 'LED' },
        valueKey: 'color',
        pins: [
            { x: 0, y: 15, name: 'A', direction: 'left' },
            { x: 50, y: 15, name: 'K', direction: 'right' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cy = h / 2;
            const triX1 = 12;
            const triX2 = 32;
            ctx.beginPath();
            ctx.moveTo(0, cy);
            ctx.lineTo(triX1, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(triX1, cy - 8);
            ctx.lineTo(triX1, cy + 8);
            ctx.lineTo(triX2, cy);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(triX2, cy - 8);
            ctx.lineTo(triX2, cy + 8);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(triX2, cy);
            ctx.lineTo(w, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(triX2 + 2, cy - 10);
            ctx.lineTo(triX2 + 8, cy - 16);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(triX2 + 6, cy - 10);
            ctx.lineTo(triX2 + 12, cy - 16);
            ctx.stroke();
            const arrowLen = 5;
            ctx.beginPath();
            ctx.moveTo(triX2 + 8, cy - 16);
            ctx.lineTo(triX2 + 5, cy - 13);
            ctx.stroke();
            if (comp.props.color) {
                ctx.fillText(comp.props.color, w / 2, cy - 14);
            }
            if (comp.props.name) {
                ctx.fillText(comp.props.name, w / 2, cy + 22);
            }
        }
    },
    diode: {
        label: '二极管',
        symbol: '▶',
        width: 50,
        height: 30,
        defaults: { name: 'D' },
        pins: [
            { x: 0, y: 15, name: 'A', direction: 'left' },
            { x: 50, y: 15, name: 'K', direction: 'right' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cy = h / 2;
            const triX1 = 12;
            const triX2 = 32;
            ctx.beginPath();
            ctx.moveTo(0, cy);
            ctx.lineTo(triX1, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(triX1, cy - 8);
            ctx.lineTo(triX1, cy + 8);
            ctx.lineTo(triX2, cy);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(triX2, cy - 8);
            ctx.lineTo(triX2, cy + 8);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(triX2, cy);
            ctx.lineTo(w, cy);
            ctx.stroke();
            if (comp.props.name) {
                ctx.fillText(comp.props.name, w / 2, cy + 22);
            }
        }
    },
    switch_btn: {
        label: '开关',
        symbol: '🔘',
        width: 50,
        height: 24,
        defaults: { name: 'SW' },
        pins: [
            { x: 0, y: 12, name: '1', direction: 'left' },
            { x: 50, y: 12, name: '2', direction: 'right' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cy = h / 2;
            ctx.beginPath();
            ctx.moveTo(0, cy);
            ctx.lineTo(12, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(12, cy, 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(38, cy, 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(15, cy);
            ctx.lineTo(35, cy - 10);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(38, cy);
            ctx.lineTo(w, cy);
            ctx.stroke();
            if (comp.props.name) {
                ctx.fillText(comp.props.name, w / 2, cy + 20);
            }
        }
    },
    npn: {
        label: 'NPN三极管',
        symbol: '🔺',
        width: 50,
        height: 50,
        defaults: { name: 'Q' },
        pins: [
            { x: 0, y: 25, name: 'B', direction: 'left' },
            { x: 25, y: 0, name: 'C', direction: 'up' },
            { x: 25, y: 50, name: 'E', direction: 'down' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cx = 25;
            const cy = 25;
            ctx.beginPath();
            ctx.moveTo(0, cy);
            ctx.lineTo(14, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(14, 8);
            ctx.lineTo(14, 42);
            ctx.stroke();
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(14, 14);
            ctx.lineTo(34, 4);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(14, 36);
            ctx.lineTo(34, 46);
            ctx.stroke();
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(30, 40);
            ctx.lineTo(34, 46);
            ctx.lineTo(28, 44);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, 0);
            ctx.lineTo(cx, 4);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, 46);
            ctx.lineTo(cx, h);
            ctx.stroke();
            if (comp.props.name) {
                ctx.fillText(comp.props.name, cx + 14, cy + 4);
            }
        }
    },
    pnp: {
        label: 'PNP三极管',
        symbol: '🔻',
        width: 50,
        height: 50,
        defaults: { name: 'Q' },
        pins: [
            { x: 0, y: 25, name: 'B', direction: 'left' },
            { x: 25, y: 0, name: 'E', direction: 'up' },
            { x: 25, y: 50, name: 'C', direction: 'down' }
        ],
        draw(ctx, comp) {
            const w = comp.width;
            const h = comp.height;
            const cx = 25;
            const cy = 25;
            ctx.beginPath();
            ctx.moveTo(0, cy);
            ctx.lineTo(14, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(14, 8);
            ctx.lineTo(14, 42);
            ctx.stroke();
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(14, 14);
            ctx.lineTo(34, 4);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(14, 36);
            ctx.lineTo(34, 46);
            ctx.stroke();
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(18, 12);
            ctx.lineTo(14, 14);
            ctx.lineTo(20, 16);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, 0);
            ctx.lineTo(cx, 4);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, 46);
            ctx.lineTo(cx, h);
            ctx.stroke();
            if (comp.props.name) {
                ctx.fillText(comp.props.name, cx + 14, cy + 4);
            }
        }
    },
    wire_node: {
        label: '节点',
        symbol: '•',
        width: 10,
        height: 10,
        defaults: { name: '' },
        pins: [
            { x: 5, y: 5, name: '1', direction: 'center' }
        ],
        draw(ctx, comp) {
            ctx.beginPath();
            ctx.arc(5, 5, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }
};

class Wire {
    constructor() {
        this.id = Wire._nextId++;
        this.points = [];
        this.selected = false;
    }

    addPoint(x, y) {
        this.points.push({ x: Math.round(x / GRID) * GRID, y: Math.round(y / GRID) * GRID });
    }

    containsPoint(px, py, threshold = 8) {
        for (let i = 0; i < this.points.length - 1; i++) {
            const a = this.points[i];
            const b = this.points[i + 1];
            const dist = pointToSegmentDist(px, py, a.x, a.y, b.x, b.y);
            if (dist < threshold) return true;
        }
        return false;
    }
}

Wire._nextId = 1;

function pointToSegmentDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - ax, py - ay);
    let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

class Schematic {
    constructor() {
        this.components = [];
        this.wires = [];
        this.nextCompName = {};
    }

    addComponent(type, x, y, props = {}) {
        const autoProps = { ...props };
        if (!autoProps.name && Component.TYPES[type]?.defaults?.name) {
            const baseName = Component.TYPES[type].defaults.name;
            if (!this.nextCompName[baseName]) this.nextCompName[baseName] = 1;
            autoProps.name = baseName + this.nextCompName[baseName];
            this.nextCompName[baseName]++;
        }
        const comp = new Component(type, x, y, autoProps);
        comp.snapToGrid();
        this.components.push(comp);
        return comp;
    }

    removeComponent(id) {
        this.components = this.components.filter(c => c.id !== id);
    }

    addWire(points) {
        const wire = new Wire();
        for (const p of points) {
            wire.addPoint(p.x, p.y);
        }
        this.wires.push(wire);
        return wire;
    }

    removeWire(id) {
        this.wires = this.wires.filter(w => w.id !== id);
    }

    findComponentAt(x, y) {
        for (let i = this.components.length - 1; i >= 0; i--) {
            if (this.components[i].containsPoint(x, y)) {
                return this.components[i];
            }
        }
        return null;
    }

    findWireAt(x, y) {
        for (let i = this.wires.length - 1; i >= 0; i--) {
            if (this.wires[i].containsPoint(x, y)) {
                return this.wires[i];
            }
        }
        return null;
    }

    findPinNear(x, y, threshold = 15) {
        let best = null;
        let bestDist = threshold;
        for (const comp of this.components) {
            const pins = comp.getTransformedPins();
            for (let i = 0; i < pins.length; i++) {
                const p = pins[i];
                const d = Math.hypot(x - p.x, y - p.y);
                if (d < bestDist) {
                    bestDist = d;
                    best = { component: comp, pinIndex: i, pos: p };
                }
            }
        }
        return best;
    }

    clear() {
        this.components = [];
        this.wires = [];
        this.nextCompName = {};
    }

    getBounds() {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const c of this.components) {
            minX = Math.min(minX, c.x);
            minY = Math.min(minY, c.y);
            maxX = Math.max(maxX, c.x + c.width);
            maxY = Math.max(maxY, c.y + c.height);
        }
        for (const w of this.wires) {
            for (const p of w.points) {
                minX = Math.min(minX, p.x);
                minY = Math.min(minY, p.y);
                maxX = Math.max(maxX, p.x);
                maxY = Math.max(maxY, p.y);
            }
        }
        if (minX === Infinity) return { x: 0, y: 0, width: 400, height: 300 };
        return { x: minX - 40, y: minY - 40, width: maxX - minX + 80, height: maxY - minY + 80 };
    }
}
