declare function beforeEach(callback: () => void | Promise<void>): void;
declare function describe(name: string, callback: () => void): void;
declare function it(name: string, callback: () => void | Promise<void>): void;

interface VitestMatchers {
  toBeTruthy(): void;
  toContain(expected: unknown): void;
}

declare function expect(actual: unknown): VitestMatchers;
