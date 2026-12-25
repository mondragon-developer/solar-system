/*
 * HELIOS camera & view control: the floating-origin shift ($) that keeps the
 * focused body near the scene origin for depth precision, the orbit/zoom/pan
 * camera rig (IA), and the fly-to director (lA). Verbatim from the build.
 */
/* eslint-disable */
// @ts-nocheck
import * as THREE from 'three';
import { AU_IN_SCENE_UNITS as i } from '../core/scale';

export class $ { constructor(A) { this.factory = A } apply(A) { const i = A.y || 0;
    this.factory.sunSpace.position.set(-A.x, -i, -A.z); for (const E of this.factory.bodies) E.group.position.set(E.log.x - A.x, (E.log.y || 0) - i, E.log.z - A.z); for (const E of this.factory.comets) E.group.position.set(E.log.x - A.x, E.log.y - i, E.log.z - A.z) } }

export class IA { constructor(A) { this.camera = A, this.target = new THREE.Vector3, this.goal = new THREE.Vector3, this.sph = new THREE.Spherical(60 * i, 1.12, .6), this.radiusGoal = 60 * i, this.minR = 974.876, this.maxR = 240 * i, this.vel = { theta: 0, phi: 0 }, this.followFn = null, this.panOffset = new THREE.Vector3, this.userZoomStamp = 0, this._right = new THREE.Vector3, this._up = new THREE.Vector3 } orbit(A, i) { this.vel.theta -= .0042 * A, this.vel.phi -= .0042 * i } zoomBy(A) { this.userZoomStamp = performance.now(), this.radiusGoal = THREE.MathUtils.clamp(this.radiusGoal * A, this.minR, this.maxR) } pan(A, i) { const E = 2 * Math.tan(THREE.MathUtils.degToRad(.5 * this.camera.fov)) * this.sph.radius / innerHeight;
    this._right.setFromMatrixColumn(this.camera.matrix, 0), this._up.setFromMatrixColumn(this.camera.matrix, 1), this.panOffset.addScaledVector(this._right, -A * E).addScaledVector(this._up, i * E) } follow(A, i) { this.followFn = A, this.minR = i, this.panOffset.set(0, 0, 0), this.radiusGoal = THREE.MathUtils.clamp(this.radiusGoal, this.minR, this.maxR) } tick(A) { this.followFn && this.goal.copy(this.followFn()).add(this.panOffset), this.target.lerp(this.goal, 1 - Math.pow(.0018, A)), this.sph.theta += this.vel.theta, this.sph.phi += this.vel.phi, this.vel.theta *= .9, this.vel.phi *= .9, this.sph.phi = THREE.MathUtils.clamp(this.sph.phi, .05, Math.PI - .05), this.sph.radius += (this.radiusGoal - this.sph.radius) * (1 - Math.pow(.004, A)), this.sph.radius = Math.max(this.sph.radius, this.minR), this.camera.position.setFromSpherical(this.sph).add(this.target), this.camera.lookAt(this.target) } }

export class lA { constructor() { this.focusBody = null, this.tr = null } _ease(A) { return A * A * A * (A * (6 * A - 15) + 10) } flyTo(A, i, E) { this.tr = { from: this.focusBody, to: A, t: 0, dur: window.REDUCED ? .5 : 2.2, stamp: performance.now(), lnR0: Math.log(Math.max(E.sph.radius, 1e-6)), lnR1: Math.log(Math.max(i, 1e-6)) }, this.focusBody = A } cancel() { this.tr = null } focusF() { const A = A => A ? { x: A.log.x, y: A.log.y || 0, z: A.log.z } : { x: 0, y: 0, z: 0 }; if (this.tr) { const i = this._ease(this.tr.t),
        E = A(this.tr.from),
        M = A(this.tr.to); return { x: E.x + (M.x - E.x) * i, y: E.y + (M.y - E.y) * i, z: E.z + (M.z - E.z) * i } } return A(this.focusBody) } tick(A, i, E) { if (!this.tr) return void(52 !== E.fov && (E.fov = 52, E.updateProjectionMatrix()));
    this.tr.t = Math.min(1, this.tr.t + A / this.tr.dur); const M = this._ease(this.tr.t);
    i.userZoomStamp < this.tr.stamp && (i.radiusGoal = Math.exp(this.tr.lnR0 + (this.tr.lnR1 - this.tr.lnR0) * M)), E.fov = window.REDUCED ? 52 : 52 + 8 * Math.sin(Math.PI * M), E.updateProjectionMatrix(), this.tr.t >= 1 && (this.tr = null, E.fov = 52, E.updateProjectionMatrix()) } }
