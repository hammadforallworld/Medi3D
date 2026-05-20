import * as THREE from 'three';

export class BrainModel {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'brain';
    
    this.params = {
      synapseSpeed: 1.0,
      pathwayDensity: 0.6,
      particlesEnabled: true
    };
    
    this.nodes = [];
    this.linesGroup = null;
    this.particlesGroup = null;
    
    this.actionPotentials = [];
    this.burstTime = 0;
    this.isBursting = false;
    
    this.init();
  }
  
  init() {
    this.linesGroup = new THREE.Group();
    this.particlesGroup = new THREE.Group();
    this.group.add(this.linesGroup);
    this.group.add(this.particlesGroup);
    
    this.generateNetwork();
    this.setupLobeButtons();
  }
  
  generateNetwork() {
    // Clear existing
    while (this.linesGroup.children.length > 0) this.linesGroup.remove(this.linesGroup.children[0]);
    
    // Define lobe centers and parameters
    // Format: { name, side: 'left'|'right'|'center', pos: Vector3, count: number, id, desc }
    const lobes = [
      { id: 'frontal_l', name: 'Left Frontal Lobe', pos: new THREE.Vector3(-0.9, 1.2, 1.4), count: 18, color: 0x06b6d4, desc: 'Controls executive function, decision-making, planning, problem-solving, and voluntary muscle movement.' },
      { id: 'frontal_r', name: 'Right Frontal Lobe', pos: new THREE.Vector3(0.9, 1.2, 1.4), count: 18, color: 0x06b6d4, desc: 'Controls executive function, decision-making, planning, problem-solving, and voluntary muscle movement.' },
      
      { id: 'parietal_l', name: 'Left Parietal Lobe', pos: new THREE.Vector3(-0.8, 1.6, -0.4), count: 15, color: 0xa855f7, desc: 'Processes sensory information such as touch, temperature, pressure, pain, and spatial awareness.' },
      { id: 'parietal_r', name: 'Right Parietal Lobe', pos: new THREE.Vector3(0.8, 1.6, -0.4), count: 15, color: 0xa855f7, desc: 'Processes sensory information such as touch, temperature, pressure, pain, and spatial awareness.' },
      
      { id: 'temporal_l', name: 'Left Temporal Lobe', pos: new THREE.Vector3(-1.4, -0.1, 0.4), count: 14, color: 0x14b8a6, desc: 'Responsible for processing auditory information, language comprehension, memory encoding, and emotion.' },
      { id: 'temporal_r', name: 'Right Temporal Lobe', pos: new THREE.Vector3(1.4, -0.1, 0.4), count: 14, color: 0x14b8a6, desc: 'Responsible for processing auditory information, language comprehension, memory encoding, and emotion.' },
      
      { id: 'occipital_l', name: 'Left Occipital Lobe', pos: new THREE.Vector3(-0.7, 0.6, -1.8), count: 12, color: 0xec4899, desc: 'The primary visual processing center of the brain, analyzing color, shape, motion, and spatial coordinates.' },
      { id: 'occipital_r', name: 'Right Occipital Lobe', pos: new THREE.Vector3(0.7, 0.6, -1.8), count: 12, color: 0xec4899, desc: 'The primary visual processing center of the brain, analyzing color, shape, motion, and spatial coordinates.' },
      
      { id: 'cerebellum_l', name: 'Left Cerebellum', pos: new THREE.Vector3(-0.8, -1.2, -1.2), count: 12, color: 0x3b82f6, desc: 'Coordinates voluntary movement, posture, balance, motor learning, and cognitive temporal sequencing.' },
      { id: 'cerebellum_r', name: 'Right Cerebellum', pos: new THREE.Vector3(0.8, -1.2, -1.2), count: 12, color: 0x3b82f6, desc: 'Coordinates voluntary movement, posture, balance, motor learning, and cognitive temporal sequencing.' },
      
      { id: 'stem', name: 'Brain Stem', pos: new THREE.Vector3(0, -2.0, -0.4), count: 10, color: 0x64748b, desc: 'Connects the brain to the spinal cord. Regulates autonomic functions: breathing, heart rate, and sleep cycles.' }
    ];
    
    this.nodes = [];
    
    // Generate nodes inside each lobe using a random dispersion
    lobes.forEach(lobe => {
      const radius = lobe.id === 'stem' ? 0.4 : 1.1;
      for (let i = 0; i < lobe.count; i++) {
        // Distribute points in sphere/cylinder
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const r = Math.cbrt(Math.random()) * radius;
        
        const dx = r * Math.sin(phi) * Math.cos(theta);
        const dy = r * Math.sin(phi) * Math.sin(theta) * (lobe.id === 'stem' ? 2.0 : 0.85); // Stretch stem vertically
        const dz = r * Math.cos(phi);
        
        const nodePos = new THREE.Vector3()
          .copy(lobe.pos)
          .add(new THREE.Vector3(dx, dy, dz));
          
        this.nodes.push({
          pos: nodePos,
          color: lobe.color,
          lobeId: lobe.id,
          name: lobe.name,
          desc: lobe.desc
        });
      }
    });
    
    // Render Node points
    const nodesGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(this.nodes.length * 3);
    const colors = new Float32Array(this.nodes.length * 3);
    
    this.nodes.forEach((node, i) => {
      positions[i * 3] = node.pos.x;
      positions[i * 3 + 1] = node.pos.y;
      positions[i * 3 + 2] = node.pos.z;
      
      const c = new THREE.Color(node.color);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    });
    
    nodesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    nodesGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    // Glowing point texture
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.3, 'rgba(255, 255, 255, 0.7)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 16);
    const nodeTexture = new THREE.CanvasTexture(canvas);
    
    const nodesMaterial = new THREE.PointsMaterial({
      size: 0.16,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: nodeTexture
    });
    
    const nodePoints = new THREE.Points(nodesGeo, nodesMaterial);
    this.linesGroup.add(nodePoints);
    
    // Calculate pathways (lines between nodes) based on proximity
    const linePositions = [];
    const lineColors = [];
    const maxDist = 1.4; // Max distance for synaptic connection
    
    this.connections = [];
    
    for (let i = 0; i < this.nodes.length; i++) {
      for (let j = i + 1; j < this.nodes.length; j++) {
        const n1 = this.nodes[i];
        const n2 = this.nodes[j];
        const dist = n1.pos.distanceTo(n2.pos);
        
        // Connect if close enough, and apply density chance
        if (dist < maxDist && Math.random() < this.params.pathwayDensity) {
          linePositions.push(n1.pos.x, n1.pos.y, n1.pos.z);
          linePositions.push(n2.pos.x, n2.pos.y, n2.pos.z);
          
          const c1 = new THREE.Color(n1.color);
          const c2 = new THREE.Color(n2.color);
          lineColors.push(c1.r, c1.g, c1.b);
          lineColors.push(c2.r, c2.g, c2.b);
          
          // Save valid connection path for action potentials
          this.connections.push({
            start: n1.pos,
            end: n2.pos,
            color: n1.color
          });
        }
      }
    }
    
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));
    
    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending
    });
    
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    this.linesGroup.add(lines);
    
    // Spawn initial action potentials
    this.spawnActionPotentials(60);
  }
  
  setupLobeButtons() {
    // To support clicking/raycasting different lobes, we add larger transparent physical spheres
    // as targets at the center of each main lobe category.
    const targets = [
      { id: 'frontal', name: 'Frontal Lobe', pos: new THREE.Vector3(0, 1.2, 1.4), radius: 1.6, category: 'Neurology', desc: 'The Frontal Lobe is the brain’s chief executive. It controls reasoning, emotional expression, movement, and higher level cognitive processes.' },
      { id: 'parietal', name: 'Parietal Lobe', pos: new THREE.Vector3(0, 1.6, -0.4), radius: 1.5, category: 'Neurology', desc: 'The Parietal Lobe processes sensory information including touch, spatial coordination, taste, and temperature.' },
      { id: 'temporal', name: 'Temporal Lobe', pos: new THREE.Vector3(0, -0.1, 0.4), radius: 1.8, category: 'Neurology', desc: 'The Temporal Lobe contains the auditory cortex and is crucial for organizing sound, understanding spoken language, and memory formation.' },
      { id: 'occipital', name: 'Occipital Lobe', pos: new THREE.Vector3(0, 0.6, -1.8), radius: 1.4, category: 'Neurology', desc: 'The Occipital Lobe is the visual processing center, interpreting visual signals like shape, light, color, and movement.' },
      { id: 'cerebellum', name: 'Cerebellum', pos: new THREE.Vector3(0, -1.2, -1.2), radius: 1.4, category: 'Neurology', desc: 'The Cerebellum handles motor coordination, precision, timing, balance, and fine motor skills.' }
    ];
    
    const hitMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.0, // Invisible but clickable!
      wireframe: false
    });
    
    targets.forEach(t => {
      const geo = new THREE.SphereGeometry(t.radius, 16, 16);
      const mesh = new THREE.Mesh(geo, hitMat);
      mesh.position.copy(t.pos);
      mesh.userData = {
        id: t.id,
        name: t.name,
        category: t.category,
        desc: t.desc
      };
      this.group.add(mesh);
    });
  }
  
  spawnActionPotentials(count) {
    if (this.connections.length === 0) return;
    
    for (let i = 0; i < count; i++) {
      const conn = this.connections[Math.floor(Math.random() * this.connections.length)];
      this.actionPotentials.push({
        start: conn.start,
        end: conn.end,
        color: conn.color,
        progress: Math.random(), // Random start progress
        speed: 0.01 + Math.random() * 0.015
      });
    }
  }
  
  triggerBurst() {
    this.isBursting = true;
    this.burstTime = performance.now();
    // Spawn 150 fast pulses
    for (let i = 0; i < 150; i++) {
      const conn = this.connections[Math.floor(Math.random() * this.connections.length)];
      this.actionPotentials.push({
        start: conn.start,
        end: conn.end,
        color: 0xffffff, // White flash!
        progress: 0.0,
        speed: 0.03 + Math.random() * 0.03
      });
    }
  }
  
  setDensity(val) {
    this.params.pathwayDensity = val;
    this.generateNetwork();
  }
  
  update(time) {
    // Rotate slowly
    this.group.rotation.y = time * 0.25;
    
    // Clear finished pulses
    this.actionPotentials = this.actionPotentials.filter(p => p.progress <= 1.0);
    
    // If running low on normal pulses, spawn more
    if (this.actionPotentials.length < 50) {
      this.spawnActionPotentials(10);
    }
    
    // Update pulse positions
    while (this.particlesGroup.children.length > 0) {
      this.particlesGroup.remove(this.particlesGroup.children[0]);
    }
    
    if (this.params.particlesEnabled && this.actionPotentials.length > 0) {
      const positions = [];
      const colors = [];
      
      const speedMult = this.params.synapseSpeed;
      
      this.actionPotentials.forEach(p => {
        p.progress += p.speed * speedMult;
        
        if (p.progress <= 1.0) {
          // Linear interpolation between start and end
          const currentPos = new THREE.Vector3().lerpVectors(p.start, p.end, p.progress);
          positions.push(currentPos.x, currentPos.y, currentPos.z);
          
          const col = new THREE.Color(p.color);
          colors.push(col.r, col.g, col.b);
        }
      });
      
      if (positions.length > 0) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        
        // Sparkle canvas texture
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.4, 'rgba(255, 255, 255, 0.9)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 16, 16);
        const sparkTexture = new THREE.CanvasTexture(canvas);
        
        const material = new THREE.PointsMaterial({
          size: 0.15,
          vertexColors: true,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          map: sparkTexture
        });
        
        const pointsObj = new THREE.Points(geometry, material);
        this.particlesGroup.add(pointsObj);
      }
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
