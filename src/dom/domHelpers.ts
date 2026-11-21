export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export interface StageMeasurementContext {
  readonly svg: SVGSVGElement;
  readonly stageRect: DOMRect;
  readonly scale: number;
}

export function measureStageContext(
  stageEl: HTMLElement,
): StageMeasurementContext | null {
  const svg = stageEl.querySelector('svg');
  if (!svg) return null;

  const stageRect = stageEl.getBoundingClientRect();
  if (stageRect.width <= 0 || stageEl.offsetWidth <= 0) return null;

  const scale = stageRect.width / stageEl.offsetWidth;
  if (scale <= 0) return null;

  return { svg, stageRect, scale };
}
