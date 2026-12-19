import { useEffect, useRef } from 'react';
import type { MinimapFrameData, RoomSnapshot } from '../game/types';

interface MinimapProps {
  room: RoomSnapshot | null;
  getMinimapData: () => MinimapFrameData | null;
}

const RADAR_RANGE_METERS = 30;
const TEAM_RED_COLOR = '#ef4444';
const TEAM_BLUE_COLOR = '#3b9eff';

function drawArenaGeometry(
  ctx: CanvasRenderingContext2D,
  data: MinimapFrameData,
  invScale: number
): void {
  const { bounds } = data;
  const bw = bounds.maxX - bounds.minX;
  const bd = bounds.maxZ - bounds.minZ;
  const isMountain = data.stageId === 'mountain';
  const isDesert = data.stageId === 'desert';
  ctx.fillStyle = isMountain ? '#48663a' : isDesert ? '#9b6e4a' : '#756d63';
  ctx.fillRect(bounds.minX, bounds.minZ, bw, bd);

  if (isMountain) {
    // Draw alpine stream ribbon across mountain valley
    ctx.save();
    ctx.strokeStyle = '#2c7e8c';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = bounds.minX; x <= bounds.maxX - 4; x += 4) {
      const z = -21.0 + Math.sin(x * 0.07) * 3.6;
      if (x === bounds.minX) ctx.moveTo(x, z);
      else ctx.lineTo(x, z);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Elevated catwalks / platforms / ramps / bridges
  for (let i = 0; i < data.surfaces.length; i++) {
    const s = data.surfaces[i];
    if (s.maxY <= 0.25) continue;
    // Skip the whole-mountain terrain surface slab so it doesn't cover structures
    if (isMountain && s.maxX - s.minX > 80) continue;
    const sw = s.maxX - s.minX;
    const sd = s.maxZ - s.minZ;
    if (sw <= 0.1 || sd <= 0.1) continue;
    ctx.fillStyle = isMountain ? '#8c7256' : '#8b8275';
    ctx.strokeStyle = 'rgba(218, 210, 196, 0.45)';
    ctx.lineWidth = 0.85 * invScale;
    if (s.yaw) {
      ctx.save();
      ctx.translate((s.minX + s.maxX) * 0.5, (s.minZ + s.maxZ) * 0.5);
      ctx.rotate(-s.yaw);
      ctx.fillRect(-sw * 0.5, -sd * 0.5, sw, sd);
      ctx.strokeRect(-sw * 0.5, -sd * 0.5, sw, sd);
      ctx.restore();
    } else {
      ctx.fillRect(s.minX, s.minZ, sw, sd);
      ctx.strokeRect(s.minX, s.minZ, sw, sd);
    }
  }

  // Tall walls & buildings
  for (let i = 0; i < data.colliders.length; i++) {
    const c = data.colliders[i];
    if (c.minY >= 1.8 || c.maxY < 2.6) continue;
    const cw = c.maxX - c.minX;
    const cd = c.maxZ - c.minZ;
    if (cw <= 0.05 || cd <= 0.05) continue;
    ctx.fillStyle = '#7a4b13';
    ctx.strokeStyle = '#b9b0a1';
    ctx.lineWidth = 1.05 * invScale;
    if (c.radius !== undefined) {
      ctx.beginPath();
      ctx.arc((c.minX + c.maxX) * 0.5, (c.minZ + c.maxZ) * 0.5, c.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (c.yaw) {
      ctx.save();
      ctx.translate((c.minX + c.maxX) * 0.5, (c.minZ + c.maxZ) * 0.5);
      ctx.rotate(-c.yaw);
      ctx.fillRect(-cw * 0.5, -cd * 0.5, cw, cd);
      ctx.strokeRect(-cw * 0.5, -cd * 0.5, cw, cd);
      ctx.restore();
    } else {
      ctx.fillRect(c.minX, c.minZ, cw, cd);
      ctx.strokeRect(c.minX, c.minZ, cw, cd);
    }
  }

  // Low & medium cover, pillars, barriers
  for (let i = 0; i < data.colliders.length; i++) {
    const c = data.colliders[i];
    if (c.minY >= 1.8 || c.maxY >= 2.6) continue;
    const cw = c.maxX - c.minX;
    const cd = c.maxZ - c.minZ;
    if (cw <= 0.05 || cd <= 0.05) continue;
    ctx.fillStyle = '#331c07';
    ctx.strokeStyle = 'rgba(130, 96, 56, 0.55)';
    ctx.lineWidth = 0.65 * invScale;
    if (c.radius !== undefined) {
      ctx.beginPath();
      ctx.arc((c.minX + c.maxX) * 0.5, (c.minZ + c.maxZ) * 0.5, c.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (c.yaw) {
      ctx.save();
      ctx.translate((c.minX + c.maxX) * 0.5, (c.minZ + c.maxZ) * 0.5);
      ctx.rotate(-c.yaw);
      ctx.fillRect(-cw * 0.5, -cd * 0.5, cw, cd);
      ctx.strokeRect(-cw * 0.5, -cd * 0.5, cw, cd);
      ctx.restore();
    } else {
      ctx.fillRect(c.minX, c.minZ, cw, cd);
      ctx.strokeRect(c.minX, c.minZ, cw, cd);
    }
  }

  ctx.strokeStyle = '#c4bbb0';
  ctx.lineWidth = 1.6 * invScale;
  ctx.strokeRect(bounds.minX, bounds.minZ, bw, bd);
}

export function Minimap({ room, getMinimapData }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const roomRef = useRef<RoomSnapshot | null>(room);
  const getterRef = useRef(getMinimapData);

  roomRef.current = room;
  getterRef.current = getMinimapData;

  useEffect(() => {
    let rafId = 0;
    let arenaCacheCanvas: HTMLCanvasElement | null = null;
    let arenaCacheKey = '';

    const getCachedArenaCanvas = (data: MinimapFrameData): HTMLCanvasElement => {
      const { bounds } = data;
      const bw = Math.max(1, bounds.maxX - bounds.minX);
      const bd = Math.max(1, bounds.maxZ - bounds.minZ);
      const key = `${data.stageId}|${data.colliders.length}|${data.surfaces.length}|${bounds.minX},${bounds.maxX},${bounds.minZ},${bounds.maxZ}`;
      if (arenaCacheCanvas && arenaCacheKey === key) {
        return arenaCacheCanvas;
      }

      const maxDim = Math.max(bw, bd);
      const cacheScale = Math.min(7, 1024 / maxDim);
      const cw = Math.max(64, Math.round(bw * cacheScale));
      const ch = Math.max(64, Math.round(bd * cacheScale));

      const cacheCanvas = arenaCacheCanvas ?? document.createElement('canvas');
      cacheCanvas.width = cw;
      cacheCanvas.height = ch;
      const cctx = cacheCanvas.getContext('2d');
      if (cctx) {
        cctx.clearRect(0, 0, cw, ch);
        cctx.save();
        cctx.scale(cacheScale, cacheScale);
        cctx.translate(-bounds.minX, -bounds.minZ);
        drawArenaGeometry(cctx, data, 1 / cacheScale);
        cctx.restore();
      }
      arenaCacheCanvas = cacheCanvas;
      arenaCacheKey = key;
      return cacheCanvas;
    };

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      const data = getterRef.current();
      if (!canvas || !data) return;

      const curRoom = roomRef.current;
      const isTeamMode = curRoom?.gameMode === 'team';
      const localPlayerState = curRoom?.players.find((pl) => pl.id === curRoom.localPlayerId);
      const localTeam = localPlayerState?.team ?? null;
      const localArrowColor =
        isTeamMode && localTeam === 'red' ? TEAM_RED_COLOR : TEAM_BLUE_COLOR;

      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = rect.width;
      const cx = size / 2;
      const cy = size / 2;
      const radius = size / 2 - 1;
      const pxPerMeter = radius / RADAR_RANGE_METERS;
      const invScale = 1 / pxPerMeter;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle =
        data.stageId === 'mountain'
          ? '#24361d'
          : data.stageId === 'desert'
            ? '#6a4828'
            : '#3b250b';
      ctx.fillRect(0, 0, size, size);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(data.playerYaw);
      ctx.scale(pxPerMeter, pxPerMeter);
      ctx.translate(-data.playerX, -data.playerZ);

      const { bounds } = data;
      const cached = getCachedArenaCanvas(data);
      ctx.drawImage(
        cached,
        bounds.minX,
        bounds.minZ,
        bounds.maxX - bounds.minX,
        bounds.maxZ - bounds.minZ
      );

      if (!curRoom && data.soloTargets.length > 0) {
        const markerR = Math.max(2.3, size * 0.02) * invScale;
        for (let i = 0; i < data.soloTargets.length; i++) {
          const t = data.soloTargets[i];
          ctx.beginPath();
          ctx.arc(t.x, t.z, markerR, 0, Math.PI * 2);
          ctx.fillStyle = t.kind === 'bullseye' ? '#f59e0b' : '#cbd5e1';
          ctx.fill();
          ctx.strokeStyle = '#18181b';
          ctx.lineWidth = 0.9 * invScale;
          ctx.stroke();
        }
      }

      ctx.restore();

      if (curRoom && isTeamMode && data.remotePlayers.length > 0) {
        const cosY = Math.cos(data.playerYaw);
        const sinY = Math.sin(data.playerYaw);
        const dotBaseR = size < 130 ? 3.5 : 4.6;
        const maxBlipR = radius - dotBaseR - 1;

        for (let i = 0; i < data.remotePlayers.length; i++) {
          const rp = data.remotePlayers[i];
          if (!rp.alive || rp.inArmory || rp.relation !== 'ally') continue;

          const wx = rp.x - data.playerX;
          const wz = rp.z - data.playerZ;
          const sx = (wx * cosY - wz * sinY) * pxPerMeter;
          const sy = (wx * sinY + wz * cosY) * pxPerMeter;

          const distPx = Math.hypot(sx, sy);
          if (distPx > maxBlipR) continue;

          const dotColor =
            rp.team === 'red'
              ? TEAM_RED_COLOR
              : rp.team === 'blue'
                ? TEAM_BLUE_COLOR
                : localArrowColor;

          ctx.save();
          ctx.beginPath();
          ctx.arc(cx + sx, cy + sy, dotBaseR, 0, Math.PI * 2);
          ctx.fillStyle = dotColor;
          ctx.fill();
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.restore();
        }
      }

      if (curRoom && isTeamMode && data.rebootCards && data.rebootCards.length > 0) {
        const cosY = Math.cos(data.playerYaw);
        const sinY = Math.sin(data.playerYaw);
        const maxCardR = radius - 8;
        const pulse = 0.72 + 0.28 * Math.sin(performance.now() * 0.008);

        for (let i = 0; i < data.rebootCards.length; i++) {
          const card = data.rebootCards[i];
          const wx = card.x - data.playerX;
          const wz = card.z - data.playerZ;
          let sx = (wx * cosY - wz * sinY) * pxPerMeter;
          let sy = (wx * sinY + wz * cosY) * pxPerMeter;
          const distPx = Math.hypot(sx, sy);
          if (distPx > maxCardR && distPx > 0.001) {
            sx = (sx / distPx) * maxCardR;
            sy = (sy / distPx) * maxCardR;
          }

          const cardX = cx + sx;
          const cardY = cy + sy;
          const cardColor = card.team === 'red' ? TEAM_RED_COLOR : TEAM_BLUE_COLOR;
          const cw = size < 130 ? 7 : 9;
          const ch = size < 130 ? 9 : 11.5;

          ctx.save();
          ctx.translate(cardX, cardY);
          ctx.globalAlpha = pulse;
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-cw * 0.5 - 1.5, -ch * 0.5 - 1.5, cw + 3, ch + 3);
          ctx.globalAlpha = 1;
          ctx.fillStyle = cardColor;
          ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(-cw * 0.5, -ch * 0.5, cw, ch);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-cw * 0.25, -ch * 0.25, cw * 0.5, 1.8);
          ctx.restore();
        }
      }

      if (data.pings && data.pings.length > 0) {
        const cosY = Math.cos(data.playerYaw);
        const sinY = Math.sin(data.playerYaw);
        const maxPingR = radius - 9;
        const nowMs = Date.now();
        const t = performance.now() * 0.008;

        for (let i = 0; i < data.pings.length; i++) {
          const ping = data.pings[i];
          if (ping.expiresAt <= nowMs) continue;
          const wx = ping.x - data.playerX;
          const wz = ping.z - data.playerZ;
          let sx = (wx * cosY - wz * sinY) * pxPerMeter;
          let sy = (wx * sinY + wz * cosY) * pxPerMeter;
          const distPx = Math.hypot(sx, sy);
          const clamped = distPx > maxPingR && distPx > 0.001;
          if (clamped) {
            sx = (sx / distPx) * maxPingR;
            sy = (sy / distPx) * maxPingR;
          }

          const px = cx + sx;
          const py = cy + sy;
          const color = ping.kind === 'enemy' ? '#ef4444' : '#f59e0b';
          const pulseWave = (t + i * 1.1) % (Math.PI * 2);
          const ringFrac = pulseWave / (Math.PI * 2);
          const rSize = size < 130 ? 5.2 : 6.4;

          ctx.save();
          ctx.translate(px, py);

          // Expanding alert pulse ring
          ctx.beginPath();
          ctx.arc(0, 0, rSize + ringFrac * 10, 0, Math.PI * 2);
          ctx.strokeStyle = color;
          ctx.globalAlpha = (1 - ringFrac) * 0.78;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Diamond tactical pin
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.moveTo(0, -rSize);
          ctx.lineTo(rSize * 0.9, 0);
          ctx.lineTo(0, rSize);
          ctx.lineTo(-rSize * 0.9, 0);
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();

          // Exclamation center mark
          ctx.fillStyle = '#ffffff';
          ctx.font = `900 ${size < 130 ? 7 : 8}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', 0, 0.5);
          ctx.restore();
        }
      }

      const rimGrad = ctx.createRadialGradient(cx, cy, radius * 0.78, cx, cy, radius);
      rimGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      rimGrad.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
      ctx.fillStyle = rimGrad;
      ctx.fillRect(0, 0, size, size);

      const triSize = size < 130 ? 5.8 : 7.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - triSize * 1.15);
      ctx.lineTo(cx + triSize * 0.86, cy + triSize * 0.85);
      ctx.lineTo(cx, cy + triSize * 0.48);
      ctx.lineTo(cx - triSize * 0.86, cy + triSize * 0.85);
      ctx.closePath();
      ctx.fillStyle = localArrowColor;
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.restore();
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const localTeam = room?.players.find((p) => p.id === room.localPlayerId)?.team ?? null;
  const isTeam = room?.gameMode === 'team';

  return (
    <div className="pointer-events-none flex flex-col items-center gap-1">
      <div
        className="relative w-[104px] h-[104px] sm:w-[160px] sm:h-[160px] rounded-full border-2 border-[#d4cbbd]/85 shadow-[0_4px_18px_rgba(0,0,0,0.65)] overflow-hidden bg-[#3b250b]"
        aria-label="ミニマップ"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>
      {isTeam && (
        <div className="flex items-center gap-2 text-[9px] sm:text-[10px] font-bold tracking-wide text-slate-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          <span className="flex items-center gap-1">
            <span
              className="w-2 h-2 rounded-full border border-white/80"
              style={{
                backgroundColor: localTeam === 'red' ? TEAM_RED_COLOR : TEAM_BLUE_COLOR,
              }}
            />
            <span>味方</span>
          </span>
        </div>
      )}
    </div>
  );
}
