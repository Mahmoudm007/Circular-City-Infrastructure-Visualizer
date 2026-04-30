// Minimal deterministic PRNG based on Mulberry32
export class PRNG {
    private state: number;

    constructor(seed: number) {
        this.state = seed || Math.random();
    }

    // Returns a float between 0 (inclusive) and 1 (exclusive)
    next(): number {
        let t = this.state += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }

    // Float between min and max
    nextFloat(min: number, max: number): number {
        return min + this.next() * (max - min);
    }

    // Int between min and max (inclusive)
    nextInt(min: number, max: number): number {
        return Math.floor(this.nextFloat(min, max + 1));
    }

    // Random item from array
    choice<T>(arr: T[]): T {
        return arr[this.nextInt(0, arr.length - 1)];
    }
}
