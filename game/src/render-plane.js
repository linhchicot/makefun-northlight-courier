// The mail plane itself: a red-and-cream ski-plane drawn in rear-quarter
// chase view, plus the cockpit coaming, glareshield and nose for C view.
export function drawPlaneShadow(ctx, state, project) {
  const groundZ = Math.max(0, state.altM - 320);
  const p = project(state.x + 26, state.y + 40, Math.min(state.altM - 6, groundZ + 300));
  if (!p) return;
  const closeness = Math.max(0, 1 - (state.altM - groundZ) / 420);
  if (closeness <= 0.03) return;
  ctx.fillStyle = `rgba(6,24,36,${0.34 * closeness})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 90 * closeness + 12, 17 * closeness + 3, -state.roll * 0.4, 0, 7);
  ctx.fill();
}

export function drawChasePlane(ctx, state, w, h, t) {
  const bob = Math.sin(t * 2.1) * 3 + state.shake * Math.sin(t * 47) * 7;
  const cx = w / 2 + state.roll * w * 0.045;
  const cy = h * 0.665 + bob - state.pitch * h * 0.05;
  const s = Math.min(w, h) / 850;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.roll * 0.82);
  ctx.scale(s, s);

  // Exhaust puffs trailing into the cold air.
  for (let i = 0; i < 7; i++) {
    const age = (t * 2.4 + i / 7) % 1;
    ctx.fillStyle = `rgba(230,240,246,${0.30 * (1 - age)})`;
    ctx.beginPath();
    ctx.arc(26 + age * 54, 26 + age * 88, 7 + age * 24, 0, 7);
    ctx.fill();
  }

  const wingY = -16, dihedral = 26 + Math.abs(state.roll) * 10;
  // Far wing then near wing, cream with red tips and aileron lines.
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(0, wingY, side * 300, wingY);
    grad.addColorStop(0, '#f7e8c8'); grad.addColorStop(0.78, '#e8cf9f'); grad.addColorStop(1, '#c63a2e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 26, wingY - 17);
    ctx.lineTo(side * 302, wingY - dihedral - 7);
    ctx.lineTo(side * 314, wingY - dihedral + 9);
    ctx.lineTo(side * 30, wingY + 22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,26,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(90,40,26,0.35)';
    ctx.beginPath();
    ctx.moveTo(side * 196, wingY - dihedral * 0.62 - 11);
    ctx.lineTo(side * 200, wingY - dihedral * 0.62 + 13);
    ctx.stroke();
    // Wing struts down to the fuselage.
    ctx.strokeStyle = '#8c2f26'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(side * 128, wingY - 8); ctx.lineTo(side * 34, 44); ctx.stroke();
    // Navigation lights: red port, green starboard, blinking.
    const blink = Math.sin(t * 5.2) > 0.35;
    ctx.fillStyle = side < 0 ? (blink ? '#ff5040' : '#7a241c') : (blink ? '#38f28a' : '#1c5c38');
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = blink ? 16 : 0;
    ctx.beginPath(); ctx.arc(side * 308, wingY - dihedral + 1, 6, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Tailplane and fin with the Northlight sun-roundel.
  ctx.fillStyle = '#e8cf9f';
  ctx.beginPath();
  ctx.moveTo(-104, 96); ctx.lineTo(104, 96); ctx.lineTo(88, 122); ctx.lineTo(-88, 122);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c63a2e';
  ctx.beginPath();
  ctx.moveTo(-9, 108); ctx.lineTo(-4, 18); ctx.quadraticCurveTo(28, 6, 34, 34);
  ctx.lineTo(30, 108); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(13, 62, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#1d5f74';
  ctx.beginPath(); ctx.arc(13, 62, 7, 0, 7); ctx.fill();

  // Fuselage: shaded teardrop, cream belly, red cheatline.
  const body = ctx.createLinearGradient(-58, 0, 58, 0);
  body.addColorStop(0, '#a52e24'); body.addColorStop(0.32, '#e04a38');
  body.addColorStop(0.55, '#f2705c'); body.addColorStop(1, '#8c2f26');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -128);
  ctx.bezierCurveTo(52, -118, 62, -52, 54, 22);
  ctx.bezierCurveTo(47, 88, 26, 126, 0, 132);
  ctx.bezierCurveTo(-26, 126, -47, 88, -54, 22);
  ctx.bezierCurveTo(-62, -52, -52, -118, 0, -128);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,20,14,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#f7e8c8';
  ctx.beginPath();
  ctx.moveTo(-50, 30); ctx.quadraticCurveTo(0, 58, 50, 30);
  ctx.quadraticCurveTo(42, 104, 0, 130); ctx.quadraticCurveTo(-42, 104, -50, 30);
  ctx.fill();

  // Canopy glass with aurora reflection and the pilot's silhouette.
  const glass = ctx.createLinearGradient(0, -104, 0, -26);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(0.5, '#3d7ea6'); glass.addColorStop(1, '#173d57');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -106);
  ctx.bezierCurveTo(36, -100, 42, -58, 34, -30);
  ctx.quadraticCurveTo(0, -16, -34, -30);
  ctx.bezierCurveTo(-42, -58, -36, -100, 0, -106);
  ctx.fill();
  ctx.fillStyle = 'rgba(16,32,44,0.85)';
  ctx.beginPath(); ctx.arc(0, -52, 15, 0, 7); ctx.fill();
  ctx.fillRect(-17, -40, 34, 22);
  ctx.strokeStyle = 'rgba(126,240,201,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-26, -92); ctx.quadraticCurveTo(2, -74, 28, -90); ctx.stroke();

  // Parcel crate strapped behind the cabin.
  ctx.fillStyle = '#9a6a3c'; ctx.fillRect(-30, 44, 60, 42);
  ctx.strokeStyle = '#5e3d20'; ctx.lineWidth = 3; ctx.strokeRect(-30, 44, 60, 42);
  ctx.beginPath(); ctx.moveTo(-30, 44); ctx.lineTo(30, 86); ctx.moveTo(30, 44); ctx.lineTo(-30, 86); ctx.stroke();
  ctx.fillStyle = '#fff3d6'; ctx.font = '700 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('POST', 0, 70);

  // Skis and gear legs (tucked away when gear is up).
  if (state.gearDown) {
    ctx.strokeStyle = '#33424f'; ctx.lineWidth = 7;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 30, 74); ctx.lineTo(side * 58, 128); ctx.stroke();
      ctx.strokeStyle = '#d84a38'; ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(side * 58 - 44, 140); ctx.lineTo(side * 58 + 46, 140);
      ctx.quadraticCurveTo(side * 58 + 62, 138, side * 58 + 64, 126);
      ctx.stroke();
      ctx.strokeStyle = '#33424f'; ctx.lineWidth = 7;
    }
  }
  // Propeller blur disc at the nose.
  ctx.save();
  ctx.translate(0, -132);
  ctx.fillStyle = 'rgba(220,235,245,0.16)';
  ctx.beginPath(); ctx.ellipse(0, 0, 96, 20, 0, 0, 7); ctx.fill();
  ctx.rotate(Math.sin(t * 31) * 0.24);
  ctx.fillStyle = 'rgba(40,32,28,0.75)';
  ctx.beginPath(); ctx.ellipse(0, 0, 94, 7, 0, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(0, -132, 10, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawCockpitFrame(ctx, state, w, h, t) {
  const shakeX = state.shake * Math.sin(t * 43) * 5;
  ctx.save(); ctx.translate(shakeX, 0);
  // Nose cowling ahead, red with cream stripe.
  const nose = ctx.createLinearGradient(0, h * 0.62, 0, h);
  nose.addColorStop(0, '#e04a38'); nose.addColorStop(1, '#8c2f26');
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h);
  ctx.quadraticCurveTo(w * 0.42, h * 0.66, w * 0.5, h * 0.63);
  ctx.quadraticCurveTo(w * 0.58, h * 0.66, w * 0.64, h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7e8c8';
  ctx.fillRect(w * 0.492, h * 0.65, w * 0.016, h * 0.35);
  ctx.save();
  ctx.translate(w / 2, h * 0.625);
  ctx.fillStyle = 'rgba(220,235,245,0.15)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.115, h * 0.028, 0, 0, 7); ctx.fill();
  ctx.rotate(Math.sin(t * 31) * 0.2);
  ctx.fillStyle = 'rgba(40,32,28,0.7)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.11, 4, 0, 0, 7); ctx.fill();
  ctx.restore();
  // Window pillars and glareshield.
  ctx.fillStyle = '#14242f';
  for (const side of [0, 1]) {
    ctx.beginPath();
    const x = side ? w : 0, inward = side ? -1 : 1;
    ctx.moveTo(x, 0); ctx.lineTo(x + inward * w * 0.055, 0);
    ctx.lineTo(x + inward * w * 0.16, h); ctx.lineTo(x, h);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillRect(0, 0, w, h * 0.045);
  ctx.fillStyle = '#1b303d';
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, h * 0.9);
  ctx.quadraticCurveTo(w / 2, h * 0.845, w, h * 0.9);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.restore();
}
