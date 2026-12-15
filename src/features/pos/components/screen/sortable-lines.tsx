import {
  closestCenter, CollisionDetection, DndContext, DragEndEvent, KeyboardSensor, Modifier,
  MouseSensor, PointerSensor, TouchSensor, useSensor, useSensors
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTr } from "@/lib/i18n";

/*
 * Cart lines drag two ways: the grip moves at once, the rest of the line by
 * mouse drag or by holding a finger on it (a quick swipe still scrolls the cart).
 * Price boxes, the stepper and buttons never start a drag, except the row itself (data-drag).
 */
const onGrip = (t: EventTarget | null) => t instanceof Element && !!t.closest("[data-grip]");
const onControl = (t: EventTarget | null) => t instanceof Element && !!t.closest("button:not([data-drag]), input, label, a");
// React bubbles events out of portals (the labour price popover): those aren't on the line.
const onLine = (e: React.SyntheticEvent) =>
  e.currentTarget.contains(e.target as Node) && !onControl(e.target);

class GripSensor extends PointerSensor {
  static activators: typeof PointerSensor.activators = [
    { eventName: "onPointerDown", handler: ({ nativeEvent: e }) => e.isPrimary && e.button === 0 && onGrip(e.target) },
  ];
}

class LineMouseSensor extends MouseSensor {
  static activators: typeof MouseSensor.activators = [
    { eventName: "onMouseDown", handler: (e) => e.nativeEvent.button === 0 && onLine(e) },
  ];
}

class LineTouchSensor extends TouchSensor {
  static activators: typeof TouchSensor.activators = [
    { eventName: "onTouchStart", handler: (e) => e.nativeEvent.touches.length === 1 && onLine(e) },
  ];
}

const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 });

const groupOf = (x: { data: { current?: Record<string, unknown> } }) =>
  (x.data.current?.sortable as { containerId: string } | undefined)?.containerId;

/** Products and services are saved as two lists, so a line only moves within its own. */
const withinGroup: CollisionDetection = (args) =>
  closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter((c) => groupOf(c) === groupOf(args.active)),
  });

interface Group {
  ids: string[];
  onMove: (id: string, overId: string) => void;
}

/** One children array per group, in the same order as `groups`. */
export function SortableLines({ groups, children }: { groups: Group[]; children: React.ReactNode[] }) {
  const sensors = useSensors(
    useSensor(GripSensor, { activationConstraint: { distance: 3 } }),
    useSensor(LineMouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(LineTouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || over.id === active.id) return;
    groups.find((g) => g.ids.includes(String(active.id)))?.onMove(String(active.id), String(over.id));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={withinGroup} modifiers={[verticalOnly]} onDragEnd={onDragEnd}>
      <ul className="flex flex-col">
        {groups.map((g, n) => (
          <SortableContext key={n} items={g.ids} strategy={verticalListSortingStrategy}>
            {children[n]}
          </SortableContext>
        ))}
      </ul>
    </DndContext>
  );
}

export function SortableLine({ id, name, className, children }: { id: string; name: string; className?: string; children: React.ReactNode }) {
  const tr = useTr();
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      {...listeners}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "relative cursor-grab select-none border-b bg-card py-3 [-webkit-touch-callout:none] last:border-b-0 animate-in fade-in slide-in-from-right-2 duration-200",
        isDragging && "z-10 cursor-grabbing rounded-xl border-transparent shadow-[0_10px_28px_-10px_rgba(0,0,0,0.35)]",
        className
      )}
    >
      {/* sits in the panel's side padding, so the line keeps its full width */}
      <button
        type="button"
        data-grip
        ref={setActivatorNodeRef}
        {...attributes}
        aria-label={tr("Move {name}", { name })}
        className="absolute -left-6 top-3 grid h-11 w-6 cursor-grab touch-none place-items-center rounded text-muted-foreground/50 outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
      {children}
    </li>
  );
}
