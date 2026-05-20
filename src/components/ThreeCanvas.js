import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class ThreeCanvas {
  constructor(containerId, onModelClick) {
    this.container = document.getElementById(containerId);
    this.onModelClick = onModelClick;
    
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;
    
    this.activeModel = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    
    this.gridHelper = null;
    this.ambientLight = null;
    this.pointLights = [];
    
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    
    this.init();
  }
  
  init() {
    // Scene
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030712, 0.015);
    
    // Camera
    this.camera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.1, 100);
    this.camera.position.set(0, 0, 15);
    
    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.container.appendChild(this.renderer.domElement);
    
    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 35;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.8; // Default speed
    
    // Lighting
    this.setupLighting();
    
    // Helper Grid
    this.gridHelper = new THREE.GridHelper(30, 30, 0x06b6d4, 0x111827);
    this.gridHelper.position.y = -6;
    this.gridHelper.material.opacity = 0.15;
    this.gridHelper.material.transparent = true;
    this.gridHelper.visible = false;
    this.scene.add(this.gridHelper);
    
    // Event Listeners
    window.addEventListener('resize', this.onResize.bind(this));
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown.bind(this));
    
    // Start Animation Loop
    this.animate();
  }
  
  setupLighting() {
    // Ambient Light
    this.ambientLight = new THREE.AmbientLight(0x0e172a, 1.5);
    this.scene.add(this.ambientLight);
    
    // Main Key Light
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(5, 10, 7);
    this.scene.add(keyLight);
    
    // Cyan Neon Fill Light
    const cyanLight = new THREE.PointLight(0x06b6d4, 4.0, 30);
    cyanLight.position.set(-6, 3, 5);
    this.scene.add(cyanLight);
    this.pointLights.push(cyanLight);
    
    // Purple Neon Back Light
    const purpleLight = new THREE.PointLight(0xa855f7, 5.5, 30);
    purpleLight.position.set(6, -3, -5);
    this.scene.add(purpleLight);
    this.pointLights.push(purpleLight);
    
    // Pink Neon Rim Light
    const pinkLight = new THREE.PointLight(0xec4899, 4.0, 20);
    pinkLight.position.set(0, 8, -3);
    this.scene.add(pinkLight);
    this.pointLights.push(pinkLight);
  }
  
  setModel(model) {
    if (this.activeModel) {
      this.scene.remove(this.activeModel.group);
      if (this.activeModel.dispose) {
        this.activeModel.dispose();
      }
    }
    
    this.activeModel = model;
    this.scene.add(model.group);
    
    // Reset camera position gracefully
    this.resetCamera();
  }
  
  resetCamera() {
    // Smooth transition can be added, simple reset for now
    this.camera.position.set(0, 0, 15);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }
  
  toggleGrid() {
    this.gridHelper.visible = !this.gridHelper.visible;
    return this.gridHelper.visible;
  }
  
  setAutoRotation(speedPercent) {
    if (speedPercent === 0) {
      this.controls.autoRotate = false;
    } else {
      this.controls.autoRotate = true;
      this.controls.autoRotateSpeed = (speedPercent / 100) * 4.0;
    }
  }
  
  setGlowIntensity(intensityFactor) {
    // Adjust lights based on slider
    this.ambientLight.intensity = 1.5 * intensityFactor;
    this.pointLights.forEach(light => {
      if (light.color.getHex() === 0x06b6d4) light.intensity = 4.0 * intensityFactor;
      if (light.color.getHex() === 0xa855f7) light.intensity = 5.5 * intensityFactor;
      if (light.color.getHex() === 0xec4899) light.intensity = 4.0 * intensityFactor;
    });
  }
  
  onResize() {
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;
    
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    
    this.renderer.setSize(this.width, this.height);
  }
  
  onPointerDown(event) {
    // Calculate mouse position in normalized device coordinates (-1 to +1)
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / this.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / this.height) * 2 + 1;
    
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    if (this.activeModel && this.activeModel.group) {
      // Find all meshes to intersect
      const intersects = this.raycaster.intersectObjects(this.activeModel.group.children, true);
      
      if (intersects.length > 0) {
        // Find if the intersected object or its parent has user data
        let clickedObject = intersects[0].object;
        while (clickedObject && clickedObject !== this.activeModel.group) {
          if (clickedObject.userData && clickedObject.userData.id) {
            this.onModelClick(clickedObject.userData);
            break;
          }
          clickedObject = clickedObject.parent;
        }
      }
    }
  }
  
  animate() {
    requestAnimationFrame(this.animate.bind(this));
    
    const time = performance.now() * 0.001;
    
    // Update active model animations
    if (this.activeModel && this.activeModel.update) {
      this.activeModel.update(time);
    }
    
    // Update controls
    this.controls.update();
    
    // Render scene
    this.renderer.render(this.scene, this.camera);
  }
}
