class Renderer {
    constructor(canvas, schematic) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.schematic = schematic;
        this.offsetX = 0;
        this.offsetY = 0;
        this.scale = 1;
        this.hoveredComponent = null;
        this.hoveredPin = null;
        this.animFrame = null;
    }

    resize() {
        const container = this.canvas.parentElement;
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = container.clientWidth * dpr;
        this.canvas.height = container.clientHeight * dpr;
        this.canvas.style.width = container.clientWidth + 'px';
        this.canvas.style.height = container.clientHeight + 'px';
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.render();
    }

    screenToWorld(sx, sy) {
        return {
            x: (sx - this.offsetX) / this.scale,
            y: (sy - this.offsetY) / this.scale
        };
    }

    worldToScreen(wx, wy) {
        return {
            x: wx * this.scale + this.offsetX,
            y: wy * this.scale + this.offsetY
        };
    }

    zoomToFit() {
        const bounds = this.schematic.getBounds();
        const cw = this.canvas.clientWidth;
        const ch = this.canvas.clientHeight;
        const padding = 60;
        const scaleX = (cw - padding * 2) / bounds.width;
        const scaleY = (ch - padding * 2) / bounds.height;
        this.scale = Math.min(scaleX, scaleY, 3);
        this.offsetX = (cw - bounds.width * this.scale) / 2 - bounds.x * this.scale;
        this.offsetY = (ch - bounds.height * this.scale) / 2 - bounds.y * this.scale;
        this.render();
    }

    zoomIn() {
        const cw = this.canvas.clientWidth / 2;
        const ch = this.canvas.clientHeight / 2;
        this._zoomAt(cw, ch, 1.2);
    }

    zoomOut() {
        const cw = this.canvas.clientWidth / 2;
        const ch = this.canvas.clientHeight / 2;
        this._zoomAt(cw, ch, 1 / 1.2);
    }

    _zoomAt(sx, sy, factor) {
        const before = this.screenToWorld(sx, sy);
        this.scale *= factor;
        this.scale = Math.max(0.2, Math.min(5, this.scale));
        this.offsetX = sx - before.x * this.scale;
        this.offsetY = sy - before.y * this.scale;
        this.render();
    }

    pan(dx, dy) {
        this.offsetX += dx;
        this.offsetY += dy;
        this.render();
    }

    render() {
        const ctx = this.ctx;
        const cw = this.canvas.clientWidth;
        const ch = this.canvas.clientHeight;

        ctx.clearRect(0, 0, cw, ch);
        ctx.fillStyle = '#1e1f35';
        ctx.fillRect(0, 0, cw, ch);

        ctx.save();
        ctx.translate(this.offsetX, this.offsetY);
        ctx.scale(this.scale, this.scale);

        this._drawGrid(ctx, cw, ch);
        this._drawWires(ctx);
        this._drawComponents(ctx);
        this._drawPinHighlights(ctx);

        ctx.restore();
    }

    _drawGrid(ctx, cw, ch) {
        const gridSize = GRID;
        const startX = Math.floor(-this.offsetX / this.scale / gridSize) * gridSize;
        const startY = Math.floor(-this.offsetY / this.scale / gridSize) * gridSize;
        const endX = startX + cw / this.scale + gridSize * 2;
        const endY = startY + ch / this.scale + gridSize * 2;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        for (let x = startX; x < endX; x += gridSize) {
            for (let y = startY; y < endY; y += gridSize) {
                ctx.beginPath();
                ctx.arc(x, y, 1, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    _drawWires(ctx) {
        for (const wire of this.schematic.wires) {
            if (wire.points.length < 2) continue;

            ctx.beginPath();
            ctx.strokeStyle = wire.selected ? '#6c63ff' : '#4ecdc4';
            ctx.lineWidth = wire.selected ? 2.5 : 2;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            ctx.moveTo(wire.points[0].x, wire.points[0].y);
            for (let i = 1; i < wire.points.length; i++) {
                ctx.lineTo(wire.points[i].x, wire.points[i].y);
            }
            ctx.stroke();
        }
    }

    _drawComponents(ctx) {
        for (const comp of this.schematic.components) {
            const typeDef = Component.TYPES[comp.type];
            if (!typeDef || !typeDef.draw) continue;

            ctx.save();
            ctx.translate(comp.x + comp.width / 2, comp.y + comp.height / 2);
            ctx.rotate((comp.rotation * Math.PI) / 180);
            ctx.translate(-comp.width / 2, -comp.height / 2);

            if (comp.selected) {
                ctx.strokeStyle = '#6c63ff';
                ctx.fillStyle = '#6c63ff';
                ctx.lineWidth = 2;
                ctx.strokeRect(-4, -4, comp.width + 8, comp.height + 8);
                ctx.fillStyle = 'rgba(108, 99, 255, 0.08)';
                ctx.fillRect(-4, -4, comp.width + 8, comp.height + 8);
            }

            if (this.hoveredComponent === comp && !comp.selected) {
                ctx.strokeStyle = 'rgba(108, 99, 255, 0.4)';
                ctx.lineWidth = 1;
                ctx.strokeRect(-4, -4, comp.width + 8, comp.height + 8);
            }

            ctx.strokeStyle = comp.selected ? '#6c63ff' : '#e8e8f0';
            ctx.fillStyle = comp.selected ? '#6c63ff' : '#e8e8f0';
            ctx.lineWidth = 1.5;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            ctx.font = '9px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            typeDef.draw(ctx, comp);

            ctx.restore();

            this._drawPins(ctx, comp);
        }
    }

    _drawPins(ctx, comp) {
        const pins = comp.getTransformedPins();
        for (const pin of pins) {
            ctx.beginPath();
            ctx.arc(pin.x, pin.y, 3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 107, 107, 0.5)';
            ctx.fill();
            ctx.strokeStyle = '#ff6b6b';
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }
    }

    _drawPinHighlights(ctx) {
        if (this.hoveredPin) {
            const p = this.hoveredPin.pos;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(108, 99, 255, 0.3)';
            ctx.fill();
            ctx.strokeStyle = '#6c63ff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
    }

    startRenderLoop() {
        const loop = () => {
            this.render();
            this.animFrame = requestAnimationFrame(loop);
        };
        loop();
    }

    stopRenderLoop() {
        if (this.animFrame) {
            cancelAnimationFrame(this.animFrame);
            this.animFrame = null;
        }
    }

    exportPNG() {
        const bounds = this.schematic.getBounds();
        const padding = 40;
        const exportScale = 2;
        const w = (bounds.width + padding * 2) * exportScale;
        const h = (bounds.height + padding * 2) * exportScale;

        const offscreen = document.createElement('canvas');
        offscreen.width = w;
        offscreen.height = h;
        const ctx = offscreen.getContext('2d');

        ctx.fillStyle = '#1e1f35';
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.scale(exportScale, exportScale);
        ctx.translate(-bounds.x + padding, -bounds.y + padding);

        const origScale = this.scale;
        const origOffX = this.offsetX;
        const origOffY = this.offsetY;
        const origHovered = this.hoveredComponent;
        const origHoveredPin = this.hoveredPin;

        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.hoveredComponent = null;
        this.hoveredPin = null;

        this._drawWires(ctx);
        this._drawComponents(ctx);

        this.scale = origScale;
        this.offsetX = origOffX;
        this.offsetY = origOffY;
        this.hoveredComponent = origHovered;
        this.hoveredPin = origHoveredPin;

        ctx.restore();

        const link = document.createElement('a');
        link.download = 'schematic.png';
        link.href = offscreen.toDataURL('image/png');
        link.click();
    }
}
