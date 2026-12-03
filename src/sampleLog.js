// Chronological iteration with constant-time insertion after reaching capacity.
export class SampleLog {
  constructor(capacity = 100000) {
    this.capacity = capacity;
    this.rows = [];
    this.head = 0;
    this.dropped = 0;
  }
  push(row) {
    if (this.rows.length < this.capacity) {
      this.rows.push(row);
      return;
    }
    this.rows[this.head] = row;
    this.head = (this.head + 1) % this.capacity;
    this.dropped++;
  }
  *[Symbol.iterator]() {
    for (let i = 0; i < this.rows.length; i++) {
      yield this.rows[(this.head + i) % this.capacity];
    }
  }
}
