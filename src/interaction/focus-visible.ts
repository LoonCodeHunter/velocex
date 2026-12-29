export function installFocusVisible(root: Document | HTMLElement = document): () => void {
  let keyboard = true;
  const onKeyDown = (event: Event) => { const key = (event as KeyboardEvent).key; if (key !== 'Meta' && key !== 'Control' && key !== 'Alt' && key !== 'Shift') keyboard = true; };
  const onPointer = () => { keyboard = false; };
  const onFocus = (event: Event) => { const target = event.target; if (target instanceof HTMLElement) target.classList.toggle('velocex-focus-visible', keyboard); };
  const onBlur = (event: Event) => { const target = event.target; if (target instanceof HTMLElement) target.classList.remove('velocex-focus-visible'); };
  root.addEventListener('keydown', onKeyDown); root.addEventListener('pointerdown', onPointer); root.addEventListener('mousedown', onPointer); root.addEventListener('focusin', onFocus); root.addEventListener('focusout', onBlur);
  let active = true; return () => { if (!active) return; active = false; root.removeEventListener('keydown', onKeyDown); root.removeEventListener('pointerdown', onPointer); root.removeEventListener('mousedown', onPointer); root.removeEventListener('focusin', onFocus); root.removeEventListener('focusout', onBlur); };
}
