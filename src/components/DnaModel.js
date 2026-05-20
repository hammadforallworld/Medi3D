import * as THREE from 'three';

export class DnaModel {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'dna';
    
    this.params = {
      twist: 1.5,
      mutationRate: 0.0,
      particlesEnabled: true
    };
    
    this.backbone1 = null;
    this.backbone2 = null;
    this.rungsGroup = new THREE.Group();
    this.particles = null;
    
    this.init();
  }
  
  init() {
    this.group.add(this.rungsGroup);
    this.buildHelix();
    this.setupParticles();
  }
  
  buildHelix() {
    // Clear old elements in rungsGroup if any
    while (this.rungsGroup.children.length > 0) {
      const child = this.rungsGroup.children[0];
      this.rungsGroup.remove(child);
    }
    if (this.backbone1) this.group.remove(this.backbone1);
    if (this.backbone2) this.group.remove(this.backbone2);
    
    const numPoints = 60;
    const height = 8;
    const radius = 1.6;
    const turns = 3; // Number of full twists
    
    const curvePoints1 = [];
    const curvePoints2 = [];
    
    // Base Pair Materials (glowing glass physical materials)
    const materials = {
      adenine: new THREE.MeshPhysicalMaterial({ color: 0x06b6d4, emissive: 0x083344, roughness: 0.1, transmission: 0.5, thickness: 0.5 }), // Cyan
      thymine: new THREE.MeshPhysicalMaterial({ color: 0xa855f7, emissive: 0x3b0764, roughness: 0.1, transmission: 0.5, thickness: 0.5 }),  // Purple
      guanine: new THREE.MeshPhysicalMaterial({ color: 0xec4899, emissive: 0x500724, roughness: 0.1, transmission: 0.5, thickness: 0.5 }),  // Pink
      cytosine: new THREE.MeshPhysicalMaterial({ color: 0x14b8a6, emissive: 0x042f2e, roughness: 0.1, transmission: 0.5, thickness: 0.5 }), // Teal
      backbone: new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, emissive: 0x1e293b, metalness: 0.8, roughness: 0.2, transmission: 0.3 })   // Metallic White
    };
    
    // Generate backbone paths
    for (let i = 0; i <= numPoints; i++) {
      const t = i / numPoints;
      const angle = t * Math.PI * 2 * turns * this.params.twist;
      
      const y = (t - 0.5) * height;
      const x1 = Math.sin(angle) * radius;
      const z1 = Math.cos(angle) * radius;
      
      const x2 = Math.sin(angle + Math.PI) * radius;
      const z2 = Math.cos(angle + Math.PI) * radius;
      
      curvePoints1.push(new THREE.Vector3(x1, y, z1));
      curvePoints2.push(new THREE.Vector3(x2, y, z2));
      
      // Every few points, add a connector rung (base pair)
      if (i > 0 && i < numPoints && i % 2 === 0) {
        const rungGroup = new THREE.Group();
        rungGroup.position.set(0, y, 0);
        
        // Pick base pair pairing (A-T or C-G)
        const pairType = Math.random() > 0.5 ? 'AT' : 'CG';
        let matLeft, matRight, labelLeft, labelRight;
        
        if (pairType === 'AT') {
          if (Math.random() > 0.5) {
            matLeft = materials.adenine; labelLeft = 'Adenine';
            matRight = materials.thymine; labelRight = 'Thymine';
          } else {
            matLeft = materials.thymine; labelLeft = 'Thymine';
            matRight = materials.adenine; labelRight = 'Adenine';
          }
        } else {
          if (Math.random() > 0.5) {
            matLeft = materials.cytosine; labelLeft = 'Cytosine';
            matRight = materials.guanine; labelRight = 'Guanine';
          } else {
            matLeft = materials.guanine; labelLeft = 'Guanine';
            matRight = materials.cytosine; labelRight = 'Cytosine';
          }
        }
        
        // Nucleotide Left Sphere
        const sphereGeo = new THREE.SphereGeometry(0.2, 16, 16);
        const sphereL = new THREE.Mesh(sphereGeo, matLeft);
        sphereL.position.set(x1, 0, z1);
        sphereL.userData = {
          id: labelLeft.toLowerCase(),
          name: labelLeft,
          category: 'Genetics',
          desc: `${labelLeft} is one of the four nitrogenous bases in DNA. In the double helix, it always binds specifically with ${pairType === 'AT' ? 'Thymine' : 'Cytosine'} via hydrogen bonds.`
        };
        rungGroup.add(sphereL);
        
        // Nucleotide Right Sphere
        const sphereR = new THREE.Mesh(sphereGeo, matRight);
        sphereR.position.set(x2, 0, z2);
        sphereR.userData = {
          id: labelRight.toLowerCase(),
          name: labelRight,
          category: 'Genetics',
          desc: `${labelRight} is one of the four nitrogenous bases in DNA. In the double helix, it always binds specifically with ${pairType === 'AT' ? 'Adenine' : 'Guanine'} via hydrogen bonds.`
        };
        rungGroup.add(sphereR);
        
        // Connecting rod
        // We'll create a cylinder pointing between them
        const dist = new THREE.Vector3(x1, 0, z1).distanceTo(new THREE.Vector3(x2, 0, z2));
        const rodGeo = new THREE.CylinderGeometry(0.04, 0.04, dist - 0.2, 8);
        rodGeo.rotateZ(Math.PI / 2); // Rotate horizontal
        
        // Position rod between endpoints
        const rod = new THREE.Mesh(rodGeo, new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.6 }));
        
        // Rotate rod around Y to align with the spheres
        const angleY = angle;
        rod.rotation.y = -angleY;
        
        rod.userData = {
          id: 'basepair',
          name: `${labelLeft}-${labelRight} Base Pair`,
          category: 'Genetics',
          desc: `A hydrogen-bonded pairing between ${labelLeft} and ${labelRight}. These nucleotide base pairs form the rungs of the DNA ladder, encoding genetic instructions.`
        };
        rungGroup.add(rod);
        
        this.rungsGroup.add(rungGroup);
      }
    }
    
    // Create tube meshes for backbones
    const backboneCurve1 = new THREE.CatmullRomCurve3(curvePoints1);
    const backboneCurve2 = new THREE.CatmullRomCurve3(curvePoints2);
    
    const backboneGeo1 = new THREE.TubeGeometry(backboneCurve1, 80, 0.12, 12, false);
    const backboneGeo2 = new THREE.TubeGeometry(backboneCurve2, 80, 0.12, 12, false);
    
    this.backbone1 = new THREE.Mesh(backboneGeo1, materials.backbone);
    this.backbone2 = new THREE.Mesh(backboneGeo2, materials.backbone);
    
    const backboneUserData = {
      id: 'backbone',
      name: 'Phosphate-Sugar Backbone',
      category: 'Genetics',
      desc: 'The structural framework of DNA, consisting of alternating sugar (deoxyribose) and phosphate groups. It runs in opposite directions on the two strands.'
    };
    
    this.backbone1.userData = backboneUserData;
    this.backbone2.userData = backboneUserData;
    
    this.group.add(this.backbone1);
    this.group.add(this.backbone2);
  }
  
  setupParticles() {
    if (this.particles) this.group.remove(this.particles);
    if (!this.params.particlesEnabled) return;
    
    // Floating hydrogen bonding particles inside the double helix
    const particleCount = 200;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    
    for (let i = 0; i < particleCount; i++) {
      // Random coordinates inside a bounding cylinder of the DNA
      const u = Math.random();
      const angle = u * Math.PI * 2 * 3; // Match general spiral length
      const radius = Math.random() * 1.5; // Inside helix
      
      const x = Math.sin(angle) * radius;
      const y = (u - 0.5) * 8.0;
      const z = Math.cos(angle) * radius;
      
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      
      // Color: cyan or purple gradient
      const r = Math.random();
      if (r > 0.5) {
        colors[i * 3] = 0.02; // R
        colors[i * 3 + 1] = 0.71; // G
        colors[i * 3 + 2] = 0.83; // B (cyan)
      } else {
        colors[i * 3] = 0.65; // R
        colors[i * 3 + 1] = 0.33; // G
        colors[i * 3 + 2] = 0.95; // B (purple)
      }
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    // Particle texture
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.3, 'rgba(255,255,255,0.7)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 16, 16);
    
    const texture = new THREE.CanvasTexture(canvas);
    
    const material = new THREE.PointsMaterial({
      size: 0.07,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: texture
    });
    
    this.particles = new THREE.Points(geometry, material);
    this.group.add(this.particles);
  }
  
  setTwist(val) {
    this.params.twist = val;
    this.buildHelix();
  }
  
  setMutationRate(val) {
    this.params.mutationRate = val;
    // We can deform the helix positions based on mutation rate!
    // Let's iterate over children and add a wobble offset
    this.rungsGroup.children.forEach((rung, index) => {
      const offset = Math.sin(index + val * 10) * val * 0.02;
      rung.position.x = offset;
      rung.position.z = Math.cos(index + val * 10) * val * 0.02;
      
      // Adjust scales of child spheres to look mutated
      rung.children.forEach(mesh => {
        if (mesh instanceof THREE.Mesh && mesh.geometry.type === 'SphereGeometry') {
          const scale = 1.0 + (Math.random() - 0.5) * val * 0.8;
          mesh.scale.set(scale, scale, scale);
        }
      });
    });
  }
  
  update(time) {
    // Rhythmic rotation
    this.group.rotation.y = time * 0.4;
    
    // Slow wave oscillation along backbones
    if (this.backbone1 && this.backbone2) {
      const scaleBase = 1.0 + Math.sin(time * 2.0) * 0.02;
      this.backbone1.scale.set(scaleBase, 1, scaleBase);
      this.backbone2.scale.set(scaleBase, 1, scaleBase);
    }
    
    // Move particles
    if (this.particles) {
      const positions = this.particles.geometry.attributes.position.array;
      const count = positions.length / 3;
      
      for (let i = 0; i < count; i++) {
        // Spiral motion upwards
        positions[i * 3 + 1] += 0.015; // move Y up
        
        // Spiral coordinates update
        const radius = Math.sqrt(positions[i * 3] * positions[i * 3] + positions[i * 3 + 2] * positions[i * 3 + 2]);
        let angle = Math.atan2(positions[i * 3 + 2], positions[i * 3]);
        
        angle += 0.01; // rotate around Y
        
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 2] = Math.sin(angle) * radius;
        
        // Reset if goes off top
        if (positions[i * 3 + 1] > 4.0) {
          positions[i * 3 + 1] = -4.0;
        }
      }
      this.particles.geometry.attributes.position.needsUpdate = true;
    }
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
