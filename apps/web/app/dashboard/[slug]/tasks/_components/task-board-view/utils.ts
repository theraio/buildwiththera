import {
  closestCenter,
  pointerWithin,
  type CollisionDetection,
} from "@dnd-kit/core";

/**
 * Collision detection for the list view's stacked groups: the group or row under the pointer,
 * else (a keyboard drag has no pointer) the nearest centre. Corner distance, right for the
 * board's side-by-side columns, picks the wrong group when they're short and stacked.
 *
 * @param args - What dnd-kit passes a collision detection.
 * @returns The droppables the dragged row is over, closest first.
 */
export const listCollisionDetection: CollisionDetection = (args) => {
  const underPointer = pointerWithin(args);
  return underPointer.length > 0 ? underPointer : closestCenter(args);
};
