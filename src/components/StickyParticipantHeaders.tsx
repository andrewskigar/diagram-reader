import {
  STICKY_HEADER_TOP_OFFSET,
  shouldShowStickyHeaders,
  type SequenceParticipantHeader,
} from '../mermaid/sequenceParticipants';
import type { ViewportTransform } from '../viewport/geometry';

interface StickyParticipantHeadersProps {
  participants: readonly SequenceParticipantHeader[];
  viewport: ViewportTransform;
  diagramHeight: number;
}

export function StickyParticipantHeaders({
  participants,
  viewport,
  diagramHeight,
}: StickyParticipantHeadersProps) {
  if (!shouldShowStickyHeaders(participants, viewport, diagramHeight)) {
    return null;
  }

  const fontSize = Math.min(15, Math.max(11, 13 * viewport.scale));

  return (
    <div
      data-testid="sticky-participant-headers"
      aria-label="Pinned sequence participants"
      className="pointer-events-none fixed inset-x-0 z-10 h-11 overflow-hidden border-b backdrop-blur-sm"
      style={{
        top: STICKY_HEADER_TOP_OFFSET,
        backgroundColor:
          'color-mix(in srgb, var(--surface-canvas) 84%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="relative h-full w-full">
        {participants.map((participant) => {
          const rawWidth = participant.rect.width * viewport.scale;
          const width = Math.max(48, rawWidth);
          const centerX =
            viewport.x +
            (participant.rect.x + participant.rect.width / 2) * viewport.scale;
          const left = centerX - width / 2;

          return (
            <div
              key={participant.id}
              data-testid="sticky-participant-header"
              className="absolute top-1/2 flex h-8 -translate-y-1/2 items-center justify-center rounded-md border px-2 text-center font-medium shadow-xs"
              style={{
                left,
                width,
                backgroundColor: participant.backgroundColor,
                borderColor: participant.borderColor,
                color: participant.textColor,
                fontSize: `${fontSize}px`,
                fontFamily: 'var(--font-sans)',
              }}
              title={participant.label}
            >
              <span className="truncate leading-tight">
                {participant.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
