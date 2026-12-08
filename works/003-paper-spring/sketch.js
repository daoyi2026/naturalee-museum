(function () {
      const LOGICAL_W = 450;
      const LOGICAL_H = 600;

      const bgCanvas = document.getElementById("bgCanvas");
      const canvas = document.getElementById("artCanvas");
      const ctx = canvas.getContext("2d");
      const canvasFrame = document.getElementById("canvasFrame");
      const params = {
        windMul: 1.0,
        accelMul: 1.0,
        scrapMul: 1.0,
        glowMul: 1.0,
        showButterflies: true
      };

      // =========================================================================
      // LAYER 0: WebGL GLSL Domain-Warped Emotional Chromatic Fluid Shader
      // Inspired by abstract airbrush / risograph / watercolor emotion spectrum
      // =========================================================================
      const gl = bgCanvas.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true });
      let glProg = null;
      let glUniforms = {};
      const MAX_RIPPLES = 10;
      const rippleData = new Float32Array(MAX_RIPPLES * 4); // (uvX, uvY, startTime, intensity)
      let rippleCursor = 0;

      function initWebGLEmotionShader() {
        if (!gl) return;

        const vsSrc = `
          attribute vec2 aPos;
          varying vec2 vUv;
          void main() {
            vUv = aPos * 0.5 + 0.5;
            gl_Position = vec4(aPos, 0.0, 1.0);
          }
        `;

        const fsSrc = `
          precision highp float;
          varying vec2 vUv;
          uniform float uTime;
          uniform float uActivity;
          uniform vec2 uRes;
          uniform vec4 uRipples[${MAX_RIPPLES}];

          float hash21(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
          }

          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            float a = hash21(i);
            float b = hash21(i + vec2(1.0, 0.0));
            float c = hash21(i + vec2(0.0, 1.0));
            float d = hash21(i + vec2(1.0, 1.0));
            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.52;
            mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
            for (int i = 0; i < 4; i++) {
              v += a * vnoise(p);
              p = rot * p * 2.03 + vec2(13.7, 9.2);
              a *= 0.5;
            }
            return v;
          }

          void main() {
            // Canvas-like UV (y=0 top, y=1 bottom to match 2D Canvas coordinates)
            vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
            vec2 aspect = vec2(uRes.x / uRes.y, 1.0);

            // Click-triggered emotional ripples: physically displace fluid & ignite luminous rings!
            vec2 rippleOffset = vec2(0.0);
            float rippleGlow = 0.0;
            for (int i = 0; i < ${MAX_RIPPLES}; i++) {
              vec4 rp = uRipples[i];
              if (rp.w > 0.001) {
                float age = uTime - rp.z;
                if (age >= 0.0 && age < 4.2) {
                  vec2 delta = (uv - rp.xy) * aspect;
                  float dist = length(delta);
                  float radius = age * 0.34;
                  float ringWidth = 0.065 + age * 0.032;
                  float ring = exp(-pow((dist - radius) / ringWidth, 2.0));
                  float decay = exp(-age * 0.85) * rp.w;
                  vec2 dir = dist > 0.001 ? (delta / dist) : vec2(0.0);
                  float wave = sin((dist - radius) * 32.0);
                  rippleOffset += dir * ring * wave * 0.048 * decay;
                  rippleGlow += ring * decay;
                }
              }
            }

            // Fluid coordinate with gentle accelerating emotional breathing
            float flowT = uTime * (0.14 + uActivity * 0.24);
            vec2 p = (uv + rippleOffset) * vec2(2.35, 3.10);

            // Two-stage Domain Warping (oil-on-water / watercolor bleed interlock)
            vec2 q = vec2(
              fbm(p + vec2(0.0, flowT * 0.42)),
              fbm(p + vec2(5.2, 1.3) - vec2(flowT * 0.36, 0.0))
            );
            vec2 r = vec2(
              fbm(p + 2.45 * q + vec2(1.7, 9.2) + vec2(flowT * 0.30, -flowT * 0.22)),
              fbm(p + 2.45 * q + vec2(8.3, 2.8) + vec2(-flowT * 0.25, flowT * 0.34))
            );
            float f = fbm(p + 2.15 * r);

            // Luminous warm off-white gallery canvas base (matching reference negative space)
            vec3 basePaper = vec3(0.985, 0.968, 0.955);

            // Reference emotional color spectrum:
            vec3 colCobalt   = vec3(0.02, 0.50, 0.99);  // deep electric cobalt blue
            vec3 colMagenta  = vec3(0.99, 0.26, 0.62);  // vibrant rose magenta
            vec3 colCoral    = vec3(1.00, 0.48, 0.54);  // warm coral blush
            vec3 colMint     = vec3(0.22, 0.95, 0.56);  // luminous spring mint green
            vec3 colAqua     = vec3(0.24, 0.94, 0.80);  // glowing cyan-mint
            vec3 colViolet   = vec3(0.71, 0.54, 0.99);  // soft lavender violet
            vec3 colYellow   = vec3(1.00, 0.91, 0.32);  // warm sunlit yellow core
            vec3 colPeach    = vec3(1.00, 0.77, 0.56);  // tender apricot peach

            // Spatial composition anchors inspired by reference layout (organic & asymmetric)
            vec2 wp = uv + rippleOffset + (r - 0.5) * 0.24;

            float mBlueL    = smoothstep(0.58, 0.14, length((wp - vec2(0.16, 0.82)) * vec2(1.1, 0.9)));
            float mBlueR    = smoothstep(0.50, 0.12, length((wp - vec2(0.86, 0.42)) * vec2(1.3, 0.72)));
            float mPinkTop  = smoothstep(0.46, 0.10, length((wp - vec2(0.20, 0.13)) * vec2(0.95, 1.15)));
            float mPinkBot  = smoothstep(0.52, 0.14, length((wp - vec2(0.48, 0.80)) * vec2(1.15, 0.9)));
            float mCoralR   = smoothstep(0.56, 0.15, length((wp - vec2(0.78, 0.80)) * vec2(1.05, 0.9)));
            float mMintMid  = smoothstep(0.44, 0.10, length((wp - vec2(0.26, 0.52)) * vec2(0.95, 1.25)));
            float mMintR    = smoothstep(0.40, 0.10, length((wp - vec2(0.84, 0.92)) * vec2(1.05, 1.15)));
            float mViolet   = smoothstep(0.46, 0.14, length((wp - vec2(0.76, 0.56)) * vec2(1.1, 1.0)));
            float mHeart    = smoothstep(0.32, 0.04, length((wp - vec2(0.52, 0.44)) * vec2(1.1, 1.1)));
            float mPeach    = smoothstep(0.40, 0.12, length((wp - vec2(0.18, 0.34)) * vec2(1.1, 1.1)));

            // Layer fluid clouds with soft airbrush bleed & negative-space breathing channels
            vec3 col = basePaper;
            float veil = smoothstep(0.26, 0.78, f);

            col = mix(col, colPeach,   clamp(mPeach * 0.55 + (1.0 - veil) * 0.10, 0.0, 0.65));
            col = mix(col, colAqua,    clamp(smoothstep(0.46, 0.80, q.y) * 0.48, 0.0, 0.52));
            col = mix(col, colMint,    clamp(mMintMid * 0.85 + mMintR * 0.78 + smoothstep(0.58, 0.86, r.x) * 0.32, 0.0, 0.92));
            col = mix(col, colViolet,  clamp(mViolet * 0.72 + smoothstep(0.56, 0.84, q.x) * 0.25, 0.0, 0.78));
            col = mix(col, colCobalt,  clamp(mBlueL * 0.94 + mBlueR * 0.86, 0.0, 0.95));
            col = mix(col, colCoral,   clamp(mCoralR * 0.84, 0.0, 0.88));
            col = mix(col, colMagenta, clamp(mPinkTop * 0.84 + mPinkBot * 0.88 + smoothstep(0.66, 0.92, f) * 0.22, 0.0, 0.92));

            // Glowing warm yellow-magenta emotional heart (where the stamen filaments erupt)
            col = mix(col, colYellow,  clamp(mHeart * (0.68 + 0.18 * sin(uTime * 1.4)), 0.0, 0.82));

            // Crisp organic negative-space luminous ribbons slicing through color fields
            float ribbon = smoothstep(0.035, 0.0, abs(f - 0.52) - 0.004) * smoothstep(0.25, 0.75, q.x);
            col = mix(col, basePaper, clamp(ribbon * 0.65, 0.0, 0.68));

            // Emotional ripple luminous bloom right around user clicks
            vec3 rippleTint = mix(colYellow, colMagenta, 0.5 + 0.5 * sin(uTime * 2.2 + f * 6.0));
            col = mix(col, mix(col, rippleTint, 0.55) + vec3(0.14), clamp(rippleGlow * 0.65, 0.0, 0.65));

            // Slight vitality saturation boost as more white paper tears away
            float luma = dot(col, vec3(0.299, 0.587, 0.114));
            col = mix(vec3(luma), col, 1.0 + uActivity * 0.14);

            // Tactile Risograph / fine canvas weave grain (eliminates plastic digital gradient look!)
            vec2 px = uv * uRes;
            float weave = sin(px.x * 1.65) * sin(px.y * 1.65) * 0.014;
            float grain = (hash21(floor(px) + fract(uTime * 0.01)) - 0.5) * 0.062;
            col += weave + grain;

            gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
          }
        `;

        function compile(type, src) {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            return null;
          }
          return sh;
        }

        const vs = compile(gl.VERTEX_SHADER, vsSrc);
        const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
        if (!vs || !fs) return;

        glProg = gl.createProgram();
        gl.attachShader(glProg, vs);
        gl.attachShader(glProg, fs);
        gl.linkProgram(glProg);
        if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) {
          glProg = null;
          return;
        }

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(glProg, "aPos");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        glUniforms = {
          uTime: gl.getUniformLocation(glProg, "uTime"),
          uActivity: gl.getUniformLocation(glProg, "uActivity"),
          uRes: gl.getUniformLocation(glProg, "uRes"),
          uRipples: gl.getUniformLocation(glProg, "uRipples")
        };
      }
      initWebGLEmotionShader();

      // High-DPI logical scaling for both WebGL bgCanvas and 2D artCanvas
      let dpr = Math.min(window.devicePixelRatio || 1, 2.25);
      function setupCanvasResolution() {
        dpr = Math.min(window.devicePixelRatio || 1, 2.25);
        const pw = Math.round(LOGICAL_W * dpr);
        const ph = Math.round(LOGICAL_H * dpr);
        bgCanvas.width = pw;
        bgCanvas.height = ph;
        canvas.width = pw;
        canvas.height = ph;
        if (gl) {
          gl.viewport(0, 0, pw, ph);
        }
        ctx.setTransform(pw / LOGICAL_W, 0, 0, ph / LOGICAL_H, 0, 0);
      }
      setupCanvasResolution();

      // Offscreen canvases for true single-layer matte paper + clipped matte flaps
      const paperBaseCanvas = document.createElement("canvas");
      paperBaseCanvas.width = LOGICAL_W;
      paperBaseCanvas.height = LOGICAL_H;
      const paperBaseCtx = paperBaseCanvas.getContext("2d");

      const paperMaskCanvas = document.createElement("canvas");
      paperMaskCanvas.width = LOGICAL_W;
      paperMaskCanvas.height = LOGICAL_H;
      const paperMaskCtx = paperMaskCanvas.getContext("2d");

      const paperFlapsCanvas = document.createElement("canvas");
      paperFlapsCanvas.width = LOGICAL_W;
      paperFlapsCanvas.height = LOGICAL_H;
      const paperFlapsCtx = paperFlapsCanvas.getContext("2d");

      // Pure crisp matte white paper with ultra-subtle neutral paper grain
      let matteGrainPattern = null;

      const GRID_COLS = 18;
      const GRID_ROWS = 24;
      const coverageGrid = new Uint8Array(GRID_COLS * GRID_ROWS);

      function buildPaperTexture() {
        paperBaseCtx.fillStyle = "#ffffff";
        paperBaseCtx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // Ultra-subtle neutral matte white grain so it stays pure white without looking flat plastic
        const imgData = paperBaseCtx.getImageData(0, 0, LOGICAL_W, LOGICAL_H);
        const data = imgData.data;
        let seed = 1337;
        function rand() {
          seed = (seed * 16807) % 2147483647;
          return (seed - 1) / 2147483646;
        }
        for (let i = 0; i < data.length; i += 4) {
          const drop = rand() * 5.0;
          const v = Math.round(255 - drop);
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
        }
        paperBaseCtx.putImageData(imgData, 0, 0);
        matteGrainPattern = paperFlapsCtx.createPattern(paperBaseCanvas, "no-repeat");
      }
      buildPaperTexture();

      // =========================================================================
      // LAYER 1 (2D Under Paper): Radiating Stamen Filaments, Sinuous Contour
      // Lines & Airbrush Splatter Dots inspired by the reference digital artwork
      // =========================================================================
      const EMOTION_CORE = { x: LOGICAL_W * 0.52, y: LOGICAL_H * 0.44 };
      const filaments = [];
      const contourCurves = [];
      const splatterDots = [];
      const clickRippleRings = [];

      function initEmotionArtworkDetails() {
        filaments.length = 0;
        contourCurves.length = 0;
        splatterDots.length = 0;

        // 78 swirling, coiling, organically entangled "thought threads" (no straight rays!)
        const threadPalettes = [
          ["rgba(255, 224, 72, ", "rgba(246, 48, 152, ", "rgba(235, 62, 162, "],
          ["rgba(255, 198, 92, ", "rgba(255, 86, 138, ", "rgba(180, 118, 255, "],
          ["rgba(255, 232, 108, ", "rgba(238, 62, 178, ", "rgba(46, 206, 224, "],
          ["rgba(255, 176, 116, ", "rgba(244, 54, 146, ", "rgba(62, 232, 156, "]
        ];
        for (let i = 0; i < 78; i++) {
          const startAng = Math.random() * Math.PI * 2;
          const startDist = Math.random() * 22;
          const segCount = 13 + Math.floor(Math.random() * 6);
          const stepLen = 11 + Math.random() * 14;
          // Curvature profile: spirals, S-bends, loose coils & tangled loops
          const turnDir = Math.random() > 0.5 ? 1 : -1;
          const curlRate = turnDir * (0.18 + Math.random() * 0.38);
          const curlFreq = 0.32 + Math.random() * 0.52;
          const curlPhase = Math.random() * Math.PI * 2;
          const sBendAmp = 0.28 + Math.random() * 0.55;
          const rotSpeed = (Math.random() > 0.5 ? 1 : -1) * (0.08 + Math.random() * 0.16);
          const waveSpeed = 0.7 + Math.random() * 1.15;
          const dots = [];
          const dCount = 2 + Math.floor(Math.random() * 4);
          for (let d = 0; d < dCount; d++) {
            dots.push({
              seg: 2 + Math.floor(Math.random() * (segCount - 3)),
              r: 0.65 + Math.random() * 1.45,
              offX: (Math.random() - 0.5) * 4.5,
              offY: (Math.random() - 0.5) * 4.5
            });
          }
          filaments.push({
            startAng,
            startDist,
            segCount,
            stepLen,
            curlRate,
            curlFreq,
            curlPhase,
            sBendAmp,
            rotSpeed,
            waveSpeed,
            width: 0.42 + Math.random() * 0.78,
            alpha: 0.26 + Math.random() * 0.46,
            palette: threadPalettes[i % threadPalettes.length],
            dots
          });
        }

        // Graceful sinuous contour ink lines weaving across the emotional color fields
        const lineColors = [
          "rgba(246, 56, 152, 0.52)",
          "rgba(255, 112, 146, 0.46)",
          "rgba(36, 212, 186, 0.42)",
          "rgba(154, 116, 250, 0.40)"
        ];
        for (let i = 0; i < 9; i++) {
          const sx = Math.random() * LOGICAL_W;
          const sy = Math.random() * LOGICAL_H;
          contourCurves.push({
            sx,
            sy,
            c1x: Math.random() * LOGICAL_W,
            c1y: Math.random() * LOGICAL_H,
            c2x: Math.random() * LOGICAL_W,
            c2y: Math.random() * LOGICAL_H,
            ex: Math.random() * LOGICAL_W,
            ey: Math.random() * LOGICAL_H,
            phase: Math.random() * Math.PI * 2,
            freq: 0.55 + Math.random() * 0.65,
            width: 0.65 + Math.random() * 0.8,
            color: lineColors[i % lineColors.length]
          });
        }

        // Clustered airbrush ink splatter dots (non-uniform clusters, power-law sizes)
        const splatColors = [
          "rgba(255, 58, 152, 0.72)",
          "rgba(16, 148, 255, 0.68)",
          "rgba(58, 236, 138, 0.66)",
          "rgba(255, 232, 92, 0.74)",
          "rgba(182, 138, 255, 0.66)",
          "rgba(255, 250, 246, 0.85)"
        ];
        const clusterCenters = [
          { x: 92, y: 420 }, { x: 245, y: 270 }, { x: 372, y: 310 },
          { x: 165, y: 525 }, { x: 335, y: 490 }, { x: 118, y: 120 }
        ];
        for (let i = 0; i < 155; i++) {
          const cl = clusterCenters[i % clusterCenters.length];
          const spread = 24 + Math.random() * 92;
          const a = Math.random() * Math.PI * 2;
          const p = Math.random();
          const r = p < 0.72 ? 0.65 + Math.random() * 1.15 : (p < 0.93 ? 1.8 + Math.random() * 1.6 : 3.5 + Math.random() * 2.2);
          splatterDots.push({
            x: cl.x + Math.cos(a) * spread,
            y: cl.y + Math.sin(a) * spread,
            r,
            phase: Math.random() * Math.PI * 2,
            driftAmp: 2.2 + Math.random() * 5.5,
            color: splatColors[Math.floor(Math.random() * splatColors.length)]
          });
        }
      }
      initEmotionArtworkDetails();

      // Core Artwork State
      let state = "idle"; // idle | tearing | clearing | finale | ended
      let elapsed = 0;
      let clickCount = 0;
      let windEnergy = 0;
      let windGust = 0;
      let emotionActivity = 0.08;
      let paperOpacity = 1.0;
      let openRatio = 0;
      let autoDemo = false;
      let autoClickTimer = 0.8;
      let finaleTimer = 0;
      let finaleButterfliesSpawned = false;
      let rafId = null;
      let lastTime = performance.now();

      const holes = [];
      const scraps = [];
      const butterflies = [];
      const dustMotes = [];
      const sparkles = [];


      // Emit a chromatic emotional ripple in both WebGL shader and 2D stamen/ring layer
      function triggerEmotionRipple(lx, ly, intensity) {
        const idx = rippleCursor * 4;
        rippleData[idx] = lx / LOGICAL_W;
        rippleData[idx + 1] = ly / LOGICAL_H;
        rippleData[idx + 2] = elapsed;
        rippleData[idx + 3] = intensity || 1.0;
        rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;

        clickRippleRings.push({
          x: lx,
          y: ly,
          age: 0,
          maxAge: 1.85,
          maxR: 135 + Math.random() * 55,
          tint: clickCount % 3 === 0
            ? "rgba(255, 86, 168, "
            : (clickCount % 3 === 1 ? "rgba(56, 240, 152, " : "rgba(38, 164, 255, ")
        });
      }

      // Check if a point (px, py) lies inside a specific hole's polygon opening
      function isPointInsideHole(px, py, hole, marginScale) {
        const dx = px - hole.x;
        const dy = py - hole.y;
        const rx = dx * hole.cosRot + dy * hole.sinRot;
        const ry = -dx * hole.sinRot + dy * hole.cosRot;
        const r = hole.radius * (marginScale || 0.94);
        if (r <= 1) return false;
        const nx = rx / (r * hole.aspectX);
        const ny = ry / (r * hole.aspectY);
        return (nx * nx + ny * ny) <= 1.0;
      }

      function holeLocalToWorld(hole, ux, uy, scaleMul) {
        const r = hole.radius * (scaleMul || 1);
        const lx = ux * r * hole.aspectX;
        const ly = uy * r * hole.aspectY;
        return {
          x: hole.x + lx * hole.cosRot - ly * hole.sinRot,
          y: hole.y + lx * hole.sinRot + ly * hole.cosRot
        };
      }

      // Physically conserved nail-puncture hole (exact jigsaw closure)
      function createHole(x, y, baseRadius) {
        const sectorCount = 5 + Math.floor(Math.random() * 3);
        const rawWeights = [];
        let weightSum = 0;
        for (let s = 0; s < sectorCount; s++) {
          const w = 0.62 + Math.random() * 0.96;
          rawWeights.push(w);
          weightSum += w;
        }

        const startOffset = Math.random() * Math.PI * 2;
        const sectorAngles = [];
        let acc = startOffset;
        for (let s = 0; s < sectorCount; s++) {
          sectorAngles.push(acc);
          acc += (rawWeights[s] / weightSum) * Math.PI * 2;
        }

        const aspectX = 0.78 + Math.random() * 0.46;
        const aspectY = 0.78 + Math.random() * 0.46;
        const rot = Math.random() * Math.PI * 2;
        const cosRot = Math.cos(rot);
        const sinRot = Math.sin(rot);

        const apexUx = (Math.random() - 0.5) * 0.28;
        const apexUy = (Math.random() - 0.5) * 0.28;

        const vertices = [];
        for (let s = 0; s < sectorCount; s++) {
          const ang = sectorAngles[s];
          const rad = 0.86 + Math.random() * 0.30;
          vertices.push({
            ux: Math.cos(ang) * rad,
            uy: Math.sin(ang) * rad
          });
        }

        const crackSteps = 8;
        const cracks = [];
        for (let s = 0; s < sectorCount; s++) {
          const v = vertices[s];
          const dx = v.ux - apexUx;
          const dy = v.uy - apexUy;
          const len = Math.hypot(dx, dy) || 1;
          const px = -dy / len;
          const py = dx / len;
          const pts = [];
          for (let k = 0; k <= crackSteps; k++) {
            const u = k / crackSteps;
            const env = Math.sin(u * Math.PI);
            const jag = (k === 0 || k === crackSteps) ? 0 : (Math.random() - 0.5) * 0.13 * env;
            pts.push({
              ux: apexUx + dx * u + px * jag,
              uy: apexUy + dy * u + py * jag
            });
          }
          cracks.push(pts);
        }

        const flaps = [];
        for (let s = 0; s < sectorCount; s++) {
          const sNext = (s + 1) % sectorCount;
          const v0 = vertices[s];
          const v1 = vertices[sNext];
          const tornHinge = [];
          for (let k = 1; k < 7; k++) {
            const u = k / 7;
            tornHinge.push({
              ux: v0.ux + (v1.ux - v0.ux) * u + (Math.random() - 0.5) * 0.06,
              uy: v0.uy + (v1.uy - v0.uy) * u + (Math.random() - 0.5) * 0.06
            });
          }

          flaps.push({
            vStartIdx: s,
            vEndIdx: sNext,
            targetOpen: 0.86 + Math.random() * 0.14,
            curlRoll: 0.22 + Math.random() * 0.18,
            flutterPhase: Math.random() * Math.PI * 2,
            flutterFreq: 3.4 + Math.random() * 3.4,
            detached: Math.random() < 0.10,
            tornHinge
          });
        }

        const hole = {
          x,
          y,
          radius: baseRadius,
          targetRadius: baseRadius,
          maxRadius: baseRadius * (1.22 + Math.random() * 0.18),
          open: 0.06,
          aspectX,
          aspectY,
          cosRot,
          sinRot,
          apexUx,
          apexUy,
          vertices,
          cracks,
          flaps,
          age: 0,
          localGust: 0.95, // localized breeze impulse on this hole only (no global sync jerk!)
          scrapEmitAcc: 0
        };

        // Only gently nudge very close neighboring holes (distance falloff), never jerk distant holes!
        for (let i = 0; i < holes.length; i++) {
          const dist = Math.hypot(holes[i].x - x, holes[i].y - y);
          if (dist < 130) {
            holes[i].localGust = Math.min(1.0, holes[i].localGust + (1 - dist / 130) * 0.45);
          }
        }

        holes.push(hole);

        // Ignite emotional ripple right underneath the torn hole!
        triggerEmotionRipple(x, y, 1.15);

        windEnergy = Math.min(2.6, windEnergy + 0.42);
        windGust = Math.min(2.4, windGust + 1.15);

        const initialScraps = Math.round((8 + Math.min(7, clickCount)) * params.scrapMul);
        for (let i = 0; i < initialScraps; i++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = (0.18 + Math.random() * 0.65) * baseRadius;
          spawnPaperScrap(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, 0.95);
        }

        if (params.showButterflies && butterflies.length < 14) {
          const bCount = clickCount === 1 ? 1 : (Math.random() < 0.45 ? 2 : 1);
          for (let b = 0; b < bCount; b++) {
            spawnButterfly(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 14, false);
          }
        }
      }

      // Build normalized local UV contour points for 3 irregular shapes (aspect <= 1:3)
      function buildScrapContour(shapeType) {
        const pts = [];
        if (shapeType === 0) {
          const tipShift = (Math.random() - 0.5) * 0.45;
          const baseJag = (Math.random() - 0.5) * 0.25;
          return [
            { u: -1.0, v: -0.92 },
            { u: -0.45, v: -0.74 + (Math.random() - 0.5) * 0.22 },
            { u: 0.15, v: -0.46 + (Math.random() - 0.5) * 0.2 },
            { u: 0.65, v: -0.22 + (Math.random() - 0.5) * 0.15 },
            { u: 1.0, v: tipShift },
            { u: 0.55, v: 0.36 + (Math.random() - 0.5) * 0.18 },
            { u: 0.0, v: 0.66 + (Math.random() - 0.5) * 0.22 },
            { u: -0.58, v: 0.88 + (Math.random() - 0.5) * 0.16 },
            { u: -0.96, v: 0.86 },
            { u: -0.82 + baseJag, v: 0.26 },
            { u: -1.04 + baseJag * 0.5, v: -0.32 }
          ];
        } else if (shapeType === 1) {
          const steps = 6;
          for (let i = 0; i <= steps; i++) {
            const u = -1 + (i / steps) * 2;
            const v = -0.78 - Math.sin((i / steps) * Math.PI) * 0.16 + (Math.random() - 0.5) * 0.24;
            pts.push({ u, v });
          }
          for (let i = steps; i >= 0; i--) {
            const u = -1 + (i / steps) * 2;
            const v = 0.78 + Math.sin((i / steps) * Math.PI) * 0.16 + (Math.random() - 0.5) * 0.24;
            pts.push({ u, v });
          }
          return pts;
        } else {
          const n = 12;
          for (let i = 0; i < n; i++) {
            const ang = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.24;
            const rad = 0.64 + Math.random() * 0.44;
            pts.push({
              u: Math.cos(ang) * rad,
              v: Math.sin(ang) * rad
            });
          }
          return pts;
        }
      }

      // Create soft, supple fluttering matte paper scraps (Small / Medium / rare Large, aspect <= 1:3)
      function spawnPaperScrap(x, y, sizeBoost) {
        if (scraps.length > 260) return;
        let activeLarge = 0;
        for (let i = 0; i < scraps.length; i++) {
          if (scraps[i].sizeTier === 2) activeLarge++;
        }

        const p = Math.random();
        let sizeTier;
        let len;
        if (p < 0.62) {
          sizeTier = 0;
          len = 6.5 + Math.random() * 5.2;
        } else if (p < 0.93 || activeLarge >= 2) {
          sizeTier = 1;
          len = 13.5 + Math.random() * 8.5;
        } else {
          sizeTier = 2;
          len = 26.0 + Math.random() * 13.0;
        }

        const boost = sizeBoost ? Math.min(1.18, Math.max(0.85, sizeBoost)) : 1.0;
        len *= boost;

        const shapeType = Math.floor(Math.random() * 3);
        let aspectRatio;
        if (shapeType === 1) {
          aspectRatio = 0.36 + Math.random() * 0.22;
        } else if (shapeType === 0) {
          aspectRatio = 0.50 + Math.random() * 0.36;
        } else {
          aspectRatio = 0.58 + Math.random() * 0.34;
        }
        const wid = len * aspectRatio;
        const mass = sizeTier === 0 ? 0.65 : (sizeTier === 1 ? 1.05 : 1.65);

        scraps.push({
          x,
          y,
          vx: (24 + Math.random() * 70) * params.windMul / Math.sqrt(mass),
          vy: (-36 + Math.random() * 42) * params.windMul / Math.sqrt(mass),
          sizeTier,
          shapeType,
          len,
          wid,
          mass,
          contour: buildScrapContour(shapeType),
          rotZ: Math.random() * Math.PI * 2,
          vRotZ: ((Math.random() - 0.5) * 3.4) / Math.sqrt(mass),
          curlPhase: Math.random() * Math.PI * 2,
          vCurl: (Math.random() > 0.5 ? 1 : -1) * ((3.6 + Math.random() * 4.2) / Math.pow(mass, 0.35)),
          flipPhase: Math.random() * Math.PI * 2,
          vFlip: (Math.random() > 0.5 ? 1 : -1) * ((2.6 + Math.random() * 3.6) / Math.pow(mass, 0.35)),
          wavePhase: Math.random() * Math.PI * 2,
          vWave: 7.5 + Math.random() * 6.5,
          twistAmp: 0.75 + Math.random() * 0.85,
          flutterPhase: Math.random() * Math.PI * 2,
          alpha: 0.97,
          age: 0,
          maxAge: 2.8 + Math.random() * 2.8 + mass * 0.4
        });
      }

      // Sample the actual RGB color from the emotional WebGL artwork right beneath (lx, ly)
      function sampleEmotionColorAt(lx, ly) {
        let r = 255, g = 92, b = 166;
        if (gl && glProg) {
          const px = Math.max(0, Math.min(bgCanvas.width - 1, Math.round((lx / LOGICAL_W) * bgCanvas.width)));
          const py = Math.max(0, Math.min(bgCanvas.height - 1, bgCanvas.height - 1 - Math.round((ly / LOGICAL_H) * bgCanvas.height)));
          const pixel = new Uint8Array(4);
          gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          r = pixel[0];
          g = pixel[1];
          b = pixel[2];
        }
        // If sampled directly on near-white negative space, gently enrich toward a vivid local emotion tint
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        if (maxC - minC < 26) {
          const fallbackPalette = [
            [255, 76, 158],
            [24, 146, 255],
            [56, 232, 142],
            [178, 134, 255],
            [255, 132, 136]
          ];
          const pick = fallbackPalette[Math.floor(Math.random() * fallbackPalette.length)];
          r = Math.round(r * 0.25 + pick[0] * 0.75);
          g = Math.round(g * 0.25 + pick[1] * 0.75);
          b = Math.round(b * 0.25 + pick[2] * 0.75);
        } else {
          // Slight luminosity lift so the butterfly feels ethereal & glowing while keeping true sampled hue
          const avg = (r + g + b) / 3;
          r = Math.min(255, Math.max(0, Math.round(avg + (r - avg) * 1.18 + 12)));
          g = Math.min(255, Math.max(0, Math.round(avg + (g - avg) * 1.18 + 12)));
          b = Math.min(255, Math.max(0, Math.round(avg + (b - avg) * 1.18 + 12)));
        }
        return { r, g, b };
      }

      // Smaller, soft-edged emotional-color butterfly sampled from beneath its torn hole
      function spawnButterfly(x, y, isFinale) {
        const heading = isFinale
          ? -Math.PI * 0.35 + (Math.random() - 0.5) * 1.1
          : -Math.PI * 0.5 + (Math.random() - 0.5) * 1.3;
        const speed = isFinale ? 48 + Math.random() * 24 : 60 + Math.random() * 38;
        const color = sampleEmotionColorAt(x, y);

        butterflies.push({
          x,
          y,
          vx: Math.cos(heading) * speed,
          vy: Math.sin(heading) * speed,
          speed,
          color,
          scale: (isFinale ? 0.56 + Math.random() * 0.20 : 0.44 + Math.random() * 0.22),
          flapPhase: Math.random() * Math.PI * 2,
          flapFreq: 12.2 + Math.random() * 4.8,
          wanderPhase: Math.random() * Math.PI * 2,
          wanderFreq: 1.4 + Math.random() * 1.3,
          trail: [],
          age: 0,
          maxLife: isFinale ? 4.8 + Math.random() * 2.4 : 4.2 + Math.random() * 3.0,
          isFinale: Boolean(isFinale),
          leaving: false,
          leaveAngle: -Math.PI * 0.32 + (Math.random() - 0.5) * 0.75,
          dustAcc: 0,
          alpha: 0
        });
      }

      function spawnDustMote(x, y, vxBase, vyBase, color) {
        if (dustMotes.length > 900) return;
        const p = Math.random();
        const r = p < 0.76 ? 0.35 + Math.random() * 0.5 : (p < 0.94 ? 0.85 + Math.random() * 0.5 : 1.35 + Math.random() * 0.5);
        dustMotes.push({
          x,
          y,
          vx: vxBase * 0.14 + (Math.random() - 0.3) * 14,
          vy: vyBase * 0.1 + 6 + Math.random() * 15,
          r,
          color: color || { r: 255, g: 120, b: 180 },
          age: 0,
          maxAge: 0.85 + Math.random() * 1.4,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleFreq: 6 + Math.random() * 10
        });
      }

      function spawnSparkle(x, y) {
        if (sparkles.length > 56) return;
        sparkles.push({
          x,
          y,
          vx: 7 + Math.random() * 15,
          vy: 4 + Math.random() * 11,
          size: 4.8 + Math.random() * 9.0,
          rot: (Math.random() - 0.5) * 0.95,
          age: 0,
          maxAge: 0.55 + Math.random() * 0.65,
          ratio: 0.55 + Math.random() * 0.25
        });
      }

      function computeOpenRatio() {
        if (paperOpacity <= 0.02) return 1.0;
        let openCount = 0;
        const cellW = LOGICAL_W / GRID_COLS;
        const cellH = LOGICAL_H / GRID_ROWS;
        for (let r = 0; r < GRID_ROWS; r++) {
          const cy = (r + 0.5) * cellH;
          for (let c = 0; c < GRID_COLS; c++) {
            const idx = r * GRID_COLS + c;
            if (coverageGrid[idx]) {
              openCount++;
              continue;
            }
            const cx = (c + 0.5) * cellW;
            for (let h = 0; h < holes.length; h++) {
              if (isPointInsideHole(cx, cy, holes[h], 0.94)) {
                coverageGrid[idx] = 1;
                openCount++;
                break;
              }
            }
          }
        }
        return openCount / (GRID_COLS * GRID_ROWS);
      }

      function findIntactPaperSpot() {
        const candidates = [];
        const cellW = LOGICAL_W / GRID_COLS;
        const cellH = LOGICAL_H / GRID_ROWS;
        for (let r = 1; r < GRID_ROWS - 1; r++) {
          for (let c = 1; c < GRID_COLS - 1; c++) {
            if (!coverageGrid[r * GRID_COLS + c]) {
              candidates.push({
                x: (c + 0.5 + (Math.random() - 0.5) * 0.7) * cellW,
                y: (r + 0.5 + (Math.random() - 0.5) * 0.7) * cellH
              });
            }
          }
        }
        if (candidates.length === 0) {
          return {
            x: 40 + Math.random() * (LOGICAL_W - 80),
            y: 40 + Math.random() * (LOGICAL_H - 80)
          };
        }
        return candidates[Math.floor(Math.random() * candidates.length)];
      }

      function triggerSingleTearAt(lx, ly, dragRadius) {
        clickCount++;
        if (state === "idle") {
          state = "tearing";
        }

        const sizeRoll = Math.random();
        const accelScale = 1 + Math.min(0.55, clickCount * 0.06 * params.accelMul);
        const baseR = (sizeRoll < 0.30 ? 20 + Math.random() * 12 : 26 + Math.random() * 20) * accelScale;
        createHole(lx, ly, Math.min(86, dragRadius ?? baseR));

        openRatio = computeOpenRatio();
        if (openRatio >= 0.76) {
          state = "clearing";
        }

      }

      function handlePaperClick(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const lx = ((clientX - rect.left) / rect.width) * LOGICAL_W;
        const ly = ((clientY - rect.top) / rect.height) * LOGICAL_H;

        if (state === "finale" || state === "ended") {
          // Clicking in finale sends a fresh emotional ripple through the abstract artwork
          triggerEmotionRipple(lx, ly, 1.0);
          if (params.showButterflies && butterflies.length < 6) {
            spawnButterfly(lx, ly, true);
            if (state === "ended") {
              state = "finale";
              finaleTimer = 0;

            }
          }
          return;
        }

        if (state === "clearing") return;
        triggerSingleTearAt(lx, ly);
      }

      function resetArtwork() {
        state = "idle";
        elapsed = 0;
        clickCount = 0;
        windEnergy = 0;
        windGust = 0;
        emotionActivity = 0.08;
        paperOpacity = 1.0;
        openRatio = 0;
        finaleTimer = 0;
        finaleButterfliesSpawned = false;
        autoClickTimer = 0.7;

        rippleData.fill(0);
        rippleCursor = 0;
        clickRippleRings.length = 0;
        holes.length = 0;
        scraps.length = 0;
        butterflies.length = 0;
        dustMotes.length = 0;
        sparkles.length = 0;
        coverageGrid.fill(0);


      }

      // Render WebGL fluid shader background (with clean 2D fallback if WebGL is unavailable)
      function renderWebGLBackground() {
        if (gl && glProg) {
          gl.useProgram(glProg);
          gl.uniform1f(glUniforms.uTime, elapsed);
          gl.uniform1f(glUniforms.uActivity, emotionActivity);
          gl.uniform2f(glUniforms.uRes, LOGICAL_W, LOGICAL_H);
          gl.uniform4fv(glUniforms.uRipples, rippleData);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        } else {
          // Graceful 2D fallback gradient
          const g = ctx.createLinearGradient(0, 0, LOGICAL_W, LOGICAL_H);
          g.addColorStop(0, "#ff8bc4");
          g.addColorStop(0.5, "#5ff5b0");
          g.addColorStop(1, "#1e96ff");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        }
      }

      // Draw 2D emotional details under the white paper: stamen filaments, contour ink lines, splatter & ripple rings
      function drawEmotionDetails(t) {
        const curWind = (windEnergy + windGust) * params.windMul;
        const vitality = 0.45 + emotionActivity * 1.15;

        ctx.save();

        // 1. Soft glowing emotional ripple rings expanding from each click
        for (let i = 0; i < clickRippleRings.length; i++) {
          const rp = clickRippleRings[i];
          const p = rp.age / rp.maxAge;
          const r = 10 + Math.pow(p, 0.72) * rp.maxR;
          const a = Math.pow(1 - p, 1.5) * 0.48;
          if (a <= 0.01) continue;
          ctx.strokeStyle = rp.tint + a.toFixed(3) + ")";
          ctx.lineWidth = 1.2 + (1 - p) * 2.8;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 2. Sinuous fine contour ink lines weaving through the fluid fields
        for (let i = 0; i < contourCurves.length; i++) {
          const c = contourCurves[i];
          const sway = 14 + emotionActivity * 18;
          const ox1 = Math.sin(t * c.freq + c.phase) * sway;
          const oy1 = Math.cos(t * c.freq * 0.8 + c.phase) * sway;
          const ox2 = Math.cos(t * c.freq * 0.9 + c.phase + 1.2) * sway;
          const oy2 = Math.sin(t * c.freq * 0.7 + c.phase + 0.8) * sway;
          ctx.strokeStyle = c.color;
          ctx.lineWidth = c.width;
          ctx.beginPath();
          ctx.moveTo(c.sx + ox1 * 0.4, c.sy + oy1 * 0.4);
          ctx.bezierCurveTo(
            c.c1x + ox1, c.c1y + oy1,
            c.c2x + ox2, c.c2y + oy2,
            c.ex + ox2 * 0.4, c.ey + oy2 * 0.4
          );
          ctx.stroke();
        }

        // 3. Swirling, coiling, entangled dynamic "thought threads" rotating & breathing organically
        const cx = EMOTION_CORE.x + Math.sin(t * 0.42) * 8;
        const cy = EMOTION_CORE.y + Math.cos(t * 0.36) * 7;

        for (let i = 0; i < filaments.length; i++) {
          const f = filaments[i];
          const rotDrift = t * f.rotSpeed * (0.65 + emotionActivity * 0.75);
          let dir = f.startAng + rotDrift;
          let px = cx + Math.cos(dir) * f.startDist;
          let py = cy + Math.sin(dir) * f.startDist;

          const pts = [{ x: px, y: py }];
          const breathe = 0.92 + 0.10 * Math.sin(t * f.waveSpeed + f.curlPhase) + emotionActivity * 0.08;
          const step = f.stepLen * breathe;

          for (let k = 1; k <= f.segCount; k++) {
            const frac = k / f.segCount;
            // Dynamic meandering curvature: coiling spiral + traveling S-wave so every thread loops & dances
            const waveBend = Math.sin(k * f.curlFreq - t * f.waveSpeed + f.curlPhase) * f.sBendAmp;
            const spiralTighten = f.curlRate * (0.45 + 0.95 * frac);
            dir += spiralTighten + waveBend * 0.42;
            px += Math.cos(dir) * step;
            py += Math.sin(dir) * step;
            pts.push({ x: px, y: py });
          }

          const endPt = pts[pts.length - 1];
          const baseA = f.alpha * (0.85 + emotionActivity * 0.22);
          const fg = ctx.createLinearGradient(pts[0].x, pts[0].y, endPt.x, endPt.y);
          fg.addColorStop(0.0, f.palette[0] + (baseA * 0.85).toFixed(3) + ")");
          fg.addColorStop(0.32, f.palette[1] + Math.min(0.92, baseA).toFixed(3) + ")");
          fg.addColorStop(0.78, f.palette[2] + (baseA * 0.65).toFixed(3) + ")");
          fg.addColorStop(1.0, f.palette[2] + "0)");

          ctx.strokeStyle = fg;
          ctx.lineWidth = f.width;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let k = 1; k < pts.length - 1; k++) {
            const mx = (pts[k].x + pts[k + 1].x) * 0.5;
            const my = (pts[k].y + pts[k + 1].y) * 0.5;
            ctx.quadraticCurveTo(pts[k].x, pts[k].y, mx, my);
          }
          ctx.lineTo(endPt.x, endPt.y);
          ctx.stroke();

          // Delicate ink-mist droplets clinging along the coiling thought threads
          ctx.fillStyle = f.palette[1] + (baseA * 0.68).toFixed(3) + ")";
          for (let d = 0; d < f.dots.length; d++) {
            const dot = f.dots[d];
            const dp = pts[Math.min(pts.length - 1, dot.seg)];
            ctx.beginPath();
            ctx.arc(dp.x + dot.offX, dp.y + dot.offY, dot.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 4. Clustered airbrush splatter droplets drifting gently with the emotion flow
        for (let i = 0; i < splatterDots.length; i++) {
          const sp = splatterDots[i];
          const dx = Math.sin(t * 0.75 + sp.phase) * sp.driftAmp * (0.7 + emotionActivity * 0.8);
          const dy = Math.cos(t * 0.62 + sp.phase) * sp.driftAmp * (0.7 + emotionActivity * 0.8);
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x + dx, sp.y + dy, sp.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Trace the exact hole polygon V_0 -> V_1 -> ... -> V_{n-1}
      function traceHolePath(targetCtx, hole, scaleMul) {
        const sc = scaleMul || 1.0;
        const flaps = hole.flaps;
        targetCtx.beginPath();
        for (let f = 0; f < flaps.length; f++) {
          const flap = flaps[f];
          const v0 = holeLocalToWorld(hole, hole.vertices[flap.vStartIdx].ux, hole.vertices[flap.vStartIdx].uy, sc);
          const v1 = holeLocalToWorld(hole, hole.vertices[flap.vEndIdx].ux, hole.vertices[flap.vEndIdx].uy, sc);
          if (f === 0) targetCtx.moveTo(v0.x, v0.y);
          if (!flap.detached) {
            targetCtx.lineTo(v1.x, v1.y);
          } else {
            for (let k = 0; k < flap.tornHinge.length; k++) {
              const tp = holeLocalToWorld(hole, flap.tornHinge[k].ux, flap.tornHinge[k].uy, sc);
              targetCtx.lineTo(tp.x, tp.y);
            }
            targetCtx.lineTo(v1.x, v1.y);
          }
        }
        targetCtx.closePath();
      }

      function projectCurledWedgePoint(px, py, v0x, v0y, tx, ty, nx, ny, maxD, openAmt, curlRoll, windShiftX, windShiftY) {
        const rx = px - v0x;
        const ry = py - v0y;
        const along = rx * tx + ry * ty;
        const d = Math.max(0, -(rx * nx + ry * ny));
        const frac = maxD > 0.001 ? Math.min(1, d / maxD) : 0;

        const bendAngle = Math.PI * (1 - openAmt);
        const flatCos = Math.cos(bendAngle);
        const arcShorten = openAmt * curlRoll * frac * frac;
        const projOut = d * (flatCos - arcShorten);

        const tipLift = Math.pow(frac, 1.35) * openAmt;
        return {
          x: v0x + tx * along + nx * projOut + windShiftX * tipLift,
          y: v0y + ty * along + ny * projOut + windShiftY * tipLift
        };
      }

      // Draw exact area-conserving curled paper wedges for a hole onto targetCtx
      function drawHoleFlapsOnLayer(targetCtx, hole, holeIndex, windT) {
        if (hole.radius < 8) return;
        const cWorld = holeLocalToWorld(hole, hole.apexUx, hole.apexUy, 1.0);

        for (let f = 0; f < hole.flaps.length; f++) {
          const flap = hole.flaps[f];
          if (flap.detached) continue;

          const v0 = holeLocalToWorld(hole, hole.vertices[flap.vStartIdx].ux, hole.vertices[flap.vStartIdx].uy, 1.0);
          const v1 = holeLocalToWorld(hole, hole.vertices[flap.vEndIdx].ux, hole.vertices[flap.vEndIdx].uy, 1.0);
          const mx = (v0.x + v1.x) * 0.5;
          const my = (v0.y + v1.y) * 0.5;

          let swallowed = false;
          for (let j = 0; j < holes.length; j++) {
            if (j === holeIndex) continue;
            if (isPointInsideHole(mx, my, holes[j], 0.96)) {
              swallowed = true;
              break;
            }
          }
          if (swallowed) {
            flap.detached = true;
            spawnPaperScrap(mx, my, 1.1);
            continue;
          }

          const hdx = v1.x - v0.x;
          const hdy = v1.y - v0.y;
          const hingeLen = Math.hypot(hdx, hdy);
          if (hingeLen < 4) continue;

          const tx = hdx / hingeLen;
          const ty = hdy / hingeLen;

          let nx = -ty;
          let ny = tx;
          if (nx * (cWorld.x - mx) + ny * (cWorld.y - my) > 0) {
            nx = -nx;
            ny = -ny;
          }

          const maxD = Math.max(4, -((cWorld.x - v0.x) * nx + (cWorld.y - v0.y) * ny));

          // Smooth C1-continuous local breeze per hole (zero phase jump, zero synchronous vibration!)
          const localBreeze = (0.18 + hole.localGust * 0.92) * params.windMul;
          const gustWave = Math.sin(flap.flutterPhase) + 0.35 * Math.sin(flap.flutterPhase * 1.85 + 0.9);
          const flutter = gustWave * (0.018 + localBreeze * 0.042) * hole.open;
          const openAmt = Math.max(0.08, Math.min(1.08, hole.open * flap.targetOpen + flutter));

          const windShiftX = (0.8 + localBreeze * 3.2) * (0.5 + 0.5 * Math.sin(flap.flutterPhase * 0.72));
          const windShiftY = (-0.6 - localBreeze * 1.9) * (0.5 + 0.5 * Math.cos(flap.flutterPhase * 0.64));

          const leftCrack = hole.cracks[flap.vStartIdx];
          const rightCrack = hole.cracks[flap.vEndIdx];
          const poly = [];

          for (let k = leftCrack.length - 1; k >= 0; k--) {
            const wPt = holeLocalToWorld(hole, leftCrack[k].ux, leftCrack[k].uy, 1.0);
            poly.push(projectCurledWedgePoint(
              wPt.x, wPt.y, v0.x, v0.y, tx, ty, nx, ny, maxD, openAmt, flap.curlRoll, windShiftX, windShiftY
            ));
          }
          for (let k = 1; k < rightCrack.length; k++) {
            const wPt = holeLocalToWorld(hole, rightCrack[k].ux, rightCrack[k].uy, 1.0);
            poly.push(projectCurledWedgePoint(
              wPt.x, wPt.y, v0.x, v0.y, tx, ty, nx, ny, maxD, openAmt, flap.curlRoll, windShiftX, windShiftY
            ));
          }

          const apexProj = poly[leftCrack.length - 1];
          const lightDot = nx * (-0.68) + ny * (-0.73);
          const crestLift = Math.round(lightDot * 7);

          function traceWedgePoly() {
            targetCtx.beginPath();
            targetCtx.moveTo(poly[0].x, poly[0].y);
            for (let k = 1; k < poly.length; k++) {
              targetCtx.lineTo(poly[k].x, poly[k].y);
            }
            targetCtx.closePath();
          }

          if (openAmt > 0.25) {
            targetCtx.save();
            const shadowStrength = Math.min(1, (openAmt - 0.25) / 0.55);
            const shDist = maxD * 0.22 * shadowStrength;
            targetCtx.shadowColor = `rgba(54, 48, 42, ${(0.22 * shadowStrength).toFixed(3)})`;
            targetCtx.shadowBlur = Math.min(16, 6 + maxD * 0.26 * shadowStrength);
            targetCtx.shadowOffsetX = 3.2 + nx * shDist;
            targetCtx.shadowOffsetY = 4.6 + ny * shDist;
            targetCtx.fillStyle = "#ffffff";
            traceWedgePoly();
            targetCtx.fill();
            targetCtx.restore();
          }

          targetCtx.save();
          function pureWhiteRgb(base) {
            const v = Math.max(200, Math.min(255, base));
            return `rgb(${v}, ${v}, ${v})`;
          }

          const curveContrast = Math.min(1, openAmt * 1.15);
          const c0 = Math.round(252 - (28 - crestLift) * curveContrast);
          const c1 = Math.round(253 - (10 - crestLift * 0.8) * curveContrast);
          const c2 = Math.round(255);
          const c3 = Math.round(252 - (8 + crestLift * 0.4) * curveContrast);
          const c4 = Math.round(250 - (18 + crestLift * 0.5) * curveContrast);

          const grad = targetCtx.createLinearGradient(mx, my, apexProj.x, apexProj.y);
          grad.addColorStop(0.00, pureWhiteRgb(c0));
          grad.addColorStop(0.24, pureWhiteRgb(c1));
          grad.addColorStop(0.50, pureWhiteRgb(c2));
          grad.addColorStop(0.78, pureWhiteRgb(c3));
          grad.addColorStop(1.00, pureWhiteRgb(c4));

          targetCtx.fillStyle = grad;
          traceWedgePoly();
          targetCtx.fill();

          if (matteGrainPattern) {
            targetCtx.globalAlpha = 0.28;
            targetCtx.fillStyle = matteGrainPattern;
            targetCtx.fill();
            targetCtx.globalAlpha = 1.0;
          }

          const innerShadow = targetCtx.createLinearGradient(
            mx, my,
            mx + (apexProj.x - mx) * 0.36,
            my + (apexProj.y - my) * 0.36
          );
          innerShadow.addColorStop(0, `rgba(110, 100, 88, ${(0.14 * curveContrast).toFixed(3)})`);
          innerShadow.addColorStop(1, "rgba(110, 100, 88, 0)");
          targetCtx.fillStyle = innerShadow;
          targetCtx.fill();

          targetCtx.strokeStyle = "rgba(255, 252, 246, 0.72)";
          targetCtx.lineWidth = 0.85;
          targetCtx.beginPath();
          targetCtx.moveTo(poly[0].x, poly[0].y);
          for (let k = 1; k < poly.length; k++) {
            targetCtx.lineTo(poly[k].x, poly[k].y);
          }
          targetCtx.stroke();
          targetCtx.restore();
        }
      }

      // Draw TRUE SINGLE-LAYER warm cream paper with merged holes, billowing sway & area-conserving wedges
      function drawPaperLayer(t) {
        if (paperOpacity <= 0.01) return;

        paperMaskCtx.save();
        paperMaskCtx.globalCompositeOperation = "source-over";
        paperMaskCtx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
        paperMaskCtx.drawImage(paperBaseCanvas, 0, 0);

        if (holes.length > 0) {
          paperMaskCtx.globalCompositeOperation = "destination-out";
          for (let i = 0; i < holes.length; i++) {
            traceHolePath(paperMaskCtx, holes[i], 1.0);
            paperMaskCtx.fill();
          }

          paperMaskCtx.globalCompositeOperation = "source-atop";
          for (let i = 0; i < holes.length; i++) {
            const hole = holes[i];
            traceHolePath(paperMaskCtx, hole, 1.008);
            paperMaskCtx.strokeStyle = "rgba(255, 252, 246, 0.92)";
            paperMaskCtx.lineWidth = 2.4;
            paperMaskCtx.stroke();

            traceHolePath(paperMaskCtx, hole, 1.028);
            paperMaskCtx.strokeStyle = "rgba(150, 142, 132, 0.16)";
            paperMaskCtx.lineWidth = 2.2;
            paperMaskCtx.stroke();
          }
        }
        paperMaskCtx.restore();

        if (holes.length > 0) {
          paperFlapsCtx.save();
          paperFlapsCtx.globalCompositeOperation = "source-over";
          paperFlapsCtx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

          for (let i = 0; i < holes.length; i++) {
            drawHoleFlapsOnLayer(paperFlapsCtx, holes[i], i, t);
          }

          paperFlapsCtx.globalCompositeOperation = "destination-out";
          for (let i = 0; i < holes.length; i++) {
            if (holes[i].open > 0.52) {
              traceHolePath(paperFlapsCtx, holes[i], 0.996);
              paperFlapsCtx.fill();
            }
          }
          paperFlapsCtx.restore();
        }

        // Keep the paper sheet completely steady and anchored (no whole-sheet shaking)
        ctx.save();
        ctx.globalAlpha = paperOpacity;
        ctx.shadowColor = "rgba(42, 36, 52, 0.22)";
        ctx.shadowBlur = 9;
        ctx.shadowOffsetX = 2.5;
        ctx.shadowOffsetY = 4.0;
        ctx.drawImage(paperMaskCanvas, 0, 0);

        if (holes.length > 0) {
          ctx.shadowColor = "transparent";
          ctx.drawImage(paperFlapsCanvas, 0, 0);
        }
        ctx.restore();
      }

      // Draw supple, softly bending & twisting fluttering paper scraps
      function drawScraps() {
        const sDr = 10;
        const sDg = 10;
        const sDb = 10;

        for (let i = 0; i < scraps.length; i++) {
          const s = scraps[i];
          const lifeRatio = s.age / s.maxAge;
          const fade = lifeRatio > 0.74 ? Math.max(0, 1 - (lifeRatio - 0.74) / 0.26) : 1;
          const alpha = s.alpha * fade;
          if (alpha <= 0.01) continue;

          const halfL = s.len * 0.5;
          const halfW = s.wid * 0.5;
          const curlSin = Math.sin(s.curlPhase);
          const twist = s.twistAmp * Math.cos(s.curlPhase);

          const deformed = [];
          const contour = s.contour;
          for (let k = 0; k < contour.length; k++) {
            const u = contour[k].u;
            const v = contour[k].v;
            const ripple = Math.sin(u * 2.4 - s.wavePhase) * halfW * 0.34;
            const cup = (1 - u * u) * curlSin * halfW * 0.42;
            const localAngle = s.flipPhase + u * twist;
            const localCos = Math.cos(localAngle);
            const localSin = Math.sin(localAngle);
            const px = u * halfL * (1 - 0.16 * Math.abs(curlSin) * u * u) + v * localSin * halfW * 0.22;
            const py = v * halfW * localCos + ripple + cup;
            deformed.push({ x: px, y: py });
          }

          const foldPos = 0.5 + 0.34 * Math.sin(s.wavePhase * 0.5 + s.flipPhase);
          const frontSide = Math.cos(s.flipPhase) >= 0;
          const hi = frontSide ? 250 : 238;
          const mid = frontSide ? 240 : 226;
          const lo = frontSide ? 222 : 208;

          function scrapRgb(val) {
            return `rgb(${Math.min(255, Math.max(175, val + sDr))}, ${Math.min(255, Math.max(170, val + sDg))}, ${Math.min(255, Math.max(162, val + sDb))})`;
          }

          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rotZ);
          ctx.globalAlpha = alpha;

          ctx.shadowColor = "rgba(44, 34, 52, 0.15)";
          ctx.shadowBlur = 4 + s.sizeTier * 2.5;
          ctx.shadowOffsetX = 2.5 + s.sizeTier * 1.4;
          ctx.shadowOffsetY = 3.8 + s.sizeTier * 1.8;

          const grad = ctx.createLinearGradient(-halfL, -halfW, halfL, halfW);
          grad.addColorStop(0.0, scrapRgb(lo));
          grad.addColorStop(Math.max(0.08, Math.min(0.92, foldPos)), scrapRgb(hi));
          grad.addColorStop(1.0, scrapRgb(mid));
          ctx.fillStyle = grad;

          ctx.beginPath();
          const n = deformed.length;
          const startMidX = (deformed[n - 1].x + deformed[0].x) * 0.5;
          const startMidY = (deformed[n - 1].y + deformed[0].y) * 0.5;
          ctx.moveTo(startMidX, startMidY);
          for (let k = 0; k < n; k++) {
            const cur = deformed[k];
            const next = deformed[(k + 1) % n];
            const mx = (cur.x + next.x) * 0.5;
            const my = (cur.y + next.y) * 0.5;
            ctx.quadraticCurveTo(cur.x, cur.y, mx, my);
          }
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = "rgba(255, 252, 246, 0.52)";
          ctx.lineWidth = 0.55;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw tapered optical diamond sparkle
      function drawSparkle(sp) {
        const t = sp.age / sp.maxAge;
        const env = Math.sin(t * Math.PI);
        const alpha = env * 0.9 * params.glowMul;
        if (alpha <= 0.01) return;

        const armA = sp.size * (0.65 + 0.45 * env);
        const armB = armA * sp.ratio;
        const halfW = Math.max(0.45, armA * 0.085);

        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.rot);
        ctx.globalCompositeOperation = "lighter";

        function drawNeedle(len, w) {
          const g = ctx.createLinearGradient(-len, 0, len, 0);
          g.addColorStop(0, "rgba(255, 255, 248, 0)");
          g.addColorStop(0.32, `rgba(255, 255, 244, ${(alpha * 0.52).toFixed(3)})`);
          g.addColorStop(0.5, `rgba(255, 255, 255, ${Math.min(1, alpha).toFixed(3)})`);
          g.addColorStop(0.68, `rgba(255, 255, 244, ${(alpha * 0.52).toFixed(3)})`);
          g.addColorStop(1, "rgba(255, 255, 248, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(-len, 0);
          ctx.lineTo(0, -w);
          ctx.lineTo(len, 0);
          ctx.lineTo(0, w);
          ctx.closePath();
          ctx.fill();
        }

        drawNeedle(armA, halfW);
        ctx.rotate(Math.PI * 0.5);
        drawNeedle(armB, halfW * 0.85);
        ctx.restore();
      }

      // Draw smaller, soft-feathered emotional-color butterflies + matching tinted dust motes
      function drawButterfliesAndDust(t) {
        if (!params.showButterflies) return;

        ctx.save();
        for (let i = 0; i < dustMotes.length; i++) {
          const m = dustMotes[i];
          const life = m.age / m.maxAge;
          const env = life < 0.15 ? life / 0.15 : Math.pow(1 - life, 1.35);
          const tw = 0.55 + 0.45 * Math.sin(t * m.twinkleFreq + m.twinklePhase);
          const a = Math.min(0.88, env * tw * 0.72 * params.glowMul);
          if (a <= 0.01) continue;

          ctx.fillStyle = `rgba(${m.color.r}, ${m.color.g}, ${m.color.b}, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        for (let i = 0; i < sparkles.length; i++) {
          drawSparkle(sparkles[i]);
        }

        for (let i = 0; i < butterflies.length; i++) {
          const b = butterflies[i];
          const cr = b.color.r;
          const cg = b.color.g;
          const cb = b.color.b;

          if (b.trail.length > 3) {
            ctx.save();
            for (let k = 1; k < b.trail.length; k++) {
              const p0 = b.trail[k - 1];
              const p1 = b.trail[k];
              const frac = k / b.trail.length;
              const a = frac * frac * 0.11 * b.alpha * params.glowMul;
              if (a <= 0.003) continue;
              ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${a.toFixed(3)})`;
              ctx.lineWidth = (1.2 + frac * 5.2) * b.scale;
              ctx.lineCap = "butt";
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.stroke();
            }
            ctx.restore();
          }

          const heading = Math.atan2(b.vy, b.vx);
          const flap = Math.sin(b.flapPhase);
          const wingOpen = 0.24 + 0.76 * Math.abs(Math.cos(b.flapPhase * 0.5));
          const leftWingScale = wingOpen * (0.86 + 0.14 * flap);
          const rightWingScale = wingOpen * (0.86 - 0.14 * flap);
          const bob = Math.sin(b.flapPhase) * 1.8 * b.scale;
          const bx = b.x;
          const by = b.y + bob;
          const gMul = params.glowMul;

          // Soft airbrushed outer aura tinted with the butterfly's sampled emotional color
          ctx.save();
          ctx.globalAlpha = b.alpha;
          const outerR = (17 + 4 * wingOpen) * b.scale * Math.min(1.35, 0.72 + gMul * 0.3);
          const halo = ctx.createRadialGradient(bx, by, 1, bx, by, outerR);
          halo.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${Math.min(0.45, 0.26 * gMul).toFixed(3)})`);
          halo.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${Math.min(0.22, 0.11 * gMul).toFixed(3)})`);
          halo.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(bx, by, outerR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(heading + Math.PI * 0.5);
          ctx.scale(b.scale, b.scale);
          ctx.globalAlpha = b.alpha;

          function traceWingShape() {
            ctx.beginPath();
            ctx.moveTo(0.6, -2.2);
            ctx.bezierCurveTo(6.8, -14.0, 18.2, -11.8, 16.8, -1.6);
            ctx.bezierCurveTo(15.8, 3.6, 7.2, 4.6, 0.8, 2.2);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(0.6, 1.8);
            ctx.bezierCurveTo(9.4, 2.6, 13.8, 9.0, 9.6, 13.4);
            ctx.bezierCurveTo(6.2, 16.2, 1.4, 11.4, 0.5, 6.0);
            ctx.closePath();
            ctx.fill();
          }

          function drawSoftFeatheredWings(side, wScale) {
            const effScale = Math.max(0.16, wScale);

            // Pass 1: Enlarged soft-feathered blurred halo layer (softens silhouette edges!)
            ctx.save();
            ctx.scale(side * effScale * 1.16, 1.16);
            ctx.shadowColor = `rgba(${cr}, ${cg}, ${cb}, ${Math.min(0.92, 0.72 * gMul).toFixed(2)})`;
            ctx.shadowBlur = 14 * gMul;
            ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.34)`;
            traceWingShape();
            ctx.restore();

            // Pass 2: Soft radial-feathered wing body (luminous white-tinted center -> airy transparent wing tips)
            ctx.save();
            ctx.scale(side * effScale, 1);
            ctx.shadowColor = `rgba(${cr}, ${cg}, ${cb}, ${Math.min(0.85, 0.65 * gMul).toFixed(2)})`;
            ctx.shadowBlur = 8 * gMul;
            const wg = ctx.createRadialGradient(2.2, 0, 0.8, 9.5, 0, 17.5);
            wg.addColorStop(0.0, `rgba(${Math.min(255, cr + 55)}, ${Math.min(255, cg + 55)}, ${Math.min(255, cb + 55)}, 0.96)`);
            wg.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, 0.84)`);
            wg.addColorStop(0.85, `rgba(${cr}, ${cg}, ${cb}, 0.44)`);
            wg.addColorStop(1.0, `rgba(${cr}, ${cg}, ${cb}, 0.12)`);
            ctx.fillStyle = wg;
            traceWingShape();
            ctx.restore();
          }

          drawSoftFeatheredWings(1, rightWingScale);
          drawSoftFeatheredWings(-1, leftWingScale);

          // Soft glowing body
          ctx.shadowColor = `rgba(${cr}, ${cg}, ${cb}, 0.85)`;
          ctx.shadowBlur = 6 * gMul;
          ctx.fillStyle = `rgba(${Math.min(255, cr + 75)}, ${Math.min(255, cg + 75)}, ${Math.min(255, cb + 75)}, 0.92)`;
          ctx.beginPath();
          ctx.ellipse(0, 1.2, 1.15, 4.8, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      }

      // Main physics & choreography update
      function update(dt) {
        elapsed += dt;

        windGust = Math.max(0, windGust - dt * 0.72);
        const targetWindFloor = state === "idle" ? 0 : (state === "clearing" ? 2.0 : 0.48);
        windEnergy += (targetWindFloor - windEnergy) * Math.min(1, dt * 1.1);
        const effectiveWind = (windEnergy + windGust) * params.windMul;

        // Emotional fluid vitality rises smoothly as more paper opens and wind gusts hit
        const targetActivity = Math.min(1.35, 0.08 + openRatio * 0.85 + Math.min(0.45, clickCount * 0.05) + windGust * 0.16);
        emotionActivity += (targetActivity - emotionActivity) * Math.min(1, dt * 1.8);

        for (let i = clickRippleRings.length - 1; i >= 0; i--) {
          clickRippleRings[i].age += dt;
          if (clickRippleRings[i].age >= clickRippleRings[i].maxAge) {
            clickRippleRings.splice(i, 1);
          }
        }

        if (autoDemo && (state === "idle" || state === "tearing")) {
          autoClickTimer -= dt;
          if (autoClickTimer <= 0) {
            const spot = clickCount === 0
              ? { x: LOGICAL_W * 0.54, y: LOGICAL_H * 0.48 }
              : findIntactPaperSpot();
            triggerSingleTearAt(spot.x, spot.y);
            autoClickTimer = Math.max(0.24, (1.15 * Math.pow(0.84, clickCount)) / params.accelMul);
          }
        }

        for (let i = 0; i < holes.length; i++) {
          const h = holes[i];
          h.age += dt;
          h.localGust = Math.max(0, h.localGust - dt * 0.68);
          const holePhaseSpeed = 1.0 + h.localGust * 1.15 * params.windMul;
          for (let f = 0; f < h.flaps.length; f++) {
            h.flaps[f].flutterPhase += h.flaps[f].flutterFreq * holePhaseSpeed * dt;
          }
          if (h.open < 1.0) {
            h.open = Math.min(1.0, h.open + (1.0 - h.open) * Math.min(1, dt * 8.5) + dt * 1.15);
          }
          if (state === "clearing" && h.radius < h.maxRadius) {
            h.radius += 58 * params.accelMul * dt;
          }

          if (paperOpacity > 0.12 && h.age > 0.45 && effectiveWind > 0.95) {
            const ripChance = dt * (0.14 + effectiveWind * 0.18) * (state === "clearing" ? 3.2 : 1.0);
            for (let f = 0; f < h.flaps.length; f++) {
              const fl = h.flaps[f];
              if (!fl.detached && Math.random() < ripChance * 0.16) {
                fl.detached = true;
                const v0 = holeLocalToWorld(h, h.vertices[fl.vStartIdx].ux, h.vertices[fl.vStartIdx].uy, 1.0);
                const v1 = holeLocalToWorld(h, h.vertices[fl.vEndIdx].ux, h.vertices[fl.vEndIdx].uy, 1.0);
                spawnPaperScrap((v0.x + v1.x) * 0.5, (v0.y + v1.y) * 0.5, 1.15);
              }
            }
          }

          if (paperOpacity > 0.08 && effectiveWind > 0.25 && (h.age < 2.2 || state === "clearing")) {
            h.scrapEmitAcc += dt * (2.4 + effectiveWind * 4.2) * params.scrapMul * (state === "clearing" ? 2.1 : 0.85);
            while (h.scrapEmitAcc >= 1) {
              h.scrapEmitAcc -= 1;
              const v = h.vertices[Math.floor(Math.random() * h.vertices.length)];
              const pt = holeLocalToWorld(h, v.ux, v.uy, 1.0);
              spawnPaperScrap(pt.x, pt.y, 1.0);
            }
          }
        }

        if (state === "clearing") {
          openRatio = Math.min(1, computeOpenRatio() + (1 - paperOpacity) * 0.25);
          paperOpacity = Math.max(0, paperOpacity - dt * 0.85 * params.accelMul);
          if (paperOpacity > 0.05 && Math.random() < 0.72 * params.scrapMul) {
            spawnPaperScrap(Math.random() * LOGICAL_W, Math.random() * LOGICAL_H, 1.1);
          }
          if (paperOpacity <= 0.01) {
            paperOpacity = 0;
            openRatio = 1.0;
            state = "finale";
            finaleTimer = 0;
            triggerEmotionRipple(EMOTION_CORE.x, EMOTION_CORE.y, 1.25);

            if (params.showButterflies) {
              const activeCount = butterflies.filter(b => !b.leaving).length;
              const targetFinaleCount = 3;
              for (let k = activeCount; k < targetFinaleCount; k++) {
                spawnButterfly(
                  75 + Math.random() * (LOGICAL_W - 150),
                  LOGICAL_H * 0.42 + Math.random() * (LOGICAL_H * 0.36),
                  true
                );
              }
              let kept = 0;
              for (let k = 0; k < butterflies.length; k++) {
                if (kept < 3) {
                  butterflies[k].isFinale = true;
                  butterflies[k].age = 0;
                  butterflies[k].maxLife = 4.6 + kept * 1.15;
                  butterflies[k].leaving = false;
                  kept++;
                } else {
                  butterflies[k].leaving = true;
                }
              }
            }
            finaleButterfliesSpawned = true;
          }

        } else if (state === "finale") {
          finaleTimer += dt;
          if (finaleButterfliesSpawned && scraps.length === 0 && (!params.showButterflies || butterflies.length === 0)) {
            if (finaleTimer > 3.5) {
              state = "ended";

            }
          }
        }

        for (let i = scraps.length - 1; i >= 0; i--) {
          const s = scraps[i];
          s.age += dt;
          const m = s.mass || 1.0;
          const waveY = Math.sin(s.x * 0.014 + elapsed * (2.3 / Math.sqrt(m)) + s.flutterPhase) * (38 / Math.pow(m, 0.35));
          const targetVx = ((96 + effectiveWind * 124) * (0.82 + 0.34 * Math.sin(s.flutterPhase))) / Math.pow(m, 0.32);
          const targetVy = ((-46 - effectiveWind * 32) / Math.pow(m, 0.3)) + waveY;

          s.vx += (targetVx - s.vx) * Math.min(1, (dt * 2.4) / Math.sqrt(m));
          s.vy += (targetVy - s.vy) * Math.min(1, (dt * 2.2) / Math.sqrt(m));

          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rotZ += s.vRotZ * dt;
          s.curlPhase += s.vCurl * dt;
          s.flipPhase += s.vFlip * dt;
          s.wavePhase += s.vWave * (0.7 + effectiveWind * 0.45) * dt;

          if (s.age >= s.maxAge || s.x > LOGICAL_W + 100 || s.y < -100 || s.y > LOGICAL_H + 100) {
            scraps.splice(i, 1);
          }
        }

        for (let i = butterflies.length - 1; i >= 0; i--) {
          const b = butterflies[i];
          b.age += dt;
          b.alpha = Math.min(1, b.age / 0.45);
          b.flapPhase += b.flapFreq * dt;

          if (b.age > b.maxLife) {
            b.leaving = true;
          }

          if (b.leaving) {
            const desiredVx = Math.cos(b.leaveAngle) * (b.speed * 1.25 + 28);
            const desiredVy = Math.sin(b.leaveAngle) * (b.speed * 1.25 + 28);
            b.vx += (desiredVx - b.vx) * Math.min(1, dt * 1.8);
            b.vy += (desiredVy - b.vy) * Math.min(1, dt * 1.8);
          } else {
            const curAng = Math.atan2(b.vy, b.vx);
            const turn = Math.sin(elapsed * b.wanderFreq + b.wanderPhase) * 1.85;
            const nextAng = curAng + turn * dt;

            const margin = 58;
            let steerX = Math.cos(nextAng);
            let steerY = Math.sin(nextAng);
            if (b.x < margin) steerX += 1.4 * dt * 2.5;
            if (b.x > LOGICAL_W - margin) steerX -= 1.4 * dt * 2.5;
            if (b.y < margin) steerY += 1.4 * dt * 2.5;
            if (b.y > LOGICAL_H - margin) steerY -= 1.4 * dt * 2.5;

            const mag = Math.hypot(steerX, steerY) || 1;
            const targetVx = (steerX / mag) * b.speed;
            const targetVy = (steerY / mag) * b.speed;
            b.vx += (targetVx - b.vx) * Math.min(1, dt * 2.8);
            b.vy += (targetVy - b.vy) * Math.min(1, dt * 2.8);
          }

          b.x += b.vx * dt;
          b.y += b.vy * dt;

          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > 18) b.trail.shift();

          if (params.showButterflies) {
            b.dustAcc += dt * 24 * params.glowMul;
            while (b.dustAcc >= 1) {
              b.dustAcc -= 1;
              spawnDustMote(
                b.x + (Math.random() - 0.5) * 8,
                b.y + (Math.random() - 0.5) * 8,
                b.vx,
                b.vy,
                b.color
              );
              if (Math.random() < 0.07) {
                spawnSparkle(b.x + (Math.random() - 0.5) * 14, b.y + (Math.random() - 0.5) * 14);
              }
            }
          }

          if (b.leaving && (b.x < -55 || b.x > LOGICAL_W + 55 || b.y < -55 || b.y > LOGICAL_H + 55)) {
            butterflies.splice(i, 1);
          }
        }

        for (let i = dustMotes.length - 1; i >= 0; i--) {
          const m = dustMotes[i];
          m.age += dt;
          m.vx += (effectiveWind * 14 - m.vx) * Math.min(1, dt * 0.9);
          m.vy += 12 * dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.age >= m.maxAge) dustMotes.splice(i, 1);
        }

        for (let i = sparkles.length - 1; i >= 0; i--) {
          const sp = sparkles[i];
          sp.age += dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          if (sp.age >= sp.maxAge) sparkles.splice(i, 1);
        }
      }

      function render() {
        renderWebGLBackground();
        ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
        drawEmotionDetails(elapsed);
        drawPaperLayer(elapsed);
        drawScraps();
        drawButterfliesAndDust(elapsed);
      }

      function tick(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        update(dt);
        render();
        rafId = requestAnimationFrame(tick);
      }

      // Wire interactions & controls
      let pull = null;
      function paperPoint(e) {
        const rect = canvas.getBoundingClientRect();
        return {
          x: (e.clientX - rect.left) * LOGICAL_W / rect.width,
          y: (e.clientY - rect.top) * LOGICAL_H / rect.height
        };
      }

      canvasFrame.addEventListener("pointerdown", e => {
        if (!e.isPrimary || e.button !== 0) return;
        e.preventDefault();
        if (state === "idle" || state === "tearing") {
          pull = { ...paperPoint(e), id: e.pointerId };
          canvasFrame.setPointerCapture(e.pointerId);
        }
        handlePaperClick(e.clientX, e.clientY);
      });

      canvasFrame.addEventListener("pointermove", e => {
        if (pull?.id !== e.pointerId || state !== "tearing") return;
        const point = paperPoint(e);
        if (point.x < 0 || point.x > LOGICAL_W || point.y < 0 || point.y > LOGICAL_H) return;
        const dx = point.x - pull.x;
        const dy = point.y - pull.y;
        const distance = Math.hypot(dx, dy);
        const spacing = 18;
        for (let step = spacing; step <= distance && state === "tearing"; step += spacing) {
          const x = pull.x + dx * step / distance;
          const y = pull.y + dy * step / distance;
          triggerSingleTearAt(x, y, 15 + Math.random() * 6);
        }
        const traveled = Math.floor(distance / spacing) * spacing;
        if (traveled) {
          pull.x += dx * traveled / distance;
          pull.y += dy * traveled / distance;
        }
      });

      canvasFrame.addEventListener("lostpointercapture", e => {
        if (pull?.id === e.pointerId) pull = null;
      });

      window.addEventListener("resize", setupCanvasResolution);


      if (rafId) cancelAnimationFrame(rafId);
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    })();
