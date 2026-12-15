import { useEffect, useRef } from 'react';
import type { MinimapFrameData, RoomSnapshot } from '../game/types';

interface MinimapProps {
  room: RoomSnapshot | null;
  getMinimapData: () => MinimapFrameData | null;
}

const RADAR_RANGE_METERS = 30;
const TEAM_RED_COLOR = '#ef4444';
const TEAM_BLUE_COLOR = '#3b9eff';

export function Minimap({ room, getMinimapData }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const roomRef = useRef<RoomSnapshot | null>(room);
  const getterRef = useRef(getMinimapData);

  roomRef.current = room;
  getterRef.current = getMinimapData;

  useEffect(() => {
    let rafId = 0;

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      if (!canvas) return;

      const data = getterRef.current();
      if (!data) return;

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

      // Clip everything inside circular radar
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // 1. Deep warm-brown outer backdrop (outside playable arena)
      ctx.fillStyle = '#3b250b';
      ctx.fillRect(0, 0, size, size);

      // 2. Transform into player-centered, camera-yaw-rotated world coordinates
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(data.playerYaw);
      ctx.scale(pxPerMeter, pxPerMeter);
      ctx.translate(-data.playerX, -data.playerZ);

      // Playable ground bounds
      const { bounds } = data;
      const bw = bounds.maxX - bounds.minX;
      const bd = bounds.maxZ - bounds.minZ;
      ctx.fillStyle = '#756d63';
      ctx.fillRect(bounds.minX, bounds.minZ, bw, bd);

      // Elevated catwalks / platforms / ramps
      for (let i = 0; i < data.surfaces.length; i++) {
        const s = data.surfaces[i];
        if (s.maxY <= 0.25) continue;
        const sw = s.maxX - s.minX;
        const sd = s.maxZ - s.minZ;
        if (sw <= 0.1 || sd <= 0.1) continue;
        ctx.fillStyle = '#8b8275';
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

      // Tall walls & buildings (tan/ochre blocks with light edges)
      for (let i = 0; i < data.colliders.length; i++) {
        const c = data.colliders[i];
        if (c.minY >= 1.8 || c.maxY < 2.6) continue;
        const cw = c.maxX - c.minX;
        const cd = c.maxZ - c.minZ;
        if (cw <= 0.05 || cd <= 0.05) continue;
        ctx.fillStyle = '#7a4b13';
        ctx.strokeStyle = '#b9b0a1';
        ctx.lineWidth = 1.15 * invScale;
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

      // Low & medium cover, pillars, barriers (dark espresso blocks)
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

      // Arena perimeter wall outline
      ctx.strokeStyle = '#c4bbb0';
      ctx.lineWidth = 1.6 * invScale;
      ctx.strokeRect(bounds.minX, bounds.minZ, bw, bd);

      // Solo practice targets (amber markers)
      if (!roomRef.current && data.soloTargets.length > 0) {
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

      ctx.restore(); // end world transform

      // 3. Determine local & enemy team colors
      const curRoom = roomRef.current;
      const isTeamMode = curRoom?.gameMode === 'team';
      const localPlayerState = curRoom?.players.find((pl) => pl.id === curRoom.localPlayerId);
      const localTeam = localPlayerState?.team ?? null;

      const localArrowColor =
        isTeamMode && localTeam === 'red' ? TEAM_RED_COLOR : TEAM_BLUE_COLOR;

      // 4. Draw remote players in rotated screen-space (with edge clamping when far)
      if (curRoom && data.remotePlayers.length > 0) {
        const cosY = Math.cos(data.playerYaw);
        const sinY = Math.sin(data.playerYaw);
        const maxBlipR = radius - 6;
        const dotBaseR = size < 130 ? 3.5 : 4.6;

        for (let i = 0; i < data.remotePlayers.length; i++) {
          const rp = data.remotePlayers[i];
          if (!rp.alive || rp.inArmory) continue;

          const wx = rp.x - data.playerX;
          const wz = rp.z - data.playerZ;
          let sx = (wx * cosY - wz * sinY) * pxPerMeter;
          let sy = (wx * sinY + wz * cosY) * pxPerMeter;

          const distPx = Math.hypot(sx, sy);
          const clamped = distPx > maxBlipR;
          if (clamped && distPx > 0.001) {
            sx = (sx / distPx) * maxBlipR;
            sy = (sy / distPx) * maxBlipR;
          }

          let dotColor: string;
          let strokeColor: string;
          if (isTeamMode) {
            if (rp.team === 'red') {
              dotColor = TEAM_RED_COLOR;
            } else if (rp.team === 'blue') {
              dotColor = TEAM_BLUE_COLOR;
            } else {
              dotColor = rp.relation === 'ally' ? localArrowColor : TEAM_RED_COLOR;
            }
            strokeColor = rp.relation === 'ally' ? '#ffffff' : '#18181b';
          } else {
            dotColor = TEAM_RED_COLOR;
            strokeColor = '#18181b';
          }

          const r = clamped ? dotBaseR * 0.78 : dotBaseR;
          ctx.save();
          if (clamped) ctx.globalAlpha = 0.82;
          ctx.beginPath();
          ctx.arc(cx + sx, cy + sy, r, 0, Math.PI * 2);
          ctx.fillStyle = dotColor;
          ctx.fill();
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = strokeColor;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 5. Subtle circular inner edge shading
      const rimGrad = ctx.createRadialGradient(cx, cy, radius * 0.78, cx, cy, radius);
      rimGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      rimGrad.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
      ctx.fillStyle = rimGrad;
      ctx.fillRect(0, 0, size, size);

      // 6. Local Player Center Triangle (pointing straight up in facing direction)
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
      <div className="relative w-[104px] h-[104px] sm:w-[160px] sm:h-[160px] rounded-full border-2 border-[#d4cbbd]/85 shadow-[0_4px_18px_rgba(0,0,0,0.65)] overflow-hidden bg-[#3b250b]">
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
          <span className="flex items-center gap-1">
            <span
              className="w-2 h-2 rounded-full border border-zinc-900"
              style={{
                backgroundColor: localTeam === 'red' ? TEAM_BLUE_COLOR : TEAM_RED_COLOR,
              }}
            />
            <span>敵</span>
          </span>
        </div>
      )}
    </div>
  );
}
