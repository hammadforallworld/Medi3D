import * as THREE from 'three';

export class HeartModel {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'heart';
    
    this.params = {
      bpm: 72,
      particlesEnabled: true,
      systoleRatio: 0.25
    };
    
    this.ventricleMesh = null;
    this.atriumMesh = null;
    this.aortaMesh = null;
    this.pulmonaryMesh = null;
    
    this.particleSystems = [];
    this.flowPaths = [];
    
    this.init();
  }
  
  init() {
    // Create materials with premium glowing look (MeshPhysicalMaterial for glassmorphism)
    const redHeartMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x991b1b,
      emissive: 0x450a0a,
      roughness: 0.15,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      transmission: 0.65,
      thickness: 2.0,
      ior: 1.5,
      transparent: true,
      opacity: 0.9
    });
    
    const blueHeartMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x1e3a8a,
      emissive: 0x172554,
      roughness: 0.15,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      transmission: 0.65,
      thickness: 2.0,
      ior: 1.5,
      transparent: true,
      opacity: 0.9
    });
    
    const aortaMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      emissive: 0x4c0519,
      roughness: 0.2,
      metalness: 0.2,
      transmission: 0.5,
      thickness: 1.0,
      transparent: true
    });
    
    const pulmonaryMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      emissive: 0x1e3a8a,
      roughness: 0.2,
      metalness: 0.2,
      transmission: 0.5,
      thickness: 1.0,
      transparent: true
    });
    
    // 1. Ventricles (Main Body)
    // Deforming a sphere to make it look like ventricles (tapered at the bottom)
    const ventricleGeo = new THREE.SphereGeometry(2.0, 32, 32);
    const pos = ventricleGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      
      // Taper the bottom (negative y)
      if (y < 0) {
        const factor = (y + 2.0) / 2.0; // 0 at bottom, 1 at middle
        x *= (0.3 + 0.7 * factor);
        z *= (0.3 + 0.7 * factor);
      }
      
      // Slightly flatten the back (negative z)
      if (z < 0) {
        z *= 0.85;
      }
      
      pos.setXYZ(i, x, y - 0.2, z);
    }
    ventricleGeo.computeVertexNormals();
    
    this.ventricleMesh = new THREE.Mesh(ventricleGeo, redHeartMaterial);
    this.ventricleMesh.position.set(0, 0, 0);
    this.ventricleMesh.userData = {
      id: 'ventricle',
      name: 'Left Ventricle',
      category: 'Cardiovascular',
      desc: 'The strongest chamber of the heart. It contracts forcefully to pump oxygen-rich blood out to the entire body via the aorta.'
    };
    this.group.add(this.ventricleMesh);
    
    // 2. Right Atrium (smaller bulb on the upper left from camera view, patient's right)
    const atriumGeo = new THREE.SphereGeometry(1.0, 24, 24);
    this.atriumMesh = new THREE.Mesh(atriumGeo, blueHeartMaterial);
    this.atriumMesh.position.set(-1.2, 1.4, -0.2);
    this.atriumMesh.userData = {
      id: 'atrium',
      name: 'Right Atrium',
      category: 'Cardiovascular',
      desc: 'Receives deoxygenated blood returning from the upper and lower body via the vena cava, and directs it to the right ventricle.'
    };
    this.group.add(this.atriumMesh);
    
    // 3. Aorta (Arch curving over the top)
    // Define curve for Aorta
    const aortaPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.3, 0.8, 0),
      new THREE.Vector3(0.5, 2.3, -0.2),
      new THREE.Vector3(-0.2, 2.7, -0.5),
      new THREE.Vector3(-1.0, 2.2, -0.7),
      new THREE.Vector3(-1.2, 0.5, -0.8)
    ]);
    const aortaGeo = new THREE.TubeGeometry(aortaPath, 40, 0.45, 16, false);
    this.aortaMesh = new THREE.Mesh(aortaGeo, aortaMaterial);
    this.aortaMesh.userData = {
      id: 'aorta',
      name: 'Aortic Arch',
      category: 'Cardiovascular',
      desc: 'The main segment of the aorta that loops over the heart, branching into smaller arteries supplying oxygenated blood to the upper body.'
    };
    this.group.add(this.aortaMesh);
    
    // 4. Pulmonary Artery (crosses in front of Aorta)
    const pulmonaryPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.3, 0.6, 0.5),
      new THREE.Vector3(-0.1, 1.8, 0.4),
      new THREE.Vector3(0.8, 2.1, 0.1),
      new THREE.Vector3(1.4, 2.0, -0.3)
    ]);
    const pulmonaryGeo = new THREE.TubeGeometry(pulmonaryPath, 30, 0.38, 16, false);
    this.pulmonaryMesh = new THREE.Mesh(pulmonaryGeo, pulmonaryMaterial);
    this.pulmonaryMesh.userData = {
      id: 'pulmonary',
      name: 'Pulmonary Trunk',
      category: 'Cardiovascular',
      desc: 'Carries deoxygenated blood from the right ventricle to the lungs, where it releases carbon dioxide and absorbs fresh oxygen.'
    };
    this.group.add(this.pulmonaryMesh);
    
    // 5. Vena Cava (Top and Bottom cylinders feeding Right Atrium)
    const superiorVenaPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.2, 1.4, -0.2),
      new THREE.Vector3(-1.3, 3.0, -0.3)
    ]);
    const superiorVenaGeo = new THREE.TubeGeometry(superiorVenaPath, 10, 0.3, 12, false);
    const superiorVena = new THREE.Mesh(superiorVenaGeo, blueHeartMaterial);
    superiorVena.userData = this.atriumMesh.userData; // Group with atrium for clicking
    this.group.add(superiorVena);
    
    // Setup flow paths for blood particles
    this.flowPaths.push({
      path: aortaPath,
      color: 0xef4444, // Red
      speed: 0.7,
      particleCount: 15,
      size: 0.08
    });
    this.flowPaths.push({
      path: pulmonaryPath,
      color: 0x3b82f6, // Blue
      speed: 0.6,
      particleCount: 12,
      size: 0.08
    });
    
    this.setupParticles();
  }
  
  setupParticles() {
    // Clear old systems
    this.particleSystems.forEach(sys => this.group.remove(sys.points));
    this.particleSystems = [];
    
    if (!this.params.particlesEnabled) return;
    
    // For each flow path, create a particle system
    this.flowPaths.forEach(flow => {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(flow.particleCount * 3);
      
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      
      // Simple circular canvas texture for glowing particles
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext('2d');
      const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.3, 'rgba(255,255,255,0.8)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 16, 16);
      
      const texture = new THREE.CanvasTexture(canvas);
      
      const material = new THREE.PointsMaterial({
        color: flow.color,
        size: flow.size,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        map: texture
      });
      
      const points = new THREE.Points(geometry, material);
      this.group.add(points);
      
      // Keep track of offsets (time along curve)
      const offsets = [];
      for (let i = 0; i < flow.particleCount; i++) {
        offsets.push(i / flow.particleCount);
      }
      
      this.particleSystems.push({
        points,
        offsets,
        flow
      });
    });
  }
  
  update(time) {
    const bpm = this.params.bpm;
    // Calculate realistic double-beat scaling
    const beat = (time * bpm / 60) % 1.0;
    let pulse = 0;
    
    if (beat < 0.15) {
      // Atrium contraction
      pulse = Math.sin((beat / 0.15) * Math.PI) * 0.03;
      this.atriumMesh.scale.set(1.0 - pulse * 1.5, 1.0 - pulse * 1.5, 1.0 - pulse * 1.5);
    } else {
      this.atriumMesh.scale.set(1, 1, 1);
    }
    
    if (beat >= 0.2 && beat < 0.4) {
      // Ventricle contraction (Systole)
      const t = (beat - 0.2) / 0.2;
      pulse = Math.sin(t * Math.PI) * this.params.systoleRatio;
      
      // Deform and squeeze ventricles
      this.ventricleMesh.scale.set(1.0 - pulse, 1.0 + pulse * 0.3, 1.0 - pulse);
    } else if (beat >= 0.45 && beat < 0.65) {
      // Ventricle recoil/fill (Diastole)
      const t = (beat - 0.45) / 0.2;
      pulse = Math.sin(t * Math.PI) * 0.08;
      this.ventricleMesh.scale.set(1.0 + pulse, 1.0 - pulse * 0.2, 1.0 + pulse);
    } else {
      this.ventricleMesh.scale.set(1, 1, 1);
    }
    
    // Animate particles along curves
    this.particleSystems.forEach(sys => {
      const positions = sys.points.geometry.attributes.position.array;
      const count = sys.flow.particleCount;
      
      for (let i = 0; i < count; i++) {
        // Move offsets
        sys.offsets[i] += 0.005 * sys.flow.speed * (bpm / 72);
        if (sys.offsets[i] > 1.0) sys.offsets[i] = 0;
        
        // Get position on spline path
        const pt = sys.flow.path.getPointAt(sys.offsets[i]);
        
        positions[i * 3] = pt.x;
        positions[i * 3 + 1] = pt.y;
        positions[i * 3 + 2] = pt.z;
      }
      
      sys.points.geometry.attributes.position.needsUpdate = true;
    });
    
    // Idle floating rotation of the whole group
    this.group.rotation.y = Math.sin(time * 0.3) * 0.05;
    this.group.rotation.x = Math.cos(time * 0.2) * 0.03;
  }
  
  dispose() {
    this.group.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }
}
