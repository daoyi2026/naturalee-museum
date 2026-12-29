(() => {
      const LOGICAL_W = 450;
      const LOGICAL_H = 600;
      const LOOP_DURATION = 38.0;
      const SPHERE_R = 188;

      const canvas = document.getElementById('artCanvas');
      const ctx = canvas.getContext('2d');
      const canvasFrame = document.getElementById('canvasFrame');

      const PALETTES = {
        klein: {
          isLight: false,
          bgCenter: '#3606b2',
          bgEdge: '#200276',
          glassTint: [188, 174, 255],
          glassShadow: [14, 2, 58],
          glassCaustic: [255, 210, 138],
          glassRimDeep: [38, 108, 255],
          glassRimBright: [152, 208, 255],
          glassSpec: [244, 250, 255],
          trailHead: [248, 251, 255],
          trailMid: [210, 220, 236],
          trailTail: [152, 164, 196],
          fireworkCore: [250, 252, 255],
          fireworkStreams: [
            [228, 234, 246],
            [210, 220, 238],
            [238, 242, 250],
            [196, 208, 228],
            [220, 228, 242]
          ],
          heroCore: [248, 251, 255],
          heroGlow: [214, 226, 244],
          flowers: [
            [[255, 56, 144], [255, 154, 204], [255, 242, 182]],
            [[255, 194, 68], [255, 236, 158], [255, 253, 240]],
            [[255, 82, 106], [255, 174, 178], [255, 244, 200]],
            [[255, 132, 214], [255, 210, 242], [255, 248, 218]],
            [[255, 240, 218], [255, 254, 248], [255, 204, 94]],
            [[124, 242, 218], [204, 254, 242], [255, 248, 212]]
          ]
        },
        obsidian: {
          isLight: false,
          bgCenter: '#0a0b13',
          bgEdge: '#020206',
          glassTint: [176, 204, 248],
          glassShadow: [2, 3, 8],
          glassCaustic: [255, 210, 142],
          glassRimDeep: [34, 106, 255],
          glassRimBright: [156, 214, 255],
          glassSpec: [246, 251, 255],
          trailHead: [248, 251, 255],
          trailMid: [204, 214, 230],
          trailTail: [134, 148, 174],
          fireworkCore: [250, 252, 255],
          fireworkStreams: [
            [224, 232, 244],
            [202, 212, 228],
            [236, 240, 248],
            [188, 200, 220],
            [216, 224, 238]
          ],
          heroCore: [248, 251, 255],
          heroGlow: [206, 220, 238],
          flowers: [
            [[248, 46, 128], [255, 144, 194], [255, 240, 180]],
            [[255, 182, 56], [255, 228, 128], [255, 252, 232]],
            [[252, 86, 82], [255, 170, 154], [255, 244, 190]],
            [[252, 242, 230], [255, 254, 250], [255, 212, 124]],
            [[216, 112, 250], [244, 188, 255], [255, 246, 208]],
            [[112, 234, 208], [194, 250, 236], [255, 248, 212]]
          ]
        },
        crimson: {
          isLight: true,
          bgCenter: '#ffffff',
          bgEdge: '#f6f1f6',
          glassTint: [216, 132, 164],
          glassShadow: [188, 126, 154],
          glassCaustic: [255, 196, 214],
          glassRimDeep: [174, 124, 184],
          glassRimBright: [226, 174, 208],
          glassSpec: [255, 255, 255],
          trailHead: [148, 156, 174],
          trailMid: [184, 192, 208],
          trailTail: [222, 228, 236],
          fireworkCore: [164, 172, 188],
          fireworkStreams: [
            [168, 176, 192],
            [188, 196, 210],
            [156, 164, 180],
            [196, 202, 216],
            [176, 184, 198]
          ],
          heroCore: [142, 150, 168],
          heroGlow: [192, 200, 214],
          flowers: [
            [[230, 20, 92], [254, 118, 164], [255, 228, 236]],
            [[244, 72, 126], [255, 164, 194], [255, 238, 242]],
            [[240, 102, 92], [255, 184, 164], [255, 242, 216]],
            [[244, 162, 58], [255, 214, 136], [255, 246, 214]],
            [[84, 188, 168], [164, 228, 214], [244, 252, 248]],
            [[148, 108, 220], [204, 182, 244], [248, 242, 255]]
          ]
        }
      };

      const state = {
        paletteKey: 'klein',
        speed: 1.0,
        speedAct1: 1.5,
        speedAct2: 1.5,
        speedAct3: 1.0,
        speedAct4: 1.0,
        trailWindow: 0.19,
        webDensity: 0.72,
        flowerScale: 1.55,
        orbitScale: 0.95,
        glowIntensity: 0.95,
        glassOpacity: 0.4,
        playing: true,
        phaseLock: 'auto',
        loopTime: 0,
        seed: 20261234,
        userYaw: 0,
        userPitch: 0,
        targetYaw: 0,
        targetPitch: 0,
        dragging: false,
        lastPointerX: 0,
        lastPointerY: 0
      };

      function makeRng(seed) {
        let s = seed >>> 0;
        return () => {
          s = (s + 0x6d2b79f5) >>> 0;
          let t = Math.imul(s ^ (s >>> 15), 1 | s);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }

      function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
      function lerp(a, b, t) { return a + (b - a) * t; }
      function smoothstep(e0, e1, x) {
        const t = clamp((x - e0) / (e1 - e0), 0, 1);
        return t * t * (3 - 2 * t);
      }
      function easeOutExpo(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -8.5 * t); }
      function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      }
      function easeOutBack(t) {
        const c1 = 1.55;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      }
      function rgba(rgb, a) {
        return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(a, 0, 1).toFixed(4)})`;
      }
      function lerpRgb(c1, c2, t) {
        return [
          Math.round(lerp(c1[0], c2[0], t)),
          Math.round(lerp(c1[1], c2[1], t)),
          Math.round(lerp(c1[2], c2[2], t))
        ];
      }

      function norm3(v) {
        const l = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1;
        return { x: v.x / l, y: v.y / l, z: v.z / l };
      }

      function slerpUnit(a, b, t) {
        const dot = clamp(a.x * b.x + a.y * b.y + a.z * b.z, -0.9999, 0.9999);
        const omega = Math.acos(dot);
        if (omega < 0.0005) {
          return norm3({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) });
        }
        const sinO = Math.sin(omega);
        const w1 = Math.sin((1 - t) * omega) / sinO;
        const w2 = Math.sin(t * omega) / sinO;
        return {
          x: a.x * w1 + b.x * w2,
          y: a.y * w1 + b.y * w2,
          z: a.z * w1 + b.z * w2
        };
      }

      function evalQuad3(a, mid, b, t) {
        const inv = 1 - t;
        return {
          x: inv * inv * a.x + 2 * inv * t * mid.x + t * t * b.x,
          y: inv * inv * a.y + 2 * inv * t * mid.y + t * t * b.y,
          z: inv * inv * a.z + 2 * inv * t * mid.z + t * t * b.z
        };
      }

      function evalCubic3(p0, p1, p2, p3, t) {
        const u = 1 - t;
        const uu = u * u, uuu = uu * u;
        const tt = t * t, ttt = tt * t;
        return {
          x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
          y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
          z: uuu * p0.z + 3 * uu * t * p1.z + 3 * u * tt * p2.z + ttt * p3.z
        };
      }

      function evalCatmullRom3(p0, p1, p2, p3, t, tension = 0.5) {
        const t2 = t * t;
        const t3 = t2 * t;
        const m1x = (p2.x - p0.x) * tension;
        const m1y = (p2.y - p0.y) * tension;
        const m1z = (p2.z - p0.z) * tension;
        const m2x = (p3.x - p1.x) * tension;
        const m2y = (p3.y - p1.y) * tension;
        const m2z = (p3.z - p1.z) * tension;
        const h00 = 2 * t3 - 3 * t2 + 1;
        const h10 = t3 - 2 * t2 + t;
        const h01 = -2 * t3 + 3 * t2;
        const h11 = t3 - t2;
        return {
          x: h00 * p1.x + h10 * m1x + h01 * p2.x + h11 * m2x,
          y: h00 * p1.y + h10 * m1y + h01 * p2.y + h11 * m2y,
          z: h00 * p1.z + h10 * m1z + h01 * p2.z + h11 * m2z
        };
      }

      function easeInOutSine(t) {
        return -(Math.cos(Math.PI * t) - 1) * 0.5;
      }

      function createCamera(target, dist, yaw, pitch, fov) {
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);

        const camX = target.x + dist * sinY * cosP;
        const camY = target.y + dist * sinP;
        const camZ = target.z + dist * cosY * cosP;

        let fx = target.x - camX;
        let fy = target.y - camY;
        let fz = target.z - camZ;
        const flen = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1;
        fx /= flen; fy /= flen; fz /= flen;

        let rx = fz;
        let ry = 0;
        let rz = -fx;
        const rlen = Math.sqrt(rx * rx + rz * rz) || 1;
        rx /= rlen; rz /= rlen;

        const ux = -rz * fy;
        const uy = rz * fx - rx * fz;
        const uz = rx * fy;

        return {
          fx, fy, fz, rx, ry, rz, ux, uy, uz,
          project(p) {
            const vx = p.x - camX;
            const vy = p.y - camY;
            const vz = p.z - camZ;
            const cz = vx * fx + vy * fy + vz * fz;
            if (cz < 20) return null;
            const cx = vx * rx + vz * rz;
            const cy = vx * ux + vy * uy + vz * uz;
            const scale = fov / cz;
            return {
              x: LOGICAL_W * 0.5 + cx * scale,
              y: LOGICAL_H * 0.5 - cy * scale,
              z: cz,
              scale
            };
          }
        };
      }

      // Deterministic camera angle formula shared by world-builder (so detonation lands cleanly on UPPER-LEFT rim!)
      function getCameraParams(p, orbitScale) {
        const reveal3DT = easeInOutCubic(smoothstep(0.20, 0.34, p));
        const closeT = easeInOutCubic(smoothstep(0.94, 1.0, p));
        const camDist = lerp(lerp(1220, 520, reveal3DT), 1220, closeT);
        // Keep fov/camDist strictly locked to 500/520 so the glass sphere stays constant in size (never shrinks/pops!)
        const fov = camDist * (500 / 520);
        const swingYaw = reveal3DT * 1.48;
        // Continuous, steady 3D rotation throughout the ENTIRE interior high-speed phase & bloom!
        const contT = clamp((p - 0.20) / 0.74, 0, 1);
        const continuousOrbit = contT * 3.15 * orbitScale;
        const camYaw = lerp(swingYaw + continuousOrbit, 0, closeT);
        const camPitch = lerp(Math.sin(contT * Math.PI * 1.6) * 0.24, 0, closeT);
        return { camDist, fov, camYaw, camPitch, reveal3DT, closeT };
      }

      // ---------------------------------------------------------
      // Grand Firework + Botanical Floral Sprite Library (36 variants — kept from V6 as approved!)
      // ---------------------------------------------------------
      let flowerSprites = [];

      function buildFlowerSprites(paletteKey) {
        const pal = PALETTES[paletteKey];
        const sprites = [];
        const rng = makeRng(61923 + paletteKey.length * 853);
        const SZ = 108;
        const cx = SZ * 0.5;
        const cy = SZ * 0.5;
        const kinds = ['peony', 'fireworkChrys', 'starburst', 'cosmos'];

        for (let i = 0; i < 36; i++) {
          const off = document.createElement('canvas');
          off.width = SZ;
          off.height = SZ;
          const g = off.getContext('2d');
          const [outerCol, innerCol, coreCol] = pal.flowers[i % pal.flowers.length];
          const kind = kinds[i % kinds.length];

          const aura = g.createRadialGradient(cx, cy, 2, cx, cy, 48);
          aura.addColorStop(0, rgba(outerCol, pal.isLight ? 0.2 : 0.36));
          aura.addColorStop(0.55, rgba(outerCol, pal.isLight ? 0.05 : 0.1));
          aura.addColorStop(1, rgba(outerCol, 0));
          g.fillStyle = aura;
          g.beginPath();
          g.arc(cx, cy, 48, 0, Math.PI * 2);
          g.fill();

          if (kind === 'peony') {
            for (let ring = 0; ring < 3; ring++) {
              const count = ring === 0 ? 15 : ring === 1 ? 11 : 7;
              const lenBase = ring === 0 ? 40 : ring === 1 ? 27 : 15;
              const widBase = ring === 0 ? 7.0 : ring === 1 ? 5.6 : 4.2;
              const rot0 = rng() * Math.PI * 2;
              for (let p = 0; p < count; p++) {
                const ang = rot0 + (p / count) * Math.PI * 2 + (rng() - 0.5) * 0.14;
                const len = lenBase * (0.85 + rng() * 0.26);
                g.save();
                g.translate(cx, cy);
                g.rotate(ang);
                const pg = g.createLinearGradient(0, 0, len, 0);
                pg.addColorStop(0, rgba(coreCol, 0.48));
                pg.addColorStop(0.45, rgba(ring === 2 ? innerCol : outerCol, 0.9));
                pg.addColorStop(1, rgba(innerCol, 0.22));
                g.fillStyle = pg;
                g.beginPath();
                g.moveTo(2, 0);
                g.bezierCurveTo(len * 0.42, -widBase, len * 0.9, -widBase * 0.8, len, 0);
                g.bezierCurveTo(len * 0.9, widBase * 0.8, len * 0.42, widBase, 2, 0);
                g.closePath();
                g.fill();
                g.restore();
              }
            }
          } else if (kind === 'fireworkChrys') {
            const petals = 24 + Math.floor(rng() * 12);
            const rot0 = rng() * Math.PI * 2;
            for (let p = 0; p < petals; p++) {
              const ang = rot0 + (p / petals) * Math.PI * 2 + (rng() - 0.5) * 0.08;
              const len = 24 + rng() * 21;
              const curve = (rng() - 0.5) * 10;
              g.save();
              g.translate(cx, cy);
              g.rotate(ang);
              const lg = g.createLinearGradient(0, 0, len, 0);
              lg.addColorStop(0, rgba(coreCol, 0.9));
              lg.addColorStop(0.55, rgba(outerCol, 0.94));
              lg.addColorStop(1, rgba(innerCol, 0.98));
              g.strokeStyle = lg;
              g.lineWidth = 1.45 + rng() * 0.8;
              g.lineCap = 'round';
              g.beginPath();
              g.moveTo(2, 0);
              g.quadraticCurveTo(len * 0.55, curve, len, curve * 0.4);
              g.stroke();

              g.fillStyle = rgba(innerCol, 1.0);
              g.beginPath();
              g.arc(len, curve * 0.4, 1.5 + rng() * 1.1, 0, Math.PI * 2);
              g.fill();
              g.restore();
            }
          } else if (kind === 'starburst') {
            const rays = 20 + Math.floor(rng() * 12);
            const rot0 = rng() * Math.PI * 2;
            for (let p = 0; p < rays; p++) {
              const ang = rot0 + (p / rays) * Math.PI * 2 + (rng() - 0.5) * 0.07;
              const len = 18 + rng() * 24;
              const ex = cx + Math.cos(ang) * len;
              const ey = cy + Math.sin(ang) * len;
              const lg = g.createLinearGradient(cx, cy, ex, ey);
              lg.addColorStop(0, rgba(coreCol, 0.85));
              lg.addColorStop(0.65, rgba(outerCol, 0.9));
              lg.addColorStop(1, rgba(innerCol, 1.0));
              g.strokeStyle = lg;
              g.lineWidth = 1.05;
              g.beginPath();
              g.moveTo(cx, cy);
              g.lineTo(ex, ey);
              g.stroke();

              g.fillStyle = rgba(innerCol, 1.0);
              g.beginPath();
              g.arc(ex, ey, 1.35 + rng() * 0.95, 0, Math.PI * 2);
              g.fill();
            }
          } else {
            const petals = 8 + Math.floor(rng() * 4);
            const rot0 = rng() * Math.PI * 2;
            for (let p = 0; p < petals; p++) {
              const ang = rot0 + (p / petals) * Math.PI * 2 + (rng() - 0.5) * 0.1;
              const len = 26 + rng() * 14;
              const wid = 5.6 + rng() * 2.4;
              g.save();
              g.translate(cx, cy);
              g.rotate(ang);
              const pg = g.createLinearGradient(0, 0, len, 0);
              pg.addColorStop(0, rgba(coreCol, 0.7));
              pg.addColorStop(0.5, rgba(outerCol, 0.92));
              pg.addColorStop(1, rgba(innerCol, 0.2));
              g.fillStyle = pg;
              g.beginPath();
              g.moveTo(2, 0);
              g.quadraticCurveTo(len * 0.62, -wid, len, -wid * 0.15);
              g.quadraticCurveTo(len * 0.88, 0, len, wid * 0.15);
              g.quadraticCurveTo(len * 0.62, wid, 2, 0);
              g.closePath();
              g.fill();
              g.restore();
            }
          }

          const core = g.createRadialGradient(cx, cy, 0, cx, cy, 6.8);
          core.addColorStop(0, pal.isLight ? rgba(outerCol, 0.96) : rgba([255, 254, 248], 1.0));
          core.addColorStop(0.5, rgba(coreCol, 0.94));
          core.addColorStop(1, rgba(outerCol, 0));
          g.fillStyle = core;
          g.beginPath();
          g.arc(cx, cy, 6.8, 0, Math.PI * 2);
          g.fill();

          sprites.push(off);
        }
        return sprites;
      }

      // ---------------------------------------------------------
      // World Generation:
      // 1) Compute exact `detonationUnit` so at p = 0.64 it sits squarely on the UPPER-LEFT RIM of the sphere!
      // 2) Build 92-hop interior sphere-piercing trajectory with TRUE 16x EXPONENTIAL ACCELERATION!
      // 3) Pre-sample into ~1950 continuous `(x, y, z, t)` trail samples so the rendered tail is
      //    100% smooth, continuous, darkest/brightest right behind the dot, fading smoothly to 0 at the oldest end!
      // 4) Curved spherical dome streams + 920+ grand blossoms from `detonation3D` (preserved & aligned to upper-left!)
      // ---------------------------------------------------------
      let world = null;

      function buildWorld(seed) {
        const rng = makeRng(seed);

        // Compute exact camera basis at p = 0.645 (detonation moment) so the paused point sits on UPPER-LEFT RIM!
        const cp64 = getCameraParams(0.595, 1.0);
        const cam64 = createCamera({ x: 0, y: 0, z: 0 }, cp64.camDist, cp64.camYaw, cp64.camPitch, cp64.fov);
        // Desired screen-space position on sphere: left (-0.78 along cam.r), up (+0.48 along cam.u), front (+0.40 along -cam.f)
        const detonationUnit = norm3({
          x: cam64.rx * (-0.78) + cam64.ux * 0.48 - cam64.fx * 0.40,
          y: cam64.ry * (-0.78) + cam64.uy * 0.48 - cam64.fy * 0.40,
          z: cam64.rz * (-0.78) + cam64.uz * 0.48 - cam64.fz * 0.40
        });
        const detonation3D = {
          x: detonationUnit.x * SPHERE_R,
          y: detonationUnit.y * SPHERE_R,
          z: detonationUnit.z * SPHERE_R
        };

        function randSphereUnit() {
          const th = rng() * Math.PI * 2;
          const ph = Math.acos(2 * rng() - 1);
          return {
            x: Math.sin(ph) * Math.cos(th),
            y: Math.cos(ph),
            z: Math.sin(ph) * Math.sin(th)
          };
        }

        // 1. 196 waypoints: first 5 pierce straight through Z inside tiny central X/Y box (deceptive 2D Act 1),
        //    remaining 190 blaze THROUGH the interior so gossamer light threads virtually fill the entire glass sphere!
        const waypoints = [];
        const totalWaypoints = 196;
        let zSign = 1;
        for (let i = 0; i <= 5; i++) {
          const x = (i % 2 === 0 ? -1 : 1) * (10 + rng() * 22);
          const y = (i % 3 === 0 ? -1 : 1) * (8 + rng() * 22);
          const rZ = Math.sqrt(Math.max(100, SPHERE_R * SPHERE_R - x * x - y * y));
          waypoints.push({ x, y, z: zSign * rZ * (0.93 + rng() * 0.06) });
          zSign = -zSign;
        }

        let prev = waypoints[waypoints.length - 1];
        for (let i = 6; i < totalWaypoints; i++) {
          if (i === totalWaypoints - 1) {
            waypoints.push({ ...detonation3D });
            break;
          }
          const prevU = norm3(prev);
          let u;
          let tries = 0;
          do {
            u = randSphereUnit();
            tries++;
          } while (tries < 10 && (u.x * prevU.x + u.y * prevU.y + u.z * prevU.z) > -0.2);
          const rad = SPHERE_R * (0.87 + rng() * 0.12);
          const pt = { x: u.x * rad, y: u.y * rad, z: u.z * rad };
          waypoints.push(pt);
          prev = pt;
        }

        // 2. TRUE EXPONENTIAL ACCELERATION TIMING!
        //    - Legs 0..4 (Act 1): slow, unhurried, 0.00 -> 0.22 (each leg = 0.044)
        //    - Legs 5..94 (Act 2, 90 legs across 0.22 -> 0.56):
        //      Exponentially decreasing duration (`0.958^idx`): leg 5 takes ~18x longer than leg 94!
        //      So you literally feel it starting steady in 3D, then accelerating faster, faster, BLAZING fast!
        const act2Count = (waypoints.length - 1) - 5;
        const rawDurs = [];
        let sumDurs = 0;
        for (let k = 0; k < act2Count; k++) {
          const d = Math.pow(0.980, k);
          rawDurs.push(d);
          sumDurs += d;
        }

        // Pre-sample continuous silky C1-smooth trail `(x, y, z, t)` + pause stardust sprinkles!
        const trailSamples = [];
        const stardust = [];
        let curT = 0.20;

        const impactFlashes = [];

        function emitPauseStardust(pos, tSpawn, count, spreadSpeed, lifeDur, isAct1Origin) {
          // Record a delicate glass-wall impact kiss shimmer
          if (!isAct1Origin) {
            impactFlashes.push({ x: pos.x, y: pos.y, z: pos.z, tSpawn });
          }
          const inward = norm3({ x: -pos.x, y: -pos.y, z: -pos.z });
          for (let k = 0; k < count; k++) {
            const u = randSphereUnit();
            // Bias slightly inward/tangential off the glass wall so sparks burst gracefully into view & fall downward
            const dir = norm3({
              x: u.x + inward.x * 0.35,
              y: u.y + inward.y * 0.25,
              z: u.z + inward.z * 0.35
            });
            const spd = spreadSpeed * (0.40 + rng() * 1.15);
            const isStar = rng() < 0.32;
            stardust.push({
              x: pos.x + (rng() - 0.5) * 3.0,
              y: pos.y + (rng() - 0.5) * 3.0,
              z: pos.z + (rng() - 0.5) * 3.0,
              vx: dir.x * spd,
              vy: dir.y * spd - (6 + rng() * 10),
              vz: dir.z * spd,
              gravity: (isAct1Origin ? 24 : 32) + rng() * 24,
              tSpawn,
              life: lifeDur * (0.72 + rng() * 0.48),
              size: isStar
                ? (isAct1Origin ? 1.25 + rng() * 1.15 : 0.95 + rng() * 1.05)
                : (isAct1Origin ? 0.65 + rng() * 1.0 : 0.50 + rng() * 0.85),
              isStar,
              phase: rng() * Math.PI * 2,
              warm: rng() < 0.74
            });
          }
        }

        for (let i = 0; i < waypoints.length - 1; i++) {
          const p0 = waypoints[Math.max(0, i - 1)];
          const p1 = waypoints[i];
          const p2 = waypoints[i + 1];
          const p3 = waypoints[Math.min(waypoints.length - 1, i + 2)];

          let t0, t1;
          const isAct1 = i < 5;
          if (isAct1) {
            t0 = (i / 5) * 0.20;
            t1 = ((i + 1) / 5) * 0.20;
          } else {
            const dur = (rawDurs[i - 5] / sumDurs) * 0.38;
            t0 = curT;
            t1 = curT + dur;
            curT = t1;
          }

          const subSteps = isAct1 ? 30 : 12;
          for (let s = 0; s < subSteps; s++) {
            const localFrac = s / subSteps;
            let pt;
            if (isAct1) {
              // Gentle unhurried glide with soft breathing pause at each vertex
              const spatialFrac = localFrac < 0.84 ? easeInOutSine(localFrac / 0.84) : 1.0;
              pt = evalCatmullRom3(p0, p1, p2, p3, spatialFrac, 0.26);
            } else {
              // Silky-smooth C1 Catmull-Rom curve through the sphere interior (zero sharp V-stutter!)
              pt = evalCatmullRom3(p0, p1, p2, p3, localFrac, 0.46);
            }

            // Keep smoothly inside the glass sphere radius
            const rLen = Math.sqrt(pt.x * pt.x + pt.y * pt.y + pt.z * pt.z);
            const maxR = SPHERE_R * 0.988;
            if (rLen > maxR) {
              const sc = maxR / rLen;
              pt.x *= sc; pt.y *= sc; pt.z *= sc;
            }

            trailSamples.push({
              x: pt.x,
              y: pt.y,
              z: pt.z,
              t: lerp(t0, t1, localFrac),
              isAct1
            });
          }

          // Burst starlight sparks & falling stardust at every glass-wall collision!
          if (isAct1) {
            const tArrive = lerp(t0, t1, 0.84);
            emitPauseStardust(p2, tArrive, 22, 32, 0.095, true);
          } else {
            const idx2 = i - 5;
            const dustCount = idx2 < 28 ? 16 : idx2 < 90 ? 10 : 7;
            const dustLife = idx2 < 35 ? 0.080 : 0.062;
            emitPauseStardust(p2, t1, dustCount, 30, dustLife, false);
          }
        }

        // Final anchored point at detonation3D at t = 0.58 (seamlessly connects to curved dome launching at 0.595!)
        trailSamples.push({
          x: detonation3D.x,
          y: detonation3D.y,
          z: detonation3D.z,
          t: 0.58,
          isAct1: false
        });
        emitPauseStardust(detonation3D, 0.58, 16, 22, 0.068, false);

        // 3. GRAND CURVED SPHERICAL DOME + 920+ OPULENT BLOSSOMS erupting from `detonation3D` (Upper-Left Rim!)
        const curvedStreams = [];
        const blossoms = [];
        const streamCount = 340;

        for (let i = 0; i < streamCount; i++) {
          const targetU = randSphereUnit();
          const isDomeArc = i < 205;
          const outR = isDomeArc
            ? SPHERE_R * (0.98 + rng() * 0.06)
            : SPHERE_R * (1.06 + rng() * 0.24);

          const p0 = detonation3D;
          const p3 = { x: targetU.x * outR, y: targetU.y * outR, z: targetU.z * outR };

          const midU1 = slerpUnit(detonationUnit, targetU, 0.38);
          const midU2 = slerpUnit(detonationUnit, targetU, 0.74);
          const r1 = isDomeArc ? SPHERE_R * 1.03 : SPHERE_R * (1.12 + rng() * 0.22);
          const r2 = isDomeArc ? SPHERE_R * 1.02 : outR * (1.04 + rng() * 0.12);
          const droop = isDomeArc ? 4 : 14 + rng() * 26;

          const p1 = {
            x: midU1.x * r1 + (rng() - 0.5) * 14,
            y: midU1.y * r1 - (isDomeArc ? 4 : 12),
            z: midU1.z * r1 + (rng() - 0.5) * 14
          };
          const p2 = {
            x: midU2.x * r2 + (rng() - 0.5) * 14,
            y: midU2.y * r2 + droop * 0.5,
            z: midU2.z * r2 + (rng() - 0.5) * 14
          };

          const launchP = isDomeArc
            ? (i === 0 ? 0.595 : 0.595 + rng() * 0.042)
            : 0.618 + rng() * 0.062;
          const flightDur = isDomeArc
            ? (i === 0 ? 0.082 : 0.072 + rng() * 0.034)
            : 0.082 + rng() * 0.048;

          curvedStreams.push({
            p0, p1, p2, p3,
            launchP,
            flightDur,
            isDomeArc,
            colorIdx: i % 5,
            priority: i / streamCount,
            width: isDomeArc ? 0.48 + rng() * 0.42 : 0.62 + rng() * 0.52
          });

          const isGrand = i % 9 === 0;
          const isMid = !isGrand && i % 3 === 0;
          const baseSize = isGrand
            ? 40 + rng() * 30
            : isMid
              ? 18 + rng() * 17
              : 8 + rng() * 11;

          const bloomP = launchP + flightDur * 0.68;
          blossoms.push({
            pos: p3,
            baseSize,
            spriteIdx: isGrand ? (Math.floor(rng() * 9) * 4) + (rng() < 0.55 ? 0 : 1) : Math.floor(rng() * 36),
            bloomStartP: bloomP,
            priority: i / streamCount,
            swayPhase: rng() * Math.PI * 2,
            rotBase: rng() * Math.PI * 2,
            rotSpeed: (rng() - 0.5) * 0.25,
            tiltX: 0.74 + rng() * 0.26,
            isSpark: false
          });

          const companions = isGrand ? 3 : isMid ? 2 : 1;
          for (let c = 0; c < companions; c++) {
            const spread = isGrand ? 34 : 21;
            blossoms.push({
              pos: {
                x: p3.x + (rng() - 0.5) * spread * 2,
                y: p3.y + (rng() - 0.5) * spread * 2,
                z: p3.z + (rng() - 0.5) * spread * 2
              },
              baseSize: isGrand ? 15 + rng() * 15 : 6.5 + rng() * 9.5,
              spriteIdx: Math.floor(rng() * 36),
              bloomStartP: bloomP + 0.014 + rng() * 0.042,
              priority: clamp((i / streamCount) * 0.94 + c * 0.04, 0, 1),
              swayPhase: rng() * Math.PI * 2,
              rotBase: rng() * Math.PI * 2,
              rotSpeed: (rng() - 0.5) * 0.3,
              tiltX: 0.75 + rng() * 0.25,
              isSpark: c > 0
            });
          }
        }

        // Exact end progress of the FIRST dome curve so the glass sphere finishes fading precisely then!
        const firstCurveEndP = curvedStreams[0].launchP + curvedStreams[0].flightDur;

        // White light sand bursting outward as each flower blooms!
        const flowerSand = [];
        for (let b = 0; b < blossoms.length; b++) {
          const bl = blossoms[b];
          const count = bl.isSpark ? 1 : (bl.baseSize > 32 ? 5 : 3);
          for (let s = 0; s < count; s++) {
            const u = randSphereUnit();
            const spd = (bl.baseSize > 32 ? 26 : 16) * (0.45 + rng() * 0.85);
            flowerSand.push({
              x: bl.pos.x,
              y: bl.pos.y,
              z: bl.pos.z,
              vx: u.x * spd,
              vy: u.y * spd + 10 + rng() * 14,
              vz: u.z * spd,
              tSpawn: bl.bloomStartP + 0.015 + rng() * 0.025,
              life: 0.14 + rng() * 0.11,
              size: 0.55 + rng() * 0.95,
              priority: bl.priority,
              phase: rng() * Math.PI * 2
            });
          }
        }

        return { detonation3D, trailSamples, stardust, impactFlashes, curvedStreams, blossoms, flowerSand, firstCurveEndP };
      }

      // Binary search for latest sample with sample.t <= p
      function findSampleIndex(samples, p) {
        let lo = 0, hi = samples.length - 1;
        while (lo < hi) {
          const mid = (lo + hi + 1) >> 1;
          if (samples[mid].t <= p) lo = mid;
          else hi = mid - 1;
        }
        return lo;
      }

      function drawSoftGlow(x, y, r, rgb, a) {
        if (a <= 0.004 || r <= 0.5) return;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba(rgb, a));
        g.addColorStop(0.4, rgba(rgb, a * 0.34));
        g.addColorStop(1, rgba(rgb, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      function drawHairlineStar(x, y, len, ang, rgb, a) {
        if (a <= 0.005 || len <= 1) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        const g = ctx.createLinearGradient(-len, 0, len, 0);
        g.addColorStop(0, rgba(rgb, 0));
        g.addColorStop(0.5, rgba(rgb, a));
        g.addColorStop(1, rgba(rgb, 0));
        ctx.strokeStyle = g;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(len, 0);
        ctx.stroke();
        ctx.restore();
      }

      // Helper: draw a sculpted, tapered curved crescent band following true spherical curvature
      function traceCrescentBand(cx, cy, rMid, halfThick, aStart, aEnd, steps = 28) {
        const outerPts = [];
        const innerPts = [];
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const ang = lerp(aStart, aEnd, u);
          // Smooth teardrop taper: 0 at both ends, full thickness across the belly
          const env = Math.pow(Math.sin(u * Math.PI), 0.72);
          const ht = halfThick * env;
          const cosA = Math.cos(ang);
          const sinA = Math.sin(ang);
          outerPts.push({ x: cx + cosA * (rMid + ht), y: cy + sinA * (rMid + ht) });
          innerPts.push({ x: cx + cosA * (rMid - ht), y: cy + sinA * (rMid - ht) });
        }
        ctx.beginPath();
        ctx.moveTo(outerPts[0].x, outerPts[0].y);
        for (let i = 1; i < outerPts.length; i++) ctx.lineTo(outerPts[i].x, outerPts[i].y);
        for (let i = innerPts.length - 1; i >= 0; i--) ctx.lineTo(innerPts[i].x, innerPts[i].y);
        ctx.closePath();
      }

      // Realistic blown-crystal glass sphere (Back pass: crystal-clear hollow center + deep Fresnel rim depth)
      function drawGlassSphereBack(cx, cy, r, pal, alpha) {
        const a = alpha * 0.72;
        if (a <= 0.004) return;
        alpha = a;
        ctx.save();
        // Crystal-clear hollow center (0 -> 0.68R transparent!) with rich deep sapphire-cobalt inner refraction near edge
        const vol = ctx.createRadialGradient(cx, cy, r * 0.56, cx, cy, r);
        vol.addColorStop(0, rgba(pal.glassShadow, 0));
        vol.addColorStop(0.45, rgba(pal.glassShadow, (pal.isLight ? 0.015 : 0.14) * alpha));
        vol.addColorStop(0.80, rgba(pal.glassRimDeep, (pal.isLight ? 0.07 : 0.24) * alpha));
        vol.addColorStop(0.96, rgba(pal.glassRimBright, (pal.isLight ? 0.12 : 0.26) * alpha));
        vol.addColorStop(1, rgba(pal.glassRimBright, 0));
        ctx.fillStyle = vol;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Realistic blown-crystal glass sphere (Front pass: Fresnel meniscus + curved window reflections + twin right glints)
      function drawGlassSphereFront(cx, cy, r, pal, alpha) {
        const a = alpha * 0.68;
        if (a <= 0.004) return;
        alpha = a;
        ctx.save();

        // Clip cleanly to sphere interior so all optical reflections hug the glass curvature
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();

        const isLight = pal.isLight;
        const fBoost = isLight ? 0.72 : 1.0;

        // 1. Concentric Fresnel rim refraction (hollow center -> rich sapphire band -> icy-cyan meniscus)
        const fresnel = ctx.createRadialGradient(cx, cy, r * 0.74, cx, cy, r);
        fresnel.addColorStop(0, rgba(pal.glassRimDeep, 0));
        fresnel.addColorStop(0.54, rgba(pal.glassRimDeep, 0.20 * fBoost * alpha));
        fresnel.addColorStop(0.84, rgba(pal.glassRimBright, 0.34 * fBoost * alpha));
        fresnel.addColorStop(0.96, rgba(pal.glassSpec, 0.42 * fBoost * alpha));
        fresnel.addColorStop(1, rgba(pal.glassSpec, 0.10 * fBoost * alpha));
        ctx.fillStyle = fresnel;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // 2. Broad curved upper-left soft window reflection (signature glossy crescent from reference!)
        const ulGradSoft = ctx.createLinearGradient(cx - r * 0.85, cy - r * 0.1, cx + r * 0.1, cy - r * 0.9);
        ulGradSoft.addColorStop(0, rgba(pal.glassRimBright, 0.18 * alpha));
        ulGradSoft.addColorStop(0.5, rgba(pal.glassSpec, (isLight ? 0.34 : 0.28) * alpha));
        ulGradSoft.addColorStop(1, rgba(pal.glassRimBright, 0.12 * alpha));
        traceCrescentBand(cx, cy, r * 0.805, r * 0.088, Math.PI * 1.05, Math.PI * 1.47, 32);
        ctx.fillStyle = ulGradSoft;
        ctx.fill();

        const ulGradCore = ctx.createLinearGradient(cx - r * 0.8, cy - r * 0.15, cx, cy - r * 0.88);
        ulGradCore.addColorStop(0, rgba(pal.glassRimBright, (isLight ? 0.42 : 0.36) * alpha));
        ulGradCore.addColorStop(0.48, rgba(pal.glassSpec, (isLight ? 0.65 : 0.56) * alpha));
        ulGradCore.addColorStop(1, rgba(pal.glassRimBright, (isLight ? 0.34 : 0.26) * alpha));
        traceCrescentBand(cx, cy, r * 0.815, r * 0.056, Math.PI * 1.08, Math.PI * 1.44, 30);
        ctx.fillStyle = ulGradCore;
        ctx.fill();

        // 3. Far-left bright curved rim specular highlight (gleaming white-blue crescent)
        const leftGrad = ctx.createLinearGradient(cx - r, cy + r * 0.1, cx - r * 0.4, cy - r * 0.8);
        leftGrad.addColorStop(0, rgba(pal.glassRimBright, 0.22 * alpha));
        leftGrad.addColorStop(0.45, rgba(pal.glassSpec, (isLight ? 0.72 : 0.76) * alpha));
        leftGrad.addColorStop(1, rgba(pal.glassRimBright, 0.18 * alpha));
        traceCrescentBand(cx, cy, r * 0.942, r * 0.040, Math.PI * 0.94, Math.PI * 1.24, 26);
        ctx.fillStyle = leftGrad;
        ctx.fill();

        // 4. Upper-right razor-sharp twin specular glints (iconic blown-glass double highlight!)
        // 4a. Crisp outer rim arc
        traceCrescentBand(cx, cy, r * 0.980, r * 0.017, Math.PI * 1.56, Math.PI * 1.85, 24);
        ctx.fillStyle = rgba(pal.glassSpec, (isLight ? 0.78 : 0.86) * alpha);
        ctx.fill();

        // 4b. Slightly inset twin curved white shard right below it
        traceCrescentBand(cx, cy, r * 0.905, r * 0.025, Math.PI * 1.72, Math.PI * 1.89, 20);
        ctx.fillStyle = rgba(pal.glassSpec, (isLight ? 0.68 : 0.80) * alpha);
        ctx.fill();

        // 5. Lower-right curved internal caustic band (rich sapphire-blue refraction)
        traceCrescentBand(cx, cy, r * 0.835, r * 0.048, Math.PI * 0.08, Math.PI * 0.37, 24);
        ctx.fillStyle = rgba(pal.glassRimDeep, (isLight ? 0.22 : 0.42) * alpha);
        ctx.fill();
        traceCrescentBand(cx, cy, r * 0.842, r * 0.024, Math.PI * 0.11, Math.PI * 0.34, 22);
        ctx.fillStyle = rgba(pal.glassRimBright, (isLight ? 0.25 : 0.44) * alpha);
        ctx.fill();

        // 6. Bottom icy-blue luminous meniscus rim + small lower-left caustic dash
        traceCrescentBand(cx, cy, r * 0.958, r * 0.036, Math.PI * 0.28, Math.PI * 0.74, 28);
        ctx.fillStyle = rgba(pal.glassRimBright, (isLight ? 0.32 : 0.48) * alpha);
        ctx.fill();
        traceCrescentBand(cx, cy, r * 0.978, r * 0.015, Math.PI * 0.36, Math.PI * 0.66, 22);
        ctx.fillStyle = rgba(pal.glassSpec, (isLight ? 0.48 : 0.62) * alpha);
        ctx.fill();

        traceCrescentBand(cx, cy, r * 0.885, r * 0.020, Math.PI * 0.65, Math.PI * 0.74, 14);
        ctx.fillStyle = rgba(pal.glassRimBright, (isLight ? 0.24 : 0.40) * alpha);
        ctx.fill();

        ctx.restore();

        // 7. Ultra-crisp outer glass hairline contour with natural directional lighting
        ctx.save();
        const edgeGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        edgeGrad.addColorStop(0, rgba(pal.glassSpec, (isLight ? 0.42 : 0.52) * alpha));
        edgeGrad.addColorStop(0.45, rgba(pal.glassRimBright, (isLight ? 0.22 : 0.26) * alpha));
        edgeGrad.addColorStop(0.75, rgba(pal.glassRimDeep, (isLight ? 0.16 : 0.22) * alpha));
        edgeGrad.addColorStop(1, rgba(pal.glassRimBright, (isLight ? 0.35 : 0.46) * alpha));
        ctx.strokeStyle = edgeGrad;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      function setupCanvasDPR() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(LOGICAL_W * dpr);
        canvas.height = Math.round(LOGICAL_H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      // ---------------------------------------------------------
      // Main Render Frame
      // ---------------------------------------------------------
      function render(p, elapsedSec) {
        const pal = PALETTES[state.paletteKey];
        const glowS = state.glowIntensity;

        // 1. Backdrop
        const bgGrad = ctx.createRadialGradient(
          LOGICAL_W * 0.44, LOGICAL_H * 0.45, 20,
          LOGICAL_W * 0.5, LOGICAL_H * 0.5, LOGICAL_H * 0.72
        );
        bgGrad.addColorStop(0, pal.bgCenter);
        bgGrad.addColorStop(1, pal.bgEdge);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // 2. Camera Choreography
        const cp = getCameraParams(p, state.orbitScale);
        const globalVis = 1 - cp.closeT;

        state.userYaw = lerp(state.userYaw, state.targetYaw, 0.12);
        state.userPitch = lerp(state.userPitch, state.targetPitch, 0.12);

        const cam = createCamera(
          { x: 0, y: 0, z: 0 },
          cp.camDist,
          cp.camYaw + state.userYaw,
          clamp(cp.camPitch + state.userPitch, -1.0, 1.0),
          cp.fov
        );

        const focusZ = cp.camDist;
        function depthAlpha(z) {
          return clamp(1.2 - (z - (focusZ - 190)) / 560, 0.24, 1.0);
        }

        // Compute screen sphere center & radius for the thin glass sphere passes
        const centerPr = cam.project({ x: 0, y: 0, z: 0 });
        const glassR = centerPr ? SPHERE_R * centerPr.scale * 1.01 : 0;
        // Glass sphere is ALWAYS gently present from frame 1 (smooth fade-in, NEVER shrinks/pops!),
        // and fades out smoothly so it hits 0 EXACTLY when the first dome curve finishes reaching its endpoint!
        const glassFadeIn = easeInOutSine(smoothstep(0.20, 0.32, p));
        const glassFadeStart = 0.565;
        const glassFadeOut = 1 - easeInOutSine(clamp((p - glassFadeStart) / (world.firstCurveEndP - glassFadeStart), 0, 1));
        const glassAlpha = state.glassOpacity * glassFadeIn * glassFadeOut * globalVis;

        // 3a. Glass Sphere BACK shading pass (behind interior piercing trails!)
        if (centerPr && glassAlpha > 0.01) {
          drawGlassSphereBack(centerPr.x, centerPr.y, glassR, pal, glassAlpha);
        }

        // 4. ACT 1 & ACT 2: CONTINUOUS GRADIENT FIFO TRAIL!
        //    - Nearest to the moving light dot = deepest, brightest, richest glow & thicker tapered comet head
        //    - Furthest / oldest = smoothly fades away to 0% alpha & hairline thinness!
        //    - Between p = 0.56 and p = 0.64, the dot pauses at `detonation3D` while the entire tail
        //      smoothly burns down from oldest end toward the dot until it completely vanishes!
        const samples = world.trailSamples;
        let heroPos = world.detonation3D;
        // Gradually widen the visible window in late Act 2 so delicate light threads practically fill the sphere!
        // Gradually widen the visible window in late Act 2 & hold peak full-sphere density longer!
        const fillBoost = smoothstep(0.30, 0.54, p) * 0.115;
        const activeWindow = p < 0.22
          ? Math.max(state.trailWindow, 0.22)
          : state.trailWindow + fillBoost;

        if (p < 0.655) {
          const headIdx = findSampleIndex(samples, Math.min(p, 0.58));
          const sCurr = samples[headIdx];
          if (p <= 0.58 && headIdx < samples.length - 1) {
            const sNext = samples[headIdx + 1];
            const span = Math.max(0.00001, sNext.t - sCurr.t);
            const f = clamp((p - sCurr.t) / span, 0, 1);
            heroPos = {
              x: lerp(sCurr.x, sNext.x, f),
              y: lerp(sCurr.y, sNext.y, f),
              z: lerp(sCurr.z, sNext.z, f)
            };
          } else {
            heroPos = { x: sCurr.x, y: sCurr.y, z: sCurr.z };
          }

          // Keep the last high-speed tail visibly draining INTO the anchor even as the first dome curves launch at 0.595!
          const hushBurn = 1 - smoothstep(0.575, 0.645, p);
          const minT = p - activeWindow;

          if (hushBurn > 0.004) {
            // Project visible trail points once, then stroke in 18 smooth continuous polyline bands
            // (eliminates per-segment endcap beading/stutter AND keeps high-speed filaments razor-slender!)
            const startIdx = findSampleIndex(samples, Math.max(0, minT));
            const visPts = [];
            for (let i = startIdx; i <= headIdx; i++) {
              const cur = samples[i];
              const freshness = clamp(1 - (p - cur.t) / activeWindow, 0, 1);
              if (freshness <= 0.003 && visPts.length === 0) continue;
              const pr = cam.project(cur);
              if (pr) visPts.push({ x: pr.x, y: pr.y, z: pr.z, f: freshness });
            }
            if (p <= 0.58) {
              const livePr = cam.project(heroPos);
              if (livePr) visPts.push({ x: livePr.x, y: livePr.y, z: livePr.z, f: 1.0 });
            }

            // Slenderize line thickness smoothly as Act 2 accelerates & fills the sphere!
            const speedThin = lerp(1.0, 0.36, smoothstep(0.24, 0.50, p));

            if (visPts.length >= 2) {
              const BANDS = 24;
              ctx.lineJoin = 'round';
              ctx.lineCap = 'round';

              for (let b = 0; b < BANDS; b++) {
                const i0 = Math.floor((b / BANDS) * (visPts.length - 1));
                const i1 = Math.ceil(((b + 1) / BANDS) * (visPts.length - 1));
                if (i1 <= i0) continue;

                const midPt = visPts[(i0 + i1) >> 1];
                const f = midPt.f;
                if (f <= 0.005) continue;

                const fade = Math.pow(f, 1.95) * hushBurn * globalVis;
                const dA = depthAlpha(midPt.z);
                const zScale = clamp(520 / midPt.z, 0.65, 1.35);

                const col = f > 0.68
                  ? lerpRgb(pal.trailMid, pal.trailHead, (f - 0.68) / 0.32)
                  : lerpRgb(pal.trailTail, pal.trailMid, f / 0.68);

                // Whisper-soft luminous comet aura only on the freshest 30% closest to the dot
                if (f > 0.70 && !pal.isLight) {
                  const headBoost = (f - 0.70) / 0.30;
                  ctx.beginPath();
                  ctx.moveTo(visPts[i0].x, visPts[i0].y);
                  for (let k = i0 + 1; k <= i1; k++) ctx.lineTo(visPts[k].x, visPts[k].y);
                  ctx.strokeStyle = rgba(pal.trailMid, 0.22 * headBoost * hushBurn * dA * glowS * globalVis);
                  ctx.lineWidth = clamp((1.25 + headBoost * 2.1) * speedThin * zScale, 0.7, 3.2);
                  ctx.stroke();
                }

                // Crisp, silky, slender tapered light filament
                ctx.beginPath();
                ctx.moveTo(visPts[i0].x, visPts[i0].y);
                for (let k = i0 + 1; k <= i1; k++) ctx.lineTo(visPts[k].x, visPts[k].y);
                ctx.strokeStyle = rgba(col, (0.30 + 0.70 * dA) * fade);
                ctx.lineWidth = clamp((0.22 + 1.25 * Math.pow(f, 1.35)) * speedThin * zScale, 0.22, 1.65);
                ctx.stroke();
              }
            }
          }

          // 4b. STARLIGHT SPARKS & FALLING STARDUST bursting from every glass-wall impact!
          const dustHush = 1 - smoothstep(0.585, 0.648, p);
          if (dustHush > 0.005) {
            // Subtle impact-kiss shimmer on the glass surface
            for (const fl of world.impactFlashes) {
              const dt = p - fl.tSpawn;
              if (dt < 0 || dt > 0.014) continue;
              const u = dt / 0.014;
              const pr = cam.project(fl);
              if (!pr) continue;
              const fa = Math.pow(1 - u, 1.8) * dustHush * depthAlpha(pr.z) * globalVis;
              drawSoftGlow(pr.x, pr.y, (5 + u * 9) * glowS, pal.trailHead, fa * 0.34);
            }

            for (const st of world.stardust) {
              const dt = p - st.tSpawn;
              if (dt < 0 || dt > st.life) continue;
              const u = dt / st.life;
              // Crisp initial burst out from glass wall + graceful gravity arc downward!
              const drag = 1 - Math.exp(-3.6 * u);
              const px = st.x + st.vx * drag;
              const py = st.y + st.vy * drag + st.gravity * u * u;
              const pz = st.z + st.vz * drag;
              const pr = cam.project({ x: px, y: py, z: pz });
              if (!pr) continue;

              const env = Math.sin(clamp(u / 0.10, 0, 1) * Math.PI * 0.5) * Math.pow(1 - u, 1.45);
              const twinkle = 0.58 + 0.42 * Math.sin(elapsedSec * 11.0 + st.phase);
              const a = env * twinkle * dustHush * depthAlpha(pr.z) * globalVis;
              if (a <= 0.01) continue;

              const col = st.warm ? pal.trailHead : pal.trailMid;
              const rad = clamp(st.size * (520 / pr.z) * (1 - u * 0.32), 0.35, 2.0);

              if (st.isStar) {
                // Tiny delicate 4-point star-spark bursting and falling
                const arm = rad * (2.6 + 1.4 * twinkle);
                if (!pal.isLight) {
                  drawSoftGlow(pr.x, pr.y, arm * 1.45 * glowS, pal.trailMid, a * 0.34);
                }
                ctx.strokeStyle = rgba(col, a * 0.88);
                ctx.lineWidth = 0.7;
                ctx.beginPath();
                ctx.moveTo(pr.x - arm, pr.y);
                ctx.lineTo(pr.x + arm, pr.y);
                ctx.moveTo(pr.x, pr.y - arm);
                ctx.lineTo(pr.x, pr.y + arm);
                ctx.stroke();

                ctx.fillStyle = rgba(pal.heroCore, a * 0.96);
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, Math.max(0.55, rad * 0.52), 0, Math.PI * 2);
                ctx.fill();
              } else {
                if (!pal.isLight && rad > 0.75) {
                  drawSoftGlow(pr.x, pr.y, rad * 2.8 * glowS, pal.trailMid, a * 0.30);
                }
                ctx.fillStyle = rgba(col, a * 0.90);
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, rad, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }

        // 3b. Glass Sphere FRONT Fresnel meniscus + soft curved reflection pass (in front of interior trails!)
        if (centerPr && glassAlpha > 0.01) {
          drawGlassSphereFront(centerPr.x, centerPr.y, glassR, pal, glassAlpha);
        }

        // 5. QUIET NATURAL MOVING TIP DOT (no deliberate isolated flash — seamlessly belongs to the line tail & dome origin!)
        const heroVis = (1 - smoothstep(0.625, 0.665, p)) * globalVis;
        if (heroVis > 0.01) {
          const hPr = cam.project(heroPos);
          if (hPr) {
            drawSoftGlow(hPr.x, hPr.y, 11 * glowS, pal.heroGlow, 0.28 * heroVis);
            ctx.fillStyle = rgba(pal.heroCore, 0.94 * heroVis);
            ctx.beginPath();
            ctx.arc(hPr.x, hPr.y, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 6. ACT 4: CURVED SPHERICAL DOME + 920+ GRAND BLOSSOMS ERUPTING FROM UPPER-LEFT RIM (Approved!)
        const fireworkPhase = smoothstep(0.590, 0.618, p) * globalVis;
        if (fireworkPhase > 0.005) {
          for (const fw of world.curvedStreams) {
            if (fw.priority > state.webDensity) continue;
            const rawT = clamp((p - fw.launchP) / fw.flightDur, 0, 1);
            if (rawT <= 0.008) continue;

            const headT = easeOutExpo(rawT);
            const settleAlpha = fw.isDomeArc
              ? lerp(1.0, 0.54, smoothstep(0.78, 0.90, p))
              : lerp(1.0, 0.36, smoothstep(0.78, 0.90, p));
            const col = fw.isDomeArc ? pal.trailMid : pal.fireworkStreams[fw.colorIdx];

            const steps = 10;
            const pts = [];
            for (let k = 0; k <= steps; k++) {
              const t = (k / steps) * headT;
              const pr = cam.project(evalCubic3(fw.p0, fw.p1, fw.p2, fw.p3, t));
              if (pr) pts.push(pr);
            }
            if (pts.length < 2) continue;

            const tipPr = pts[pts.length - 1];
            const dA = depthAlpha(tipPr.z);

            const gLine = ctx.createLinearGradient(pts[0].x, pts[0].y, tipPr.x, tipPr.y);
            gLine.addColorStop(0, rgba(pal.fireworkCore, 0.14 * settleAlpha * fireworkPhase));
            gLine.addColorStop(0.55, rgba(col, (0.36 + 0.48 * dA) * settleAlpha * fireworkPhase));
            gLine.addColorStop(1, rgba(pal.fireworkCore, (0.52 + 0.46 * dA) * settleAlpha * fireworkPhase));

            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
            ctx.strokeStyle = gLine;
            ctx.lineWidth = clamp(fw.width * (490 / tipPr.z) * 0.85, 0.36, 1.25);
            ctx.lineCap = 'round';
            ctx.stroke();

            if (rawT < 0.92) {
              drawSoftGlow(tipPr.x, tipPr.y, 9 * glowS, col, 0.6 * dA * fireworkPhase);
              ctx.fillStyle = rgba(pal.fireworkCore, 0.95 * dA * fireworkPhase);
              ctx.beginPath();
              ctx.arc(tipPr.x, tipPr.y, clamp(2.0 * tipPr.scale, 1.0, 2.9), 0, Math.PI * 2);
              ctx.fill();
            }
          }

          const drawQueue = [];
          for (const bl of world.blossoms) {
            if (bl.priority > state.webDensity) continue;
            const rawB = clamp((p - bl.bloomStartP) / 0.13, 0, 1);
            if (rawB <= 0.01) continue;

            const linger = Math.max(0, p - (bl.bloomStartP + 0.08));
            const driftPos = {
              x: bl.pos.x + Math.sin(elapsedSec * 1.15 + bl.swayPhase) * 2.6,
              y: bl.pos.y + linger * 26,
              z: bl.pos.z
            };
            const pr = cam.project(driftPos);
            if (!pr) continue;
            if (pr.x < -75 || pr.x > LOGICAL_W + 75 || pr.y < -75 || pr.y > LOGICAL_H + 75) continue;

            drawQueue.push({
              bl,
              pr,
              bloomScale: clamp(easeOutBack(rawB), 0, 1.18)
            });
          }

          drawQueue.sort((a, b) => b.pr.z - a.pr.z);

          for (const item of drawQueue) {
            const { bl, pr, bloomScale } = item;
            const dA = depthAlpha(pr.z);
            const sprite = flowerSprites[bl.spriteIdx];
            const twinkle = bl.isSpark
              ? 0.7 + 0.3 * Math.sin(elapsedSec * 5.4 + bl.swayPhase)
              : 1.0;
            const breath = 1 + 0.045 * Math.sin(elapsedSec * 1.5 + bl.swayPhase);
            const drawSz = clamp(
              bl.baseSize * pr.scale * 1.34 * bloomScale * state.flowerScale * breath,
              4,
              96
            );

            ctx.save();
            ctx.translate(pr.x, pr.y);
            ctx.rotate(bl.rotBase + elapsedSec * bl.rotSpeed);
            ctx.scale(1, bl.tiltX);
            ctx.globalAlpha = clamp((0.32 + 0.68 * dA) * fireworkPhase * twinkle, 0, 1);
            ctx.drawImage(sprite, -drawSz * 0.5, -drawSz * 0.5, drawSz, drawSz);
            ctx.restore();
          }

          // 6b. WHITE LIGHT SAND bursting outward from every blooming flower!
          if (world.flowerSand) {
            const sandCol = pal.isLight ? [190, 198, 212] : [255, 255, 255];
            for (const sd of world.flowerSand) {
              if (sd.priority > state.webDensity) continue;
              const dt = p - sd.tSpawn;
              if (dt < 0 || dt > sd.life) continue;
              const u = dt / sd.life;
              const drag = 1 - Math.exp(-3.2 * u);
              const px = sd.x + sd.vx * drag;
              const py = sd.y + sd.vy * drag + 16 * u * u;
              const pz = sd.z + sd.vz * drag;
              const pr = cam.project({ x: px, y: py, z: pz });
              if (!pr) continue;
              const env = Math.sin(clamp(u / 0.14, 0, 1) * Math.PI * 0.5) * Math.pow(1 - u, 1.5);
              const twinkle = 0.6 + 0.4 * Math.sin(elapsedSec * 7.5 + sd.phase);
              const a = env * twinkle * depthAlpha(pr.z) * fireworkPhase;
              if (a <= 0.015) continue;
              const r = clamp(sd.size * pr.scale * 1.15 * (1 - u * 0.35), 0.4, 1.9);
              ctx.fillStyle = rgba(sandCol, a * 0.88);
              ctx.beginPath();
              ctx.arc(pr.x, pr.y, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      function getPhaseName(p) {
        if (p < 0.20) return '1 · 平面穿透';
        if (p < 0.58) return '2 · 银丝满球极速';
        if (p < 0.68) return '3 · 尾迹衔接启绽';
        if (p < 0.94) return '4 · 曲线球面繁花';
        return '回归起点';
      }

      canvasFrame.addEventListener('pointerdown', e => {
        state.dragging = true;
        state.lastPointerX = e.clientX;
        state.lastPointerY = e.clientY;
        canvasFrame.setPointerCapture(e.pointerId);
      });

      canvasFrame.addEventListener('pointermove', e => {
        if (!state.dragging) return;
        const dx = e.clientX - state.lastPointerX;
        const dy = e.clientY - state.lastPointerY;
        state.lastPointerX = e.clientX;
        state.lastPointerY = e.clientY;
        state.targetYaw -= dx * 0.008;
        state.targetPitch = clamp(state.targetPitch + dy * 0.006, -1.0, 1.0);
      });

      function endDrag() { state.dragging = false; }
      canvasFrame.addEventListener('pointerup', endDrag);
      canvasFrame.addEventListener('pointercancel', endDrag);

      // Initialize
      setupCanvasDPR();
      window.addEventListener('resize', setupCanvasDPR);
      flowerSprites = buildFlowerSprites(state.paletteKey);
      world = buildWorld(state.seed);

      let lastTs = performance.now();
      let totalElapsed = 0;

      function tick(now) {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        totalElapsed += dt;

        function getPhaseSpeed(pNorm) {
          if (pNorm < 0.20) return state.speedAct1;
          if (pNorm < 0.58) return state.speedAct2;
          if (pNorm < 0.68) return state.speedAct3;
          return state.speedAct4;
        }

        if (state.playing) {
          const curP = clamp(state.loopTime / LOOP_DURATION, 0, 1);
          state.loopTime += dt * state.speed * getPhaseSpeed(curP);
          if (state.phaseLock === 'auto') {
            state.loopTime = state.loopTime % LOOP_DURATION;
          } else if (state.phaseLock === 'dash') {
            const lo = 0.005 * LOOP_DURATION;
            const hi = 0.20 * LOOP_DURATION;
            if (state.loopTime < lo || state.loopTime >= hi) state.loopTime = lo;
          } else if (state.phaseLock === 'stereo') {
            const lo = 0.20 * LOOP_DURATION;
            const hi = 0.58 * LOOP_DURATION;
            if (state.loopTime < lo || state.loopTime >= hi) state.loopTime = lo;
          } else if (state.phaseLock === 'weave') {
            const lo = 0.54 * LOOP_DURATION;
            const hi = 0.68 * LOOP_DURATION;
            if (state.loopTime < lo || state.loopTime >= hi) state.loopTime = lo;
          } else if (state.phaseLock === 'whole') {
            const lo = 0.592 * LOOP_DURATION;
            const hi = 0.94 * LOOP_DURATION;
            if (state.loopTime < lo || state.loopTime >= hi) state.loopTime = lo;
          }
        }

        const p = clamp(state.loopTime / LOOP_DURATION, 0, 1);

        render(p, totalElapsed);
        requestAnimationFrame(tick);
      }

      render(0.80, 1.0);
      requestAnimationFrame(tick);
    })();
