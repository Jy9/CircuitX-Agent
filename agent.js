class CircuitAgent {
    constructor(schematic) {
        this.schematic = schematic;
        this.templates = this._buildTemplates();
        this.knowledgeBase = this._buildKnowledgeBase();
    }

    _buildTemplates() {
        return {
            'led': {
                description: 'LED电路：电源通过限流电阻驱动LED',
                generate: (params) => this._genLEDCircuit(params)
            },
            'rc_lowpass': {
                description: 'RC低通滤波器：电阻串联、电容并联到地',
                generate: (params) => this._genRCLowpass(params)
            },
            'rc_highpass': {
                description: 'RC高通滤波器：电容串联、电阻并联到地',
                generate: (params) => this._genRCHighpass(params)
            },
            'voltage_divider': {
                description: '分压电路：两个电阻串联分压',
                generate: (params) => this._genVoltageDivider(params)
            },
            'common_emitter': {
                description: '共射放大电路：NPN三极管共射极放大',
                generate: (params) => this._genCommonEmitter(params)
            },
            'rl_series': {
                description: 'RL串联电路：电阻和电感串联',
                generate: (params) => this._genRLSeries(params)
            },
            'lc_filter': {
                description: 'LC滤波器：电感串联、电容并联',
                generate: (params) => this._genLCFilter(params)
            },
            'half_wave_rectifier': {
                description: '半波整流电路：二极管整流',
                generate: (params) => this._genHalfWaveRectifier(params)
            },
            'full_wave_rectifier': {
                description: '全波整流电路：桥式整流',
                generate: (params) => this._genFullWaveRectifier(params)
            },
            'switch_circuit': {
                description: '开关电路：开关控制负载通断',
                generate: (params) => this._genSwitchCircuit(params)
            }
        };
    }

    _buildKnowledgeBase() {
        return {
            keywords: {
                led: ['led', '发光二极管', '灯', '指示灯', '闪烁'],
                resistor: ['电阻', '限流', '上拉', '下拉', '分压', '负载'],
                capacitor: ['电容', '滤波', '耦合', '旁路', '去耦', '平滑'],
                inductor: ['电感', '扼流', '滤波电感'],
                vdc: ['直流', '电源', 'vcc', 'vdd', '电池', '供电'],
                vac: ['交流', 'ac', '市电', '正弦'],
                gnd: ['地', 'gnd', '接地', '参考地'],
                npn: ['npn', '三极管', '放大', '开关管'],
                pnp: ['pnp'],
                diode: ['二极管', '整流', '保护', '续流'],
                switch_btn: ['开关', '按钮', '按键', '切换'],
                rc_lowpass: ['rc低通', '低通滤波', 'rc滤波', '低通'],
                rc_highpass: ['rc高通', '高通滤波', '高通'],
                voltage_divider: ['分压', '分压器', '电压分配'],
                common_emitter: ['共射', '放大电路', '共射放大', '三极管放大'],
                lc_filter: ['lc滤波', 'lc滤波器'],
                half_wave_rectifier: ['半波整流', '整流'],
                full_wave_rectifier: ['全波整流', '桥式整流', '全桥'],
                rl_series: ['rl串联', 'rl电路'],
                switch_circuit: ['开关电路', '按键控制']
            },
            units: {
                resistance: { pattern: /(\d+\.?\d*)\s*(Ω|ohm|kΩ|MΩ|k|M)/i, convert: (v, u) => this._convertUnit(v, u, 'Ω') },
                capacitance: { pattern: /(\d+\.?\d*)\s*(pF|nF|μF|uF|mF|F)/i, convert: (v, u) => this._convertUnit(v, u, 'F') },
                inductance: { pattern: /(\d+\.?\d*)\s*(pH|nH|μH|uH|mH|H)/i, convert: (v, u) => this._convertUnit(v, u, 'H') },
                voltage: { pattern: /(\d+\.?\d*)\s*(mV|V|kV)/i, convert: (v, u) => this._convertUnit(v, u, 'V') }
            }
        };
    }

    _convertUnit(value, unit, baseUnit) {
        const num = parseFloat(value);
        const u = unit.toLowerCase();
        if (baseUnit === 'Ω') {
            if (u.includes('m')) return (num * 1e6) + baseUnit;
            if (u.includes('k')) return num + 'k' + baseUnit;
            return num + baseUnit;
        }
        if (baseUnit === 'F') {
            if (u.includes('pf')) return num + 'pF';
            if (u.includes('nf')) return num + 'nF';
            if (u.includes('uf') || u.includes('μf')) return num + 'μF';
            if (u.includes('mf')) return num + 'mF';
            return num + 'F';
        }
        if (baseUnit === 'H') {
            if (u.includes('ph')) return num + 'pH';
            if (u.includes('nh')) return num + 'nH';
            if (u.includes('uh') || u.includes('μh')) return num + 'μH';
            if (u.includes('mh')) return num + 'mH';
            return num + 'H';
        }
        if (baseUnit === 'V') {
            if (u.includes('mv')) return num + 'mV';
            if (u.includes('kv')) return num + 'kV';
            return num + 'V';
        }
        return num + unit;
    }

    processQuery(query) {
        const q = query.toLowerCase().trim();

        const template = this._matchTemplate(q);
        if (template) {
            const params = this._extractParams(q);
            const result = template.generate(params);
            return {
                success: true,
                message: result.message,
                components: result.components,
                wires: result.wires
            };
        }

        const components = this._extractComponents(q);
        if (components.length > 0) {
            const result = this._generateFromComponents(components, q);
            return {
                success: true,
                message: result.message,
                components: result.components,
                wires: result.wires
            };
        }

        return {
            success: false,
            message: '抱歉，我暂时无法理解这个电路描述。你可以尝试以下方式：\n• 描述具体电路类型，如"LED电路"、"RC低通滤波器"\n• 列出元件，如"一个电阻和一个电容"\n• 使用建议按钮快速生成示例电路'
        };
    }

    _matchTemplate(query) {
        let bestMatch = null;
        let bestScore = 0;

        for (const [key, tmpl] of Object.entries(this.templates)) {
            const keywords = this.knowledgeBase.keywords[key] || [];
            let score = 0;
            for (const kw of keywords) {
                if (query.includes(kw)) {
                    score += kw.length;
                }
            }
            if (score > bestScore) {
                bestScore = score;
                bestMatch = tmpl;
            }
        }

        return bestScore > 0 ? bestMatch : null;
    }

    _extractParams(query) {
        const params = {};
        for (const [key, def] of Object.entries(this.knowledgeBase.units)) {
            const match = query.match(def.pattern);
            if (match) {
                params[key] = def.convert(match[1], match[2]);
            }
        }
        return params;
    }

    _extractComponents(query) {
        const found = [];
        const compKeywords = {
            resistor: ['电阻'],
            capacitor: ['电容'],
            inductor: ['电感'],
            led: ['led', '发光二极管'],
            diode: ['二极管'],
            npn: ['npn', '三极管'],
            vdc: ['电源', '直流电源'],
            switch_btn: ['开关', '按键']
        };

        for (const [type, kws] of Object.entries(compKeywords)) {
            for (const kw of kws) {
                if (query.includes(kw)) {
                    found.push(type);
                    break;
                }
            }
        }
        return found;
    }

    _generateFromComponents(compTypes, query) {
        const startX = 200;
        const startY = 200;
        const spacing = 120;
        const components = [];
        const wires = [];

        const gnd = this.schematic.addComponent('gnd', startX + spacing * (compTypes.length - 1) / 2, startY + 160);
        components.push(gnd);

        const vdc = this.schematic.addComponent('vdc', startX + spacing * (compTypes.length - 1) / 2, startY - 80);
        components.push(vdc);

        let prevPin = { comp: vdc, pinIdx: 0 };

        for (let i = 0; i < compTypes.length; i++) {
            const comp = this.schematic.addComponent(compTypes[i], startX + spacing * i, startY + 40);
            components.push(comp);

            if (i === 0) {
                wires.push([
                    vdc.getWorldPinPos(0),
                    comp.getWorldPinPos(0)
                ]);
            } else {
                const prevComp = components[components.length - 2];
                wires.push([
                    prevComp.getWorldPinPos(prevComp.pins.length > 1 ? 1 : 0),
                    comp.getWorldPinPos(0)
                ]);
            }
        }

        const lastComp = components[components.length - 1];
        wires.push([
            lastComp.getWorldPinPos(lastComp.pins.length > 1 ? 1 : 0),
            vdc.getWorldPinPos(1)
        ]);

        return {
            message: `已生成包含 ${compTypes.map(t => Component.TYPES[t]?.label || t).join('、')} 的电路。`,
            components,
            wires
        };
    }

    _genLEDCircuit(params) {
        const sx = 200, sy = 160;
        const v = params.voltage || '5V';
        const r = params.resistance || '330Ω';

        const vdc = this.schematic.addComponent('vdc', sx + 80, sy - 80, { voltage: v });
        const r1 = this.schematic.addComponent('resistor', sx, sy + 20, { resistance: r });
        const led = this.schematic.addComponent('led', sx + 100, sy + 20);
        const gnd = this.schematic.addComponent('gnd', sx + 80, sy + 120);

        const wires = [
            [vdc.getWorldPinPos(0), r1.getWorldPinPos(0)],
            [r1.getWorldPinPos(1), led.getWorldPinPos(0)],
            [led.getWorldPinPos(1), { x: led.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y - 20 }],
            [{ x: vdc.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y - 20 }, gnd.getWorldPinPos(0)],
            [vdc.getWorldPinPos(1), { x: vdc.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y - 20 }]
        ];

        return {
            message: `已生成LED电路：${v}电源 → ${r}限流电阻 → LED → 接地。限流电阻值根据电源电压和LED正向压降(约2V, 20mA)计算。`,
            components: [vdc, r1, led, gnd],
            wires
        };
    }

    _genRCLowpass(params) {
        const sx = 200, sy = 180;
        const r = params.resistance || '1kΩ';
        const c = params.capacitance || '100nF';

        const vin = this.schematic.addComponent('vdc', sx - 60, sy - 40, { voltage: params.voltage || '5V', name: 'Vin' });
        const r1 = this.schematic.addComponent('resistor', sx + 40, sy, { resistance: r });
        const c1 = this.schematic.addComponent('capacitor', sx + 160, sy + 40, { capacitance: c });
        c1.rotation = 90;
        const gnd = this.schematic.addComponent('gnd', sx + 160, sy + 120);
        const gnd2 = this.schematic.addComponent('gnd', sx - 60, sy + 80);

        const rPin0 = r1.getWorldPinPos(0);
        const rPin1 = r1.getWorldPinPos(1);
        const cPin0 = c1.getWorldPinPos(0);
        const cPin1 = c1.getWorldPinPos(1);

        const wires = [
            [vin.getWorldPinPos(0), { x: vin.getWorldPinPos(0).x, y: rPin0.y }],
            [{ x: vin.getWorldPinPos(0).x, y: rPin0.y }, rPin0],
            [rPin1, cPin0],
            [cPin1, gnd.getWorldPinPos(0)],
            [vin.getWorldPinPos(1), gnd2.getWorldPinPos(0)]
        ];

        const fc = (1 / (2 * Math.PI * parseFloat(r) * parseFloat(c) * 1e-9)).toFixed(0);
        return {
            message: `已生成RC低通滤波器：输入→${r}电阻→输出，${c}电容接地。截止频率约 ${fc} Hz。`,
            components: [vin, r1, c1, gnd, gnd2],
            wires
        };
    }

    _genRCHighpass(params) {
        const sx = 200, sy = 180;
        const c = params.capacitance || '100nF';
        const r = params.resistance || '1kΩ';

        const vin = this.schematic.addComponent('vdc', sx - 60, sy - 40, { voltage: params.voltage || '5V', name: 'Vin' });
        const c1 = this.schematic.addComponent('capacitor', sx + 40, sy, { capacitance: c });
        const r1 = this.schematic.addComponent('resistor', sx + 140, sy + 40, { resistance: r });
        r1.rotation = 90;
        const gnd = this.schematic.addComponent('gnd', sx + 140, sy + 120);
        const gnd2 = this.schematic.addComponent('gnd', sx - 60, sy + 80);

        const cPin1 = c1.getWorldPinPos(1);
        const rPin0 = r1.getWorldPinPos(0);

        const wires = [
            [vin.getWorldPinPos(0), { x: vin.getWorldPinPos(0).x, y: c1.getWorldPinPos(0).y }],
            [{ x: vin.getWorldPinPos(0).x, y: c1.getWorldPinPos(0).y }, c1.getWorldPinPos(0)],
            [cPin1, rPin0],
            [r1.getWorldPinPos(1), gnd.getWorldPinPos(0)],
            [vin.getWorldPinPos(1), gnd2.getWorldPinPos(0)]
        ];

        return {
            message: `已生成RC高通滤波器：输入→${c}电容→输出，${r}电阻接地。高频信号通过，低频信号被衰减。`,
            components: [vin, c1, r1, gnd, gnd2],
            wires
        };
    }

    _genVoltageDivider(params) {
        const sx = 200, sy = 160;
        const r1v = params.resistance || '10kΩ';

        const vin = this.schematic.addComponent('vdc', sx - 40, sy - 80, { voltage: params.voltage || '12V', name: 'Vin' });
        const r1 = this.schematic.addComponent('resistor', sx + 40, sy - 20, { resistance: r1v, name: 'R1' });
        r1.rotation = 90;
        const r2 = this.schematic.addComponent('resistor', sx + 40, sy + 60, { resistance: '10kΩ', name: 'R2' });
        r2.rotation = 90;
        const gnd = this.schematic.addComponent('gnd', sx + 40, sy + 160);

        const wires = [
            [vin.getWorldPinPos(0), { x: vin.getWorldPinPos(0).x, y: r1.getWorldPinPos(0).y }],
            [{ x: vin.getWorldPinPos(0).x, y: r1.getWorldPinPos(0).y }, r1.getWorldPinPos(0)],
            [r1.getWorldPinPos(1), r2.getWorldPinPos(0)],
            [r2.getWorldPinPos(1), gnd.getWorldPinPos(0)],
            [vin.getWorldPinPos(1), { x: vin.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y }],
            [{ x: vin.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y }, gnd.getWorldPinPos(0)]
        ];

        return {
            message: `已生成分压电路：${params.voltage || '12V'}输入→R1(${r1v})→R2(10kΩ)→接地。中点输出电压 = Vin × R2/(R1+R2) = ${(parseFloat(params.voltage || 12) * 10 / (parseFloat(r1v) + 10)).toFixed(1)}V。`,
            components: [vin, r1, r2, gnd],
            wires
        };
    }

    _genCommonEmitter(params) {
        const sx = 180, sy = 140;

        const vcc = this.schematic.addComponent('vdc', sx + 120, sy - 80, { voltage: '12V', name: 'VCC' });
        const rc = this.schematic.addComponent('resistor', sx + 100, sy + 10, { resistance: '4.7kΩ', name: 'Rc' });
        rc.rotation = 90;
        const q1 = this.schematic.addComponent('npn', sx + 80, sy + 80);
        const rb = this.schematic.addComponent('resistor', sx - 20, sy + 60, { resistance: '100kΩ', name: 'Rb' });
        const cin = this.schematic.addComponent('capacitor', sx - 100, sy + 60, { capacitance: '10μF', name: 'Cin' });
        const re = this.schematic.addComponent('resistor', sx + 80, sy + 180, { resistance: '1kΩ', name: 'Re' });
        re.rotation = 90;
        const ce = this.schematic.addComponent('capacitor', sx + 160, sy + 180, { capacitance: '100μF', name: 'Ce' });
        ce.rotation = 90;
        const gnd = this.schematic.addComponent('gnd', sx + 80, sy + 280);
        const gnd2 = this.schematic.addComponent('gnd', sx - 100, sy + 160);

        const wires = [
            [vcc.getWorldPinPos(0), rc.getWorldPinPos(0)],
            [rc.getWorldPinPos(1), q1.getWorldPinPos(1)],
            [cin.getWorldPinPos(0), { x: cin.getWorldPinPos(0).x - 40, y: cin.getWorldPinPos(0).y }],
            [cin.getWorldPinPos(1), rb.getWorldPinPos(0)],
            [rb.getWorldPinPos(1), q1.getWorldPinPos(0)],
            [q1.getWorldPinPos(2), re.getWorldPinPos(0)],
            [re.getWorldPinPos(1), gnd.getWorldPinPos(0)],
            [ce.getWorldPinPos(0), { x: ce.getWorldPinPos(0).x, y: re.getWorldPinPos(0).y }],
            [ce.getWorldPinPos(1), gnd.getWorldPinPos(0)],
            [vcc.getWorldPinPos(1), { x: vcc.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y }],
            [{ x: vcc.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y }, gnd.getWorldPinPos(0)],
            [cin.getWorldPinPos(0), { x: cin.getWorldPinPos(0).x, y: gnd2.getWorldPinPos(0).y - 20 }],
            [{ x: cin.getWorldPinPos(0).x, y: gnd2.getWorldPinPos(0).y - 20 }, gnd2.getWorldPinPos(0)]
        ];

        return {
            message: '已生成共射放大电路：NPN三极管Q1，Rb偏置(100kΩ)，Rc集电极电阻(4.7kΩ)，Re发射极电阻(1kΩ)，Cin输入耦合电容，Ce发射极旁路电容。电压增益 ≈ -Rc/Re ≈ -4.7倍。',
            components: [vcc, rc, q1, rb, cin, re, ce, gnd, gnd2],
            wires
        };
    }

    _genRLSeries(params) {
        const sx = 200, sy = 180;

        const vin = this.schematic.addComponent('vdc', sx - 40, sy - 40, { voltage: params.voltage || '12V', name: 'Vin' });
        const r1 = this.schematic.addComponent('resistor', sx + 40, sy, { resistance: params.resistance || '100Ω' });
        const l1 = this.schematic.addComponent('inductor', sx + 140, sy, { inductance: params.inductance || '10mH' });
        const gnd = this.schematic.addComponent('gnd', sx + 200, sy + 80);
        const gnd2 = this.schematic.addComponent('gnd', sx - 40, sy + 80);

        const wires = [
            [vin.getWorldPinPos(0), { x: vin.getWorldPinPos(0).x, y: r1.getWorldPinPos(0).y }],
            [{ x: vin.getWorldPinPos(0).x, y: r1.getWorldPinPos(0).y }, r1.getWorldPinPos(0)],
            [r1.getWorldPinPos(1), l1.getWorldPinPos(0)],
            [l1.getWorldPinPos(1), { x: l1.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y - 20 }],
            [{ x: l1.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y - 20 }, gnd.getWorldPinPos(0)],
            [vin.getWorldPinPos(1), gnd2.getWorldPinPos(0)]
        ];

        return {
            message: `已生成RL串联电路：${params.voltage || '12V'}电源→${params.resistance || '100Ω'}电阻→${params.inductance || '10mH'}电感→接地。时间常数 τ = L/R。`,
            components: [vin, r1, l1, gnd, gnd2],
            wires
        };
    }

    _genLCFilter(params) {
        const sx = 200, sy = 180;

        const vin = this.schematic.addComponent('vdc', sx - 40, sy - 40, { voltage: params.voltage || '12V', name: 'Vin' });
        const l1 = this.schematic.addComponent('inductor', sx + 40, sy, { inductance: params.inductance || '10mH' });
        const c1 = this.schematic.addComponent('capacitor', sx + 160, sy + 40, { capacitance: params.capacitance || '100μF' });
        c1.rotation = 90;
        const gnd = this.schematic.addComponent('gnd', sx + 160, sy + 120);
        const gnd2 = this.schematic.addComponent('gnd', sx - 40, sy + 80);

        const wires = [
            [vin.getWorldPinPos(0), { x: vin.getWorldPinPos(0).x, y: l1.getWorldPinPos(0).y }],
            [{ x: vin.getWorldPinPos(0).x, y: l1.getWorldPinPos(0).y }, l1.getWorldPinPos(0)],
            [l1.getWorldPinPos(1), c1.getWorldPinPos(0)],
            [c1.getWorldPinPos(1), gnd.getWorldPinPos(0)],
            [vin.getWorldPinPos(1), gnd2.getWorldPinPos(0)]
        ];

        return {
            message: `已生成LC滤波器：${params.inductance || '10mH'}电感串联→${params.capacitance || '100μF'}电容并联接地。谐振频率 f = 1/(2π√LC)。`,
            components: [vin, l1, c1, gnd, gnd2],
            wires
        };
    }

    _genHalfWaveRectifier(params) {
        const sx = 200, sy = 180;

        const vac = this.schematic.addComponent('vac', sx - 40, sy - 40, { voltage: params.voltage || '12V', name: 'VAC' });
        const d1 = this.schematic.addComponent('diode', sx + 60, sy, { name: 'D1' });
        const r1 = this.schematic.addComponent('resistor', sx + 180, sy + 40, { resistance: '1kΩ', name: 'RL' });
        r1.rotation = 90;
        const gnd = this.schematic.addComponent('gnd', sx + 180, sy + 120);
        const gnd2 = this.schematic.addComponent('gnd', sx - 40, sy + 80);

        const wires = [
            [vac.getWorldPinPos(0), { x: vac.getWorldPinPos(0).x, y: d1.getWorldPinPos(0).y }],
            [{ x: vac.getWorldPinPos(0).x, y: d1.getWorldPinPos(0).y }, d1.getWorldPinPos(0)],
            [d1.getWorldPinPos(1), r1.getWorldPinPos(0)],
            [r1.getWorldPinPos(1), gnd.getWorldPinPos(0)],
            [vac.getWorldPinPos(1), gnd2.getWorldPinPos(0)]
        ];

        return {
            message: `已生成半波整流电路：交流电源(${params.voltage || '12V'})→二极管D1→负载电阻RL(1kΩ)→接地。只允许正半周通过，输出为脉动直流。`,
            components: [vac, d1, r1, gnd, gnd2],
            wires
        };
    }

    _genFullWaveRectifier(params) {
        const sx = 180, sy = 160;

        const vac = this.schematic.addComponent('vac', sx - 40, sy + 20, { voltage: params.voltage || '12V', name: 'VAC' });
        const d1 = this.schematic.addComponent('diode', sx + 60, sy - 40, { name: 'D1' });
        const d2 = this.schematic.addComponent('diode', sx + 140, sy - 40, { name: 'D2' });
        d2.rotation = 180;
        const d3 = this.schematic.addComponent('diode', sx + 60, sy + 80, { name: 'D3' });
        d3.rotation = 180;
        const d4 = this.schematic.addComponent('diode', sx + 140, sy + 80, { name: 'D4' });
        const r1 = this.schematic.addComponent('resistor', sx + 240, sy + 20, { resistance: '1kΩ', name: 'RL' });
        r1.rotation = 90;
        const gnd = this.schematic.addComponent('gnd', sx + 240, sy + 120);
        const gnd2 = this.schematic.addComponent('gnd', sx - 40, sy + 140);

        const wires = [
            [vac.getWorldPinPos(0), { x: d1.getWorldPinPos(0).x, y: vac.getWorldPinPos(0).y }],
            [{ x: d1.getWorldPinPos(0).x, y: vac.getWorldPinPos(0).y }, d1.getWorldPinPos(0)],
            [d1.getWorldPinPos(1), d2.getWorldPinPos(1)],
            [d2.getWorldPinPos(0), d4.getWorldPinPos(0)],
            [d1.getWorldPinPos(0), d3.getWorldPinPos(1)],
            [d3.getWorldPinPos(0), d4.getWorldPinPos(1)],
            [d4.getWorldPinPos(0), { x: r1.getWorldPinPos(0).x, y: d4.getWorldPinPos(0).y }],
            [{ x: r1.getWorldPinPos(0).x, y: d4.getWorldPinPos(0).y }, r1.getWorldPinPos(0)],
            [r1.getWorldPinPos(1), gnd.getWorldPinPos(0)],
            [vac.getWorldPinPos(1), gnd2.getWorldPinPos(0)],
            [{ x: d3.getWorldPinPos(0).x, y: gnd.getWorldPinPos(0).y }, gnd.getWorldPinPos(0)]
        ];

        return {
            message: `已生成全波桥式整流电路：交流(${params.voltage || '12V'})→D1-D4桥式整流→负载RL(1kΩ)。正负半周都利用，输出频率为输入2倍。`,
            components: [vac, d1, d2, d3, d4, r1, gnd, gnd2],
            wires
        };
    }

    _genSwitchCircuit(params) {
        const sx = 200, sy = 180;

        const vdc = this.schematic.addComponent('vdc', sx - 40, sy - 40, { voltage: params.voltage || '5V' });
        const sw = this.schematic.addComponent('switch_btn', sx + 60, sy, { name: 'SW' });
        const r1 = this.schematic.addComponent('resistor', sx + 160, sy, { resistance: '1kΩ', name: 'RL' });
        const gnd = this.schematic.addComponent('gnd', sx + 200, sy + 80);
        const gnd2 = this.schematic.addComponent('gnd', sx - 40, sy + 80);

        const wires = [
            [vdc.getWorldPinPos(0), { x: vdc.getWorldPinPos(0).x, y: sw.getWorldPinPos(0).y }],
            [{ x: vdc.getWorldPinPos(0).x, y: sw.getWorldPinPos(0).y }, sw.getWorldPinPos(0)],
            [sw.getWorldPinPos(1), r1.getWorldPinPos(0)],
            [r1.getWorldPinPos(1), { x: r1.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y - 20 }],
            [{ x: r1.getWorldPinPos(1).x, y: gnd.getWorldPinPos(0).y - 20 }, gnd.getWorldPinPos(0)],
            [vdc.getWorldPinPos(1), gnd2.getWorldPinPos(0)]
        ];

        return {
            message: `已生成开关电路：${params.voltage || '5V'}电源→开关SW→负载电阻RL(1kΩ)→接地。开关闭合时负载通电。`,
            components: [vdc, sw, r1, gnd, gnd2],
            wires
        };
    }

    analyzeCircuit() {
        const comps = this.schematic.components;
        if (comps.length === 0) {
            return '画布为空，请先添加元件或使用Agent生成电路。';
        }

        const typeCount = {};
        for (const c of comps) {
            const label = Component.TYPES[c.type]?.label || c.type;
            typeCount[label] = (typeCount[label] || 0) + 1;
        }

        const summary = Object.entries(typeCount)
            .map(([k, v]) => `${k}×${v}`)
            .join('、');

        let analysis = `当前电路包含：${summary}\n`;

        const hasPower = comps.some(c => c.type === 'vdc' || c.type === 'vac');
        const hasGnd = comps.some(c => c.type === 'gnd');
        const hasPassive = comps.some(c => ['resistor', 'capacitor', 'inductor'].includes(c.type));
        const hasActive = comps.some(c => ['npn', 'pnp', 'led', 'diode'].includes(c.type));

        if (!hasPower) analysis += '⚠️ 缺少电源元件\n';
        if (!hasGnd) analysis += '⚠️ 缺少接地参考\n';
        if (hasPassive && hasActive) analysis += '✓ 包含有源和无源元件\n';
        if (hasPower && hasGnd) analysis += '✓ 具备完整供电回路\n';

        const wireCount = this.schematic.wires.length;
        analysis += `连线数：${wireCount}\n`;

        if (wireCount === 0 && comps.length > 1) {
            analysis += '⚠️ 元件之间缺少连线，请使用连线工具连接各元件引脚。';
        }

        return analysis;
    }
}
