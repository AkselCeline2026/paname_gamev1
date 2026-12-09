import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { disposeObject3D, markShared } from '../three/disposeUtils';

describe('disposeUtils', () => {
  it('disposes unique geometries, materials, and textures while preserving shared assets', () => {
    const scene = new THREE.Scene();
    const vehicleGroup = new THREE.Group();

    const sharedGeo = markShared(new THREE.BoxGeometry(1, 1, 1));
    const sharedMat = markShared(new THREE.MeshStandardMaterial({ color: 0x111111 }));
    const uniqueGeo = new THREE.BoxGeometry(2, 1, 4);
    const uniqueTex = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1);
    const uniqueMat = new THREE.MeshStandardMaterial({ map: uniqueTex });

    const sharedGeoSpy = vi.spyOn(sharedGeo, 'dispose');
    const sharedMatSpy = vi.spyOn(sharedMat, 'dispose');
    const uniqueGeoSpy = vi.spyOn(uniqueGeo, 'dispose');
    const uniqueMatSpy = vi.spyOn(uniqueMat, 'dispose');
    const uniqueTexSpy = vi.spyOn(uniqueTex, 'dispose');

    vehicleGroup.add(new THREE.Mesh(sharedGeo, sharedMat));
    vehicleGroup.add(new THREE.Mesh(uniqueGeo, uniqueMat));
    // Add second mesh reusing uniqueGeo to verify deduplication
    vehicleGroup.add(new THREE.Mesh(uniqueGeo, uniqueMat));
    scene.add(vehicleGroup);

    const stats = disposeObject3D(vehicleGroup, false);

    expect(scene.children).toHaveLength(0);
    expect(stats).toEqual({
      disposedGeometries: 1,
      disposedMaterials: 1,
      disposedTextures: 1,
    });
    expect(sharedGeoSpy).not.toHaveBeenCalled();
    expect(sharedMatSpy).not.toHaveBeenCalled();
    expect(uniqueGeoSpy).toHaveBeenCalledTimes(1);
    expect(uniqueMatSpy).toHaveBeenCalledTimes(1);
    expect(uniqueTexSpy).toHaveBeenCalledTimes(1);
  });

  it('disposes shared assets as well when includeShared is true', () => {
    const scene = new THREE.Scene();
    const sharedGeo = markShared(new THREE.BoxGeometry(1, 1, 1));
    const sharedMat = markShared(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const geoSpy = vi.spyOn(sharedGeo, 'dispose');
    const matSpy = vi.spyOn(sharedMat, 'dispose');

    scene.add(new THREE.Mesh(sharedGeo, sharedMat));

    const stats = disposeObject3D(scene, true);
    expect(stats.disposedGeometries).toBe(1);
    expect(stats.disposedMaterials).toBe(1);
    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
  });
});
