import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Flame,
  Footprints,
  MoveHorizontal,
  Shield,
  Shuffle,
  Sparkles,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import type { UiTranslations } from '../i18n/translations';
import type { FighterHudState, InputCommand } from '../types/game';

interface CombatGamepadProps {
  t: UiTranslations;
  player: FighterHudState;
  coreReadyToTrigger: boolean;
  canSwitchOverdrive: boolean;
  onAnalogMove: (x: number, z: number) => void;
  onVirtualPress: (cmd: InputCommand, down: boolean) => void;
}

export const CombatGamepad: React.FC<CombatGamepadProps> = ({
  t,
  player,
  coreReadyToTrigger,
  canSwitchOverdrive,
  onAnalogMove,
  onVirtualPress,
}) => {
  const stickZoneRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const holdPointerRefs = useRef<Partial<Record<InputCommand, number | null>>>({});

  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [keyDownMap, setKeyDownMap] = useState<Record<string, boolean>>({});
  const [pressedCmd, setPressedCmd] = useState<Partial<Record<InputCommand, boolean>>>({});

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      setKeyDownMap((prev) => (prev[e.code] ? prev : { ...prev, [e.code]: true }));
    };
    const onKeyUp = (e: KeyboardEvent) => {
      setKeyDownMap((prev) => (prev[e.code] ? { ...prev, [e.code]: false } : prev));
    };
    const onBlur = () => {
      setKeyDownMap({});
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    const el = stickZoneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxRadius = rect.width * 0.36;

    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);

    const ox = dist > 1 ? Math.cos(angle) * clampedDist : 0;
    const oy = dist > 1 ? Math.sin(angle) * clampedDist : 0;
    setStickOffset({ x: ox, y: oy });

    const norm = maxRadius > 0 ? clampedDist / maxRadius : 0;
    if (norm < 0.14) {
      onAnalogMove(0, 0);
    } else {
      onAnalogMove(ox / maxRadius, oy / maxRadius);
    }
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    setStickActive(false);
    setStickOffset({ x: 0, y: 0 });
    onAnalogMove(0, 0);
  };

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (stickPointerIdRef.current !== null) return;
    stickPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setStickActive(true);
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetStick();
  };

  let visualStickX = stickOffset.x;
  let visualStickY = stickOffset.y;
  if (!stickActive) {
    let kx = 0;
    let ky = 0;
    if (keyDownMap['KeyA'] || keyDownMap['ArrowLeft']) kx -= 1;
    if (keyDownMap['KeyD'] || keyDownMap['ArrowRight']) kx += 1;
    if (keyDownMap['KeyW'] || keyDownMap['ArrowUp']) ky -= 1;
    if (keyDownMap['KeyS'] || keyDownMap['ArrowDown']) ky += 1;
    if (kx !== 0 || ky !== 0) {
      const kLen = Math.hypot(kx, ky);
      visualStickX = (kx / kLen) * 24;
      visualStickY = (ky / kLen) * 24;
    }
  }

  const fireTap = (cmd: InputCommand) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setPressedCmd((p) => ({ ...p, [cmd]: true }));
    onVirtualPress(cmd, true);
  };

  const releaseTap = (cmd: InputCommand) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setPressedCmd((p) => ({ ...p, [cmd]: false }));
    onVirtualPress(cmd, false);
  };

  const handleHoldDown = (cmd: InputCommand) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    holdPointerRefs.current[cmd] = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setPressedCmd((p) => ({ ...p, [cmd]: true }));
    onVirtualPress(cmd, true);
  };

  const handleHoldUp = (cmd: InputCommand) => (e: React.PointerEvent<HTMLButtonElement>) => {
    const activeId = holdPointerRefs.current[cmd];
    if (activeId !== undefined && activeId !== null && activeId !== e.pointerId) return;
    holdPointerRefs.current[cmd] = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setPressedCmd((p) => ({ ...p, [cmd]: false }));
    onVirtualPress(cmd, false);
  };

  const lowKickActive =
    pressedCmd.low_kick ||
    keyDownMap['KeyU'] ||
    (player.action === 'melee' &&
      (player.comboId === 'low_kick_combo' ||
        player.comboId === 'teep_cross_hook' ||
        player.comboId === 'double_roundhouse'));
  const muayThaiActive =
    pressedCmd.muay_thai ||
    keyDownMap['KeyI'] ||
    (player.action === 'melee' &&
      (player.comboId === 'muay_thai_elbows' || player.comboId === 'muay_thai_knee'));
  const randomChainActive = pressedCmd.random_chain || keyDownMap['KeyO'];
  const guardBroken = player.guardBrokenTimer > 0;
  const strikeActive =
    pressedCmd.melee ||
    keyDownMap['KeyE'] ||
    keyDownMap['KeyJ'] ||
    (player.action === 'melee' && !lowKickActive && !muayThaiActive) ||
    player.action === 'air_strike' ||
    player.action === 'crouch_sweep';
  const whipActive = pressedCmd.whip || keyDownMap['KeyL'] || player.action === 'whip';
  const plasmaActive = pressedCmd.plasma || keyDownMap['KeyK'] || player.action === 'plasma';
  const slipActive = pressedCmd.slip || keyDownMap['KeyV'] || player.action === 'slip';
  const guardActive = pressedCmd.block || keyDownMap['KeyF'] || player.isBlocking;
  const jumpActive = pressedCmd.jump || keyDownMap['Space'] || player.isAirborne;
  const crouchActive =
    pressedCmd.crouch ||
    keyDownMap['ControlLeft'] ||
    keyDownMap['ControlRight'] ||
    keyDownMap['KeyC'] ||
    player.isCrouching;
  const dashActive =
    pressedCmd.dash || keyDownMap['ShiftLeft'] || keyDownMap['ShiftRight'] || player.action === 'dash';
  const coreInteractive = coreReadyToTrigger || canSwitchOverdrive;

  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, Math.max(0, player.coreCharge)) / 100);

  return (
    <div className="w-full max-w-6xl mx-auto flex items-end justify-between gap-2 pb-safe pointer-events-none select-none">
      {/* LEFT ZONE: Virtual 360° Analog Joystick + Satellite Dash (Shift) + Satellite Crouch (Ctrl/C) */}
      <div className="relative w-[132px] h-[148px] sm:w-[162px] sm:h-[164px] pointer-events-auto gamepad-zone shrink-0">
        <div
          ref={stickZoneRef}
          onPointerDown={handleStickPointerDown}
          onPointerMove={handleStickPointerMove}
          onPointerUp={handleStickPointerUp}
          onPointerCancel={handleStickPointerUp}
          className={`relative w-[96px] h-[96px] sm:w-[118px] sm:h-[118px] mt-10 rounded-full border flex items-center justify-center transition-colors cursor-grab active:cursor-grabbing ${
            stickActive
              ? 'bg-[#0c1a36]/92 border-sky-400/75 shadow-[0_0_24px_rgba(56,189,248,0.28)]'
              : 'bg-[#080d1e]/90 border-white/20 shadow-[0_6px_24px_rgba(0,0,0,0.55)]'
          }`}
          aria-label={t.joystickLabel}
        >
          <div className="w-[62%] h-[62%] rounded-full border border-white/10 pointer-events-none" />
          <span className="absolute top-1 text-[9px] font-bold text-slate-400/80 pointer-events-none">W</span>
          <span className="absolute bottom-1 text-[9px] font-bold text-slate-400/80 pointer-events-none">S</span>
          <span className="absolute left-1.5 text-[9px] font-bold text-slate-400/80 pointer-events-none">A</span>
          <span className="absolute right-1.5 text-[9px] font-bold text-slate-400/80 pointer-events-none">D</span>

          <div
            className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center pointer-events-none transition-transform duration-75 ${
              stickActive || visualStickX !== 0 || visualStickY !== 0
                ? 'bg-sky-500/85 border-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.65)]'
                : 'bg-slate-700/90 border-white/35 shadow-inner'
            }`}
            style={{ transform: `translate3d(${visualStickX}px, ${visualStickY}px, 0)` }}
          >
            <div className="w-3 h-3 rounded-full bg-white/80" />
          </div>
        </div>

        {/* Satellite Dash [Shift] */}
        <button
          type="button"
          onPointerDown={fireTap('dash')}
          onPointerUp={releaseTap('dash')}
          onPointerCancel={releaseTap('dash')}
          className={`absolute top-0 right-1 w-11 h-11 sm:w-12 sm:h-12 rounded-full border flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 ${
            dashActive
              ? 'bg-sky-600/90 border-sky-200 text-white scale-95 shadow-[0_0_18px_rgba(56,189,248,0.55)]'
              : 'bg-[#080d1e]/92 border-white/25 text-slate-200 hover:border-sky-400/60'
          }`}
          title={t.dashBtn}
        >
          <Wind className="w-4 h-4 text-sky-300" />
          <span className="text-[8px] font-bold leading-none mt-0.5 whitespace-nowrap">{t.circleDash}</span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-white/20 text-[8px] font-mono-num text-slate-300">
            ⇧
          </span>
        </button>

        {/* Holdable Satellite Crouch [Ctrl / C] */}
        <button
          type="button"
          onPointerDown={handleHoldDown('crouch')}
          onPointerUp={handleHoldUp('crouch')}
          onPointerCancel={handleHoldUp('crouch')}
          className={`absolute bottom-1 right-0 w-11 h-11 sm:w-12 sm:h-12 rounded-full border flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 ${
            crouchActive
              ? 'bg-amber-600/90 border-amber-200 text-white scale-95 shadow-[0_0_18px_rgba(245,158,11,0.55)]'
              : 'bg-[#0c1226]/92 border-amber-400/40 text-amber-100 hover:border-amber-300'
          }`}
          title={t.crouchBtn}
        >
          <ArrowDown className="w-4 h-4 text-amber-300" />
          <span className="text-[8px] font-bold leading-none mt-0.5 whitespace-nowrap">{t.circleCrouch}</span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-white/25 text-[8px] font-mono-num font-bold text-slate-200">
            C
          </span>
        </button>
      </div>

      {/* RIGHT ZONE: Ergonomic Radial Arc of Circular Buttons + 3 Outer-Arc Muay Thai / Kickboxing / Random Circles + Core Q */}
      <div className="relative w-[258px] h-[238px] sm:w-[312px] sm:h-[264px] pointer-events-auto gamepad-zone shrink-0">
        {/* Contextual Core Transform [Q] */}
        <button
          type="button"
          disabled={!coreInteractive}
          onClick={() => coreInteractive && onVirtualPress('transform', true)}
          className={`absolute right-0 bottom-[174px] sm:bottom-[198px] w-[48px] h-[48px] sm:w-[56px] sm:h-[56px] rounded-full flex flex-col items-center justify-center transition-all ${
            coreInteractive
              ? 'bg-gradient-to-br from-amber-400 to-orange-600 border-2 border-amber-100 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.75)] scale-105 cursor-pointer active:scale-95'
              : 'bg-[#080d1e]/90 border border-white/15 text-slate-400 cursor-default'
          }`}
          title={t.coreWord}
        >
          {!coreInteractive && (
            <svg
              className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
              viewBox="0 0 52 52"
            >
              <circle cx="26" cy="26" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
              <circle
                cx="26"
                cy="26"
                r={ringRadius}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="3"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
              />
            </svg>
          )}
          <Sparkles className={`w-3.5 h-3.5 ${coreInteractive ? 'text-slate-950' : 'text-amber-300'}`} />
          <span className="text-[8px] sm:text-[9px] font-extrabold leading-none mt-0.5 font-mono-num whitespace-nowrap">
            {coreInteractive ? t.circleCore : `${player.coreCharge}%`}
          </span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-white/25 text-[8px] font-mono-num font-bold text-amber-300">
            Q
          </span>
        </button>

        {/* Outer Arc Circle 3: Random Muay Thai / Kickboxing / Boxing Chain [O] */}
        <button
          type="button"
          onPointerDown={fireTap('random_chain')}
          onPointerUp={releaseTap('random_chain')}
          onPointerCancel={releaseTap('random_chain')}
          className={`absolute right-[144px] bottom-[158px] sm:right-[168px] sm:bottom-[180px] w-[46px] h-[46px] sm:w-[54px] sm:h-[54px] rounded-full border flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 ${
            randomChainActive
              ? 'bg-fuchsia-600/85 border-fuchsia-200 text-white scale-95 shadow-[0_0_20px_rgba(217,70,239,0.7)]'
              : 'bg-[#1a0b28]/92 border-fuchsia-400/50 text-fuchsia-100 hover:bg-fuchsia-900/60 shadow-[0_6px_20px_rgba(0,0,0,0.55)]'
          }`}
          title={t.randomChainBtn}
        >
          <Shuffle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-fuchsia-300" />
          <span className="text-[8px] font-bold leading-none mt-0.5 whitespace-nowrap">{t.circleRandomChain}</span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-fuchsia-300/40 text-[8px] font-mono-num font-bold text-fuchsia-200">
            O
          </span>
        </button>

        {/* Outer Arc Circle 2: Muay Thai Elbows & Clinch Knee [I] */}
        <button
          type="button"
          onPointerDown={fireTap('muay_thai')}
          onPointerUp={releaseTap('muay_thai')}
          onPointerCancel={releaseTap('muay_thai')}
          className={`absolute right-[202px] bottom-[70px] sm:right-[234px] sm:bottom-[82px] w-[46px] h-[46px] sm:w-[54px] sm:h-[54px] rounded-full border flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 ${
            muayThaiActive
              ? 'bg-orange-600/85 border-orange-200 text-white scale-95 shadow-[0_0_20px_rgba(249,115,22,0.7)]'
              : 'bg-[#241008]/92 border-orange-400/50 text-orange-100 hover:bg-orange-900/60 shadow-[0_6px_20px_rgba(0,0,0,0.55)]'
          }`}
          title={t.muayThaiBtn}
        >
          <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-300" />
          <span className="text-[8px] font-bold leading-none mt-0.5 whitespace-nowrap">{t.circleMuayThai}</span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-orange-300/40 text-[8px] font-mono-num font-bold text-orange-200">
            I
          </span>
        </button>

        {/* Outer Arc Circle 1: Low Kick / Front Teep [U] */}
        <button
          type="button"
          onPointerDown={fireTap('low_kick')}
          onPointerUp={releaseTap('low_kick')}
          onPointerCancel={releaseTap('low_kick')}
          className={`absolute right-[200px] bottom-[10px] sm:right-[232px] sm:bottom-[14px] w-[46px] h-[46px] sm:w-[54px] sm:h-[54px] rounded-full border flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 ${
            lowKickActive
              ? 'bg-lime-600/85 border-lime-200 text-white scale-95 shadow-[0_0_20px_rgba(132,204,22,0.7)]'
              : 'bg-[#0e1f0d]/92 border-lime-400/50 text-lime-100 hover:bg-lime-900/55 shadow-[0_6px_20px_rgba(0,0,0,0.55)]'
          }`}
          title={t.lowKickBtn}
        >
          <Footprints className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-lime-300" />
          <span className="text-[8px] font-bold leading-none mt-0.5 whitespace-nowrap">{t.circleLowKick}</span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-lime-300/40 text-[8px] font-mono-num font-bold text-lime-200">
            U
          </span>
        </button>

        {/* Kick / Tail Whip [L] */}
        <button
          type="button"
          onPointerDown={fireTap('whip')}
          onPointerUp={releaseTap('whip')}
          onPointerCancel={releaseTap('whip')}
          className={`absolute right-[14px] bottom-[96px] sm:right-[18px] sm:bottom-[108px] w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] rounded-full border flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 ${
            whipActive
              ? 'bg-rose-600/85 border-rose-200 text-white scale-95 shadow-[0_0_20px_rgba(244,63,94,0.65)]'
              : 'bg-[#190b16]/92 border-rose-400/45 text-rose-100 hover:bg-rose-900/55 shadow-[0_6px_20px_rgba(0,0,0,0.5)]'
          }`}
          title={t.whipBtn}
        >
          <Sparkles className="w-4 h-4 text-rose-300" />
          <span className="text-[9px] font-bold leading-none mt-0.5 whitespace-nowrap">{t.circleKick}</span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-white/25 text-[8px] font-mono-num font-bold text-slate-200">
            L
          </span>
        </button>

        {/* Plasma [K] */}
        <button
          type="button"
          onPointerDown={fireTap('plasma')}
          onPointerUp={releaseTap('plasma')}
          onPointerCancel={releaseTap('plasma')}
          className={`absolute right-[80px] bottom-[122px] sm:right-[94px] sm:bottom-[136px] w-[50px] h-[50px] sm:w-[58px] sm:h-[58px] rounded-full border flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 ${
            plasmaActive
              ? 'bg-sky-600/85 border-sky-200 text-white scale-95 shadow-[0_0_20px_rgba(56,189,248,0.65)]'
              : 'bg-[#09162b]/92 border-sky-400/45 text-sky-100 hover:bg-sky-900/55 shadow-[0_6px_20px_rgba(0,0,0,0.5)]'
          }`}
          title={t.plasmaBtn}
        >
          <Zap className="w-4 h-4 text-sky-300" />
          <span className="text-[9px] font-bold leading-none mt-0.5 whitespace-nowrap">{t.circlePlasma}</span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-white/25 text-[8px] font-mono-num font-bold text-slate-200">
            K
          </span>
        </button>

        {/* Jump Up [Space] */}
        <button
          type="button"
          onPointerDown={fireTap('jump')}
          onPointerUp={releaseTap('jump')}
          onPointerCancel={releaseTap('jump')}
          className={`absolute right-[138px] bottom-[96px] sm:right-[160px] sm:bottom-[108px] w-[50px] h-[50px] sm:w-[56px] sm:h-[56px] rounded-full border flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 ${
            jumpActive
              ? 'bg-emerald-600/85 border-emerald-200 text-white scale-95 shadow-[0_0_20px_rgba(16,185,129,0.65)]'
              : 'bg-[#081f1a]/92 border-emerald-400/50 text-emerald-100 hover:bg-emerald-900/55 shadow-[0_6px_20px_rgba(0,0,0,0.5)]'
          }`}
          title={t.jumpBtn}
        >
          <ArrowUp className="w-4 h-4 text-emerald-300" />
          <span className="text-[9px] font-bold leading-none mt-0.5 whitespace-nowrap">{t.circleJump}</span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-white/25 text-[8px] font-mono-num font-bold text-slate-200">
            ␣
          </span>
        </button>

        {/* Slip Evade [V] */}
        <button
          type="button"
          onPointerDown={fireTap('slip')}
          onPointerUp={releaseTap('slip')}
          onPointerCancel={releaseTap('slip')}
          className={`absolute right-[138px] bottom-[34px] sm:right-[160px] sm:bottom-[38px] w-[48px] h-[48px] sm:w-[54px] sm:h-[54px] rounded-full border flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 ${
            slipActive
              ? 'bg-cyan-600/85 border-cyan-100 text-white scale-95 shadow-[0_0_20px_rgba(34,211,238,0.65)]'
              : 'bg-[#081a24]/92 border-cyan-400/50 text-cyan-100 hover:bg-cyan-900/55 shadow-[0_6px_20px_rgba(0,0,0,0.5)]'
          }`}
          title={t.slipBtn}
        >
          <MoveHorizontal className="w-4 h-4 text-cyan-300" />
          <span className="text-[9px] font-bold leading-none mt-0.5 whitespace-nowrap">{t.circleSlip}</span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-white/25 text-[8px] font-mono-num font-bold text-slate-200">
            V
          </span>
        </button>

        {/* Hold Shield / Guard [F] */}
        <button
          type="button"
          onPointerDown={handleHoldDown('block')}
          onPointerUp={handleHoldUp('block')}
          onPointerCancel={handleHoldUp('block')}
          className={`absolute right-[78px] bottom-1 sm:right-[92px] sm:bottom-1 w-[54px] h-[54px] sm:w-[62px] sm:h-[62px] rounded-full border flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-95 ${
            guardBroken
              ? 'bg-rose-950/92 border-rose-500/80 text-rose-300 animate-pulse shadow-[0_0_16px_rgba(244,63,94,0.45)]'
              : guardActive
                ? 'bg-indigo-600/85 border-indigo-200 text-white scale-95 shadow-[0_0_20px_rgba(129,140,248,0.6)]'
                : 'bg-[#0c1226]/92 border-slate-300/35 text-slate-100 hover:bg-slate-800/85 shadow-[0_6px_20px_rgba(0,0,0,0.55)]'
          }`}
          title={t.blockBtn}
        >
          <Shield className={`w-4 h-4 ${guardBroken ? 'text-rose-400' : 'text-slate-200'}`} />
          <span className="text-[9px] font-bold leading-none mt-0.5 whitespace-nowrap">{t.circleGuard}</span>
          <span className="absolute -bottom-1 -right-1 px-1 rounded-full bg-slate-950 border border-white/25 text-[8px] font-mono-num font-bold text-slate-200">
            F
          </span>
        </button>

        {/* Primary Anchor: Strike & Auto-Combo Chain [E / J] */}
        <button
          type="button"
          onPointerDown={fireTap('melee')}
          onPointerUp={releaseTap('melee')}
          onPointerCancel={releaseTap('melee')}
          className={`absolute right-1 bottom-1 w-[68px] h-[68px] sm:w-[80px] sm:h-[80px] rounded-full border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-90 ${
            strikeActive
              ? 'bg-gradient-to-br from-amber-400 to-orange-600 border-amber-100 text-slate-950 scale-95 shadow-[0_0_28px_rgba(251,191,36,0.75)]'
              : 'bg-gradient-to-br from-amber-500/95 to-orange-700/95 border-amber-200/80 text-white hover:brightness-110 shadow-[0_10px_28px_rgba(245,158,11,0.38)]'
          }`}
          title={t.autoAttackBtn}
        >
          <Swords className="w-5 h-5 sm:w-6 sm:h-6" />
          <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wide leading-none mt-0.5 whitespace-nowrap">
            {t.circleStrike}
          </span>
          <span className="absolute -bottom-1 -right-1 px-1.5 rounded-full bg-slate-950 border border-amber-300/60 text-[9px] font-mono-num font-bold text-amber-300">
            E
          </span>
        </button>
      </div>
    </div>
  );
};
