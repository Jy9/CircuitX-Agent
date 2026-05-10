class App {
    constructor() {
        this.schematic = new Schematic();
        this.renderer = new Renderer(
            document.getElementById('schematic-canvas'),
            this.schematic
        );
        this.agent = new CircuitAgent(this.schematic);

        this.currentTool = 'select';
        this.selectedComponent = null;
        this.selectedWire = null;
        this.isDragging = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.dragOffsetX = 0;
        this.dragOffsetY = 0;
        this.isPanning = false;
        this.panStartX = 0;
        this.panStartY = 0;
        this.panOffsetStartX = 0;
        this.panOffsetStartY = 0;

        this.wirePoints = [];
        this.isWiring = false;

        this.undoStack = [];
        this.redoStack = [];

        this._initPalette();
        this._initToolbar();
        this._initCanvas();
        this._initAgent();
        this._initResize();
        this._initKeyboard();

        this.renderer.zoomToFit();
        this.renderer.startRenderLoop();

        this._addSystemMessage('欢迎使用电路原理图 Agent！你可以：\n1. 从左侧元件库拖拽元件到画布\n2. 在下方输入自然语言描述生成电路\n3. 使用工具栏切换选择/连线模式');
    }

    _initPalette() {
        const palette = document.getElementById('component-palette');
        for (const [type, def] of Object.entries(Component.TYPES)) {
            if (type === 'wire_node') continue;
            const item = document.createElement('div');
            item.className = 'palette-item';
            item.draggable = true;
            item.dataset.type = type;
            item.innerHTML = `<span class="symbol">${def.symbol}</span><span class="label">${def.label}</span>`;
            item.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('component-type', type);
                e.dataTransfer.effectAllowed = 'copy';
            });
            palette.appendChild(item);
        }

        const canvas = document.getElementById('schematic-canvas');
        canvas.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
        });

        canvas.addEventListener('drop', (e) => {
            e.preventDefault();
            const type = e.dataTransfer.getData('component-type');
            if (!type) return;

            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            const world = this.renderer.screenToWorld(sx, sy);

            this._saveUndo();
            const comp = this.schematic.addComponent(type, world.x, world.y);
            this._selectComponent(comp);
            this.renderer.render();
        });
    }

    _initToolbar() {
        const buttons = {
            'btn-select': 'select',
            'btn-wire': 'wire',
            'btn-delete': 'delete'
        };

        for (const [id, tool] of Object.entries(buttons)) {
            document.getElementById(id).addEventListener('click', () => {
                this.currentTool = tool;
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                document.getElementById(id).classList.add('active');
                this._cancelWiring();
            });
        }

        document.getElementById('btn-undo').addEventListener('click', () => this._undo());
        document.getElementById('btn-redo').addEventListener('click', () => this._redo());
        document.getElementById('btn-clear').addEventListener('click', () => {
            if (this.schematic.components.length === 0 && this.schematic.wires.length === 0) return;
            this._saveUndo();
            this.schematic.clear();
            this._deselectAll();
            this.renderer.render();
            this._addAgentMessage('画布已清空。');
        });
        document.getElementById('btn-export').addEventListener('click', () => {
            this.renderer.exportPNG();
        });
        document.getElementById('btn-zoom-in').addEventListener('click', () => this.renderer.zoomIn());
        document.getElementById('btn-zoom-out').addEventListener('click', () => this.renderer.zoomOut());
        document.getElementById('btn-zoom-fit').addEventListener('click', () => this.renderer.zoomToFit());
    }

    _initCanvas() {
        const canvas = document.getElementById('schematic-canvas');

        canvas.addEventListener('mousedown', (e) => this._onMouseDown(e));
        canvas.addEventListener('mousemove', (e) => this._onMouseMove(e));
        canvas.addEventListener('mouseup', (e) => this._onMouseUp(e));
        canvas.addEventListener('dblclick', (e) => this._onDoubleClick(e));
        canvas.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    _initAgent() {
        const input = document.getElementById('agent-input');
        const sendBtn = document.getElementById('btn-send');

        sendBtn.addEventListener('click', () => this._sendAgentQuery());
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this._sendAgentQuery();
        });

        document.querySelectorAll('.suggestion-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                input.value = btn.dataset.query;
                this._sendAgentQuery();
            });
        });

        document.getElementById('btn-toggle-agent').addEventListener('click', () => {
            document.getElementById('agent-panel').classList.toggle('collapsed');
        });

        document.querySelector('.agent-header').addEventListener('click', (e) => {
            if (e.target.id !== 'btn-toggle-agent') {
                document.getElementById('agent-panel').classList.toggle('collapsed');
            }
        });
    }

    _initResize() {
        window.addEventListener('resize', () => this.renderer.resize());
        this.renderer.resize();
    }

    _initKeyboard() {
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT') return;

            if (e.key === 'Delete' || e.key === 'Backspace') {
                this._deleteSelected();
            } else if (e.key === 'r' || e.key === 'R') {
                if (this.selectedComponent) {
                    this._saveUndo();
                    this.selectedComponent.rotation = (this.selectedComponent.rotation + 90) % 360;
                    this.renderer.render();
                }
            } else if (e.ctrlKey && e.key === 'z') {
                e.preventDefault();
                this._undo();
            } else if (e.ctrlKey && e.key === 'y') {
                e.preventDefault();
                this._redo();
            } else if (e.key === 'Escape') {
                this._cancelWiring();
                this._deselectAll();
                this.renderer.render();
            } else if (e.key === 'v' || e.key === 'V') {
                this.currentTool = 'select';
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                document.getElementById('btn-select').classList.add('active');
            } else if (e.key === 'w' || e.key === 'W') {
                this.currentTool = 'wire';
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                document.getElementById('btn-wire').classList.add('active');
            }
        });
    }

    _getCanvasPos(e) {
        const rect = this.renderer.canvas.getBoundingClientRect();
        return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
    }

    _onMouseDown(e) {
        const { sx, sy } = this._getCanvasPos(e);
        const world = this.renderer.screenToWorld(sx, sy);

        if (e.button === 1 || (e.button === 0 && e.altKey)) {
            this.isPanning = true;
            this.panStartX = sx;
            this.panStartY = sy;
            this.panOffsetStartX = this.renderer.offsetX;
            this.panOffsetStartY = this.renderer.offsetY;
            this.renderer.canvas.style.cursor = 'grabbing';
            return;
        }

        if (e.button === 2) {
            this.isPanning = true;
            this.panStartX = sx;
            this.panStartY = sy;
            this.panOffsetStartX = this.renderer.offsetX;
            this.panOffsetStartY = this.renderer.offsetY;
            this.renderer.canvas.style.cursor = 'grabbing';
            return;
        }

        if (this.currentTool === 'wire') {
            this._handleWireClick(world);
            return;
        }

        if (this.currentTool === 'select') {
            const pin = this.schematic.findPinNear(world.x, world.y);
            const comp = this.schematic.findComponentAt(world.x, world.y);
            const wire = !comp ? this.schematic.findWireAt(world.x, world.y) : null;

            if (comp) {
                this._saveUndo();
                this._selectComponent(comp);
                this.isDragging = true;
                this.dragStartX = world.x;
                this.dragStartY = world.y;
                this.dragOffsetX = comp.x - world.x;
                this.dragOffsetY = comp.y - world.y;
                this.renderer.canvas.style.cursor = 'move';
            } else if (wire) {
                this._selectWire(wire);
            } else {
                this._deselectAll();
                this.isPanning = true;
                this.panStartX = sx;
                this.panStartY = sy;
                this.panOffsetStartX = this.renderer.offsetX;
                this.panOffsetStartY = this.renderer.offsetY;
                this.renderer.canvas.style.cursor = 'grabbing';
            }
        }

        if (this.currentTool === 'delete') {
            const comp = this.schematic.findComponentAt(world.x, world.y);
            if (comp) {
                this._saveUndo();
                this.schematic.removeComponent(comp.id);
                this._deselectAll();
                this.renderer.render();
                return;
            }
            const wire = this.schematic.findWireAt(world.x, world.y);
            if (wire) {
                this._saveUndo();
                this.schematic.removeWire(wire.id);
                this._deselectAll();
                this.renderer.render();
            }
        }
    }

    _onMouseMove(e) {
        const { sx, sy } = this._getCanvasPos(e);
        const world = this.renderer.screenToWorld(sx, sy);

        if (this.isPanning) {
            const dx = sx - this.panStartX;
            const dy = sy - this.panStartY;
            this.renderer.offsetX = this.panOffsetStartX + dx;
            this.renderer.offsetY = this.panOffsetStartY + dy;
            this.renderer.render();
            return;
        }

        if (this.isDragging && this.selectedComponent) {
            this.selectedComponent.x = world.x + this.dragOffsetX;
            this.selectedComponent.y = world.y + this.dragOffsetY;
            this.selectedComponent.snapToGrid();
            this.renderer.render();
            return;
        }

        const pin = this.schematic.findPinNear(world.x, world.y);
        this.renderer.hoveredPin = pin;

        const comp = this.schematic.findComponentAt(world.x, world.y);
        this.renderer.hoveredComponent = comp;

        if (this.currentTool === 'wire') {
            this.renderer.canvas.style.cursor = 'crosshair';
        } else if (comp) {
            this.renderer.canvas.style.cursor = 'pointer';
        } else {
            this.renderer.canvas.style.cursor = 'default';
        }

        this.renderer.render();
    }

    _onMouseUp(e) {
        if (this.isPanning) {
            this.isPanning = false;
            this.renderer.canvas.style.cursor = this.currentTool === 'wire' ? 'crosshair' : 'default';
            return;
        }

        if (this.isDragging) {
            this.isDragging = false;
            this.renderer.canvas.style.cursor = 'pointer';
            this._updatePropertyPanel();
        }
    }

    _onDoubleClick(e) {
        const { sx, sy } = this._getCanvasPos(e);
        const world = this.renderer.screenToWorld(sx, sy);
        const comp = this.schematic.findComponentAt(world.x, world.y);
        if (comp) {
            this._showPropertyEditor(comp);
        }
    }

    _onWheel(e) {
        e.preventDefault();
        const { sx, sy } = this._getCanvasPos(e);
        const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
        this.renderer._zoomAt(sx, sy, factor);
    }

    _handleWireClick(world) {
        const pin = this.schematic.findPinNear(world.x, world.y);
        const snapX = pin ? pin.pos.x : Math.round(world.x / GRID) * GRID;
        const snapY = pin ? pin.pos.y : Math.round(world.y / GRID) * GRID;

        this.wirePoints.push({ x: snapX, y: snapY });
        this.isWiring = true;

        if (this.wirePoints.length >= 2) {
            this._saveUndo();
            const wire = this.schematic.addWire(this.wirePoints);
            this.wirePoints = [];
            this.isWiring = false;
            this.renderer.render();
        }
    }

    _cancelWiring() {
        this.wirePoints = [];
        this.isWiring = false;
    }

    _selectComponent(comp) {
        this._deselectAll();
        comp.selected = true;
        this.selectedComponent = comp;
        this._updatePropertyPanel();
        this.renderer.render();
    }

    _selectWire(wire) {
        this._deselectAll();
        wire.selected = true;
        this.selectedWire = wire;
        this.renderer.render();
    }

    _deselectAll() {
        if (this.selectedComponent) {
            this.selectedComponent.selected = false;
            this.selectedComponent = null;
        }
        if (this.selectedWire) {
            this.selectedWire.selected = false;
            this.selectedWire = null;
        }
        document.getElementById('property-panel').innerHTML = '<p class="hint">选中元件查看属性</p>';
        this.renderer.render();
    }

    _deleteSelected() {
        if (this.selectedComponent) {
            this._saveUndo();
            this.schematic.removeComponent(this.selectedComponent.id);
            this._deselectAll();
            this.renderer.render();
        } else if (this.selectedWire) {
            this._saveUndo();
            this.schematic.removeWire(this.selectedWire.id);
            this._deselectAll();
            this.renderer.render();
        }
    }

    _updatePropertyPanel() {
        const panel = document.getElementById('property-panel');
        if (!this.selectedComponent) {
            panel.innerHTML = '<p class="hint">选中元件查看属性</p>';
            return;
        }

        const comp = this.selectedComponent;
        const typeDef = Component.TYPES[comp.type];
        let html = '';

        html += `<div class="prop-row"><span class="prop-label">类型</span><span class="prop-value">${typeDef?.label || comp.type}</span></div>`;
        html += `<div class="prop-row"><span class="prop-label">ID</span><span class="prop-value">#${comp.id}</span></div>`;
        html += `<div class="prop-row"><span class="prop-label">位置</span><span class="prop-value">(${comp.x}, ${comp.y})</span></div>`;
        html += `<div class="prop-row"><span class="prop-label">旋转</span><span class="prop-value">${comp.rotation}°</span></div>`;

        for (const [key, value] of Object.entries(comp.props)) {
            html += `<div class="prop-row"><span class="prop-label">${key}</span><input class="prop-input" data-prop="${key}" value="${value}" /></div>`;
        }

        panel.innerHTML = html;

        panel.querySelectorAll('.prop-input').forEach(input => {
            input.addEventListener('change', (e) => {
                const prop = e.target.dataset.prop;
                this._saveUndo();
                comp.props[prop] = e.target.value;
                this.renderer.render();
            });
        });
    }

    _showPropertyEditor(comp) {
        this._selectComponent(comp);
    }

    _sendAgentQuery() {
        const input = document.getElementById('agent-input');
        const query = input.value.trim();
        if (!query) return;

        this._addUserMessage(query);
        input.value = '';

        if (query === '分析' || query === '分析电路' || query === 'analyze') {
            const analysis = this.agent.analyzeCircuit();
            this._addAgentMessage(analysis);
            return;
        }

        this._saveUndo();
        const result = this.agent.processQuery(query);

        if (result.success) {
            for (const wirePts of result.wires) {
                this.schematic.addWire(wirePts);
            }
            this._addAgentMessage(result.message);
            setTimeout(() => {
                this.renderer.zoomToFit();
            }, 100);
        } else {
            this._addAgentMessage(result.message);
        }
    }

    _addUserMessage(text) {
        const container = document.getElementById('chat-messages');
        const msg = document.createElement('div');
        msg.className = 'chat-msg user';
        msg.textContent = text;
        container.appendChild(msg);
        container.scrollTop = container.scrollHeight;
    }

    _addAgentMessage(text) {
        const container = document.getElementById('chat-messages');
        const msg = document.createElement('div');
        msg.className = 'chat-msg agent';
        msg.textContent = text;
        container.appendChild(msg);
        container.scrollTop = container.scrollHeight;
    }

    _addSystemMessage(text) {
        const container = document.getElementById('chat-messages');
        const msg = document.createElement('div');
        msg.className = 'chat-msg system';
        msg.textContent = text;
        container.appendChild(msg);
    }

    _saveUndo() {
        const state = {
            components: this.schematic.components.map(c => ({
                type: c.type, x: c.x, y: c.y, rotation: c.rotation,
                props: { ...c.props }, id: c.id
            })),
            wires: this.schematic.wires.map(w => ({
                points: w.points.map(p => ({ ...p })),
                id: w.id
            })),
            nextCompName: { ...this.schematic.nextCompName },
            nextCompId: Component._nextId,
            nextWireId: Wire._nextId
        };
        this.undoStack.push(JSON.stringify(state));
        if (this.undoStack.length > 50) this.undoStack.shift();
        this.redoStack = [];
    }

    _undo() {
        if (this.undoStack.length === 0) return;
        const current = {
            components: this.schematic.components.map(c => ({
                type: c.type, x: c.x, y: c.y, rotation: c.rotation,
                props: { ...c.props }, id: c.id
            })),
            wires: this.schematic.wires.map(w => ({
                points: w.points.map(p => ({ ...p })),
                id: w.id
            })),
            nextCompName: { ...this.schematic.nextCompName },
            nextCompId: Component._nextId,
            nextWireId: Wire._nextId
        };
        this.redoStack.push(JSON.stringify(current));

        const state = JSON.parse(this.undoStack.pop());
        this._restoreState(state);
    }

    _redo() {
        if (this.redoStack.length === 0) return;
        const current = {
            components: this.schematic.components.map(c => ({
                type: c.type, x: c.x, y: c.y, rotation: c.rotation,
                props: { ...c.props }, id: c.id
            })),
            wires: this.schematic.wires.map(w => ({
                points: w.points.map(p => ({ ...p })),
                id: w.id
            })),
            nextCompName: { ...this.schematic.nextCompName },
            nextCompId: Component._nextId,
            nextWireId: Wire._nextId
        };
        this.undoStack.push(JSON.stringify(current));

        const state = JSON.parse(this.redoStack.pop());
        this._restoreState(state);
    }

    _restoreState(state) {
        this.schematic.components = [];
        this.schematic.wires = [];
        this.schematic.nextCompName = state.nextCompName;
        Component._nextId = state.nextCompId;
        Wire._nextId = state.nextWireId;

        for (const cd of state.components) {
            const comp = new Component(cd.type, cd.x, cd.y, cd.props);
            comp.id = cd.id;
            comp.rotation = cd.rotation;
            this.schematic.components.push(comp);
        }

        for (const wd of state.wires) {
            const wire = new Wire();
            wire.id = wd.id;
            wire.points = wd.points;
            this.schematic.wires.push(wire);
        }

        this._deselectAll();
        this.renderer.render();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
