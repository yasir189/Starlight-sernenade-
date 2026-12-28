import type { Event } from "../../types/Event.js";

export class EventRegistry {
  private events: Event[] = [];

  register(event: Event) {
    this.events.push(event);
  }

  getAll(): Event[] {
    return this.events;
  }
}
