import * as THREE from 'three';
import { AABB, RampVolume, SurfaceMaterial } from './types';

export interface RaycastHit {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  distance: number;
  material: SurfaceMaterial;
  barrelId?: string;
}

export class PhysicsWorld {
  public colliders: AABB[] = [];
  public ramps: RampVolume[] = [];
  public arenaHalfExtent = 34;
  public groundMaterial: SurfaceMaterial = 'concrete';

  public clear(): void {
    this.colliders = [];
    this.ramps = [];
  }

  public addBox(box: AABB): AABB {
    this.colliders.push(box);
    return box;
  }

  public addRamp(ramp: RampVolume): void {
    this.ramps.push(ramp);
  }

  /**
   * Computes the supporting floor height beneath (x, z) at or below currentY + stepUp.
   */
  public getFloorHeight(x: number, z: number, currentY: number, radius: number, stepUp = 0.55): number {
    let bestY = 0;

    // Check elevated platforms / catwalks (AABBs)
    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      if (b.disabled) continue;
      if (x + radius > b.minX && x - radius < b.maxX && z + radius > b.minZ && z - radius < b.maxZ) {
        if (b.maxY <= currentY + stepUp && b.maxY > bestY) {
          bestY = b.maxY;
        }
      }
    }

    // Check ramps
    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (x + radius * 0.5 >= r.minX && x - radius * 0.5 <= r.maxX && z + radius * 0.5 >= r.minZ && z - radius * 0.5 <= r.maxZ) {
        let t = 0;
        if (r.axis === 'x') {
          t = (x - r.minX) / Math.max(0.001, r.maxX - r.minX);
        } else {
          t = (z - r.minZ) / Math.max(0.001, r.maxZ - r.minZ);
        }
        t = Math.max(0, Math.min(1, t));
        if (r.dir === -1) t = 1 - t;
        const rampY = r.lowY + t * (r.highY - r.lowY);
        if (rampY <= currentY + stepUp + 0.35 && rampY > bestY) {
          bestY = rampY;
        }
      }
    }

    return bestY;
  }

  /**
   * Resolves horizontal and vertical capsule movement against map colliders & ramps.
   */
  public moveEntity(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    dt: number,
    radius: number,
    height: number,
  ): { grounded: boolean } {
    const stepUp = 0.55;

    // Horizontal X
    pos.x += vel.x * dt;
    pos.x = Math.max(-this.arenaHalfExtent + radius, Math.min(this.arenaHalfExtent - radius, pos.x));
    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      if (b.disabled) continue;
      if (pos.y + height <= b.minY + 0.05 || pos.y >= b.maxY - stepUp) continue;
      if (pos.z + radius > b.minZ && pos.z - radius < b.maxZ) {
        if (pos.x + radius > b.minX && pos.x - radius < b.maxX) {
          if (vel.x > 0) pos.x = b.minX - radius;
          else if (vel.x < 0) pos.x = b.maxX + radius;
          else {
            const dMin = Math.abs(pos.x + radius - b.minX);
            const dMax = Math.abs(b.maxX - (pos.x - radius));
            pos.x = dMin < dMax ? b.minX - radius : b.maxX + radius;
          }
          vel.x = 0;
        }
      }
    }

    // Horizontal Z
    pos.z += vel.z * dt;
    pos.z = Math.max(-this.arenaHalfExtent + radius, Math.min(this.arenaHalfExtent - radius, pos.z));
    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      if (b.disabled) continue;
      if (pos.y + height <= b.minY + 0.05 || pos.y >= b.maxY - stepUp) continue;
      if (pos.x + radius > b.minX && pos.x - radius < b.maxX) {
        if (pos.z + radius > b.minZ && pos.z - radius < b.maxZ) {
          if (vel.z > 0) pos.z = b.minZ - radius;
          else if (vel.z < 0) pos.z = b.maxZ + radius;
          else {
            const dMin = Math.abs(pos.z + radius - b.minZ);
            const dMax = Math.abs(b.maxZ - (pos.z - radius));
            pos.z = dMin < dMax ? b.minZ - radius : b.maxZ + radius;
          }
          vel.z = 0;
        }
      }
    }

    // Vertical Y
    const floorY = this.getFloorHeight(pos.x, pos.z, pos.y, radius, stepUp);
    pos.y += vel.y * dt;

    // Ceiling check
    if (vel.y > 0) {
      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        if (b.disabled) continue;
        if (pos.x + radius > b.minX && pos.x - radius < b.maxX && pos.z + radius > b.minZ && pos.z - radius < b.maxZ) {
          if (pos.y + height > b.minY && pos.y < b.minY) {
            pos.y = b.minY - height;
            vel.y = 0;
          }
        }
      }
    }

    let grounded = false;
    if (pos.y <= floorY + 0.02 && vel.y <= 0) {
      pos.y = floorY;
      vel.y = 0;
      grounded = true;
    } else if (pos.y < floorY && pos.y + stepUp >= floorY) {
      pos.y = floorY;
      if (vel.y < 0) vel.y = 0;
      grounded = true;
    }

    return { grounded };
  }

  /**
   * Slab raycast against world AABBs and y=0 ground plane.
   */
  public raycastWorld(origin: THREE.Vector3, dir: THREE.Vector3, maxDist: number): RaycastHit | null {
    let closest = maxDist;
    const hitNormal = new THREE.Vector3(0, 1, 0);
    let hitMaterial: SurfaceMaterial = this.groundMaterial;
    let hitBarrelId: string | undefined = undefined;
    let found = false;

    // Ground plane y = 0
    if (dir.y < -1e-5 && origin.y > 0) {
      const t = -origin.y / dir.y;
      if (t > 0.01 && t < closest) {
        closest = t;
        hitNormal.set(0, 1, 0);
        hitMaterial = this.groundMaterial;
        hitBarrelId = undefined;
        found = true;
      }
    }

    const invX = Math.abs(dir.x) > 1e-6 ? 1 / dir.x : 1e9;
    const invY = Math.abs(dir.y) > 1e-6 ? 1 / dir.y : 1e9;
    const invZ = Math.abs(dir.z) > 1e-6 ? 1 / dir.z : 1e9;

    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      if (b.disabled) continue;
      const tx1 = (b.minX - origin.x) * invX;
      const tx2 = (b.maxX - origin.x) * invX;
      const tminX = Math.min(tx1, tx2);
      const tmaxX = Math.max(tx1, tx2);

      const ty1 = (b.minY - origin.y) * invY;
      const ty2 = (b.maxY - origin.y) * invY;
      const tminY = Math.min(ty1, ty2);
      const tmaxY = Math.max(ty1, ty2);

      const tz1 = (b.minZ - origin.z) * invZ;
      const tz2 = (b.maxZ - origin.z) * invZ;
      const tminZ = Math.min(tz1, tz2);
      const tmaxZ = Math.max(tz1, tz2);

      const tEnter = Math.max(tminX, tminY, tminZ);
      const tExit = Math.min(tmaxX, tmaxY, tmaxZ);

      if (tExit >= Math.max(0.01, tEnter) && tEnter < closest && tEnter > 0.01) {
        closest = tEnter;
        found = true;
        hitMaterial = b.material ?? 'concrete';
        hitBarrelId = b.barrelId;
        if (tEnter === tminX) hitNormal.set(dir.x > 0 ? -1 : 1, 0, 0);
        else if (tEnter === tminY) hitNormal.set(0, dir.y > 0 ? -1 : 1, 0);
        else hitNormal.set(0, 0, dir.z > 0 ? -1 : 1);
      }
    }

    if (!found) return null;
    const point = origin.clone().addScaledVector(dir, closest);
    return { point, normal: hitNormal, distance: closest, material: hitMaterial, barrelId: hitBarrelId };
  }

  public hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3): boolean {
    const diff = to.clone().sub(from);
    const dist = diff.length();
    if (dist < 0.05) return true;
    diff.divideScalar(dist);
    const hit = this.raycastWorld(from, diff, dist - 0.15);
    return hit === null;
  }

  /**
   * Checks whether a ray hitting a thin penetrable cover collider (wood, sand, or thin metal for high-caliber)
   * exits the other side within maxThickness and returns exit point, damage multiplier, and next world hit.
   */
  public tryPenetrate(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    firstHit: RaycastHit,
    penetrationPower: number,
    maxDist: number,
  ): { exitPoint: THREE.Vector3; exitNormal: THREE.Vector3; damageMult: number; nextHit: RaycastHit | null } | null {
    if (penetrationPower <= 0 || firstHit.barrelId) return null;

    // Determine if this material can be penetrated and maximum thickness
    let maxThickness = 0;
    let damageMult = 0.5;
    if (firstHit.material === 'wood') {
      maxThickness = penetrationPower >= 3 ? 2.9 : penetrationPower === 2 ? 2.5 : 1.9;
      damageMult = penetrationPower >= 3 ? 0.72 : penetrationPower === 2 ? 0.60 : 0.48;
    } else if (firstHit.material === 'sand') {
      maxThickness = penetrationPower >= 2 ? 1.8 : 1.25;
      damageMult = penetrationPower >= 3 ? 0.62 : 0.48;
    } else if (firstHit.material === 'metal' && penetrationPower >= 3) {
      maxThickness = 2.65;
      damageMult = 0.45;
    } else {
      return null;
    }

    // Find the collider that was hit and measure exit distance along the ray
    const invX = Math.abs(dir.x) > 1e-6 ? 1 / dir.x : 1e9;
    const invY = Math.abs(dir.y) > 1e-6 ? 1 / dir.y : 1e9;
    const invZ = Math.abs(dir.z) > 1e-6 ? 1 / dir.z : 1e9;

    let exitT = -1;
    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      if (b.disabled || !b.isCover) continue;
      const tx1 = (b.minX - origin.x) * invX;
      const tx2 = (b.maxX - origin.x) * invX;
      const ty1 = (b.minY - origin.y) * invY;
      const ty2 = (b.maxY - origin.y) * invY;
      const tz1 = (b.minZ - origin.z) * invZ;
      const tz2 = (b.maxZ - origin.z) * invZ;
      const tEnter = Math.max(Math.min(tx1, tx2), Math.min(ty1, ty2), Math.min(tz1, tz2));
      const tExit = Math.min(Math.max(tx1, tx2), Math.max(ty1, ty2), Math.max(tz1, tz2));
      if (Math.abs(tEnter - firstHit.distance) < 0.08 && tExit > tEnter) {
        const thickness = tExit - tEnter;
        if (thickness <= maxThickness) {
          exitT = tExit;
        }
        break;
      }
    }

    if (exitT <= 0 || exitT >= maxDist - 0.2) return null;

    const exitPoint = origin.clone().addScaledVector(dir, exitT + 0.04);
    const exitNormal = dir.clone().normalize();
    const remainingDist = Math.max(0.5, maxDist - exitT - 0.04);
    const nextHit = this.raycastWorld(exitPoint, dir, remainingDist);
    if (nextHit) {
      nextHit.distance += exitT + 0.04;
    }
    return { exitPoint, exitNormal, damageMult, nextHit };
  }
}
