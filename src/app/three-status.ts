import { Service, signal } from '@angular/core';

/** Whether a 3D view has failed on this page: another one is then not worth waiting for. */
@Service()
export class ThreeStatus {
  private readonly failed = signal(false);
  readonly broken = this.failed.asReadonly();

  fail(): void {
    this.failed.set(true);
  }
}
