import { ThreeCanvas } from './components/ThreeCanvas.js';
import { HeartModel } from './components/HeartModel.js';
import { DnaModel } from './components/DnaModel.js';
import { BrainModel } from './components/BrainModel.js';
import { AudioController } from './components/AudioController.js';

// Application State
const state = {
  activeModelId: 'heart',
  bpm: 72,
  rotationSpeed: 20,
  lightIntensity: 100,
  particlesEnabled: true,
  
  // DNA Specific
  dnaTwist: 15,
  dnaMutation: 0,
  
  // Brain Specific
  synapseSpeed: 100,
  neuralDensity: 60,
  
  // Grid
  gridVisible: false
};

// Instance references
let canvas = null;
let models = {};
let audio = null;
let ecgCanvas = null;
let ecgCtx = null;
let ecgHistory = Array(120).fill(40); // Baseline center

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
  setupLoader();
  setupCursor();
  setupAudio();
  setupWebGL();
  setupUI();
  setupECG();
});

// 1. Setup Loader Screen Animation
function setupLoader() {
  const progressBar = document.getElementById('progress-bar');
  const loadingStatus = document.getElementById('loading-status');
  const overlay = document.getElementById('loading-overlay');
  
  let progress = 0;
  const statusTexts = [
    'Initializing WebGL Engine...',
    'Building shader materials...',
    'Generating mathematical heart shapes...',
    'Synthesizing genomic double helices...',
    'Connecting synapses & neural pathways...',
    'Ready.'
  ];
  
  const interval = setInterval(() => {
    progress += Math.floor(Math.random() * 8) + 4;
    if (progress > 100) progress = 100;
    
    progressBar.style.width = `${progress}%`;
    
    // Choose status text based on progress
    const idx = Math.min(Math.floor(progress / 20), statusTexts.length - 1);
    loadingStatus.textContent = statusTexts[idx];
    
    if (progress === 100) {
      clearInterval(interval);
      setTimeout(() => {
        overlay.style.opacity = 0;
        overlay.style.transform = 'scale(1.05)';
        setTimeout(() => {
          overlay.style.display = 'none';
        }, 800);
      }, 500);
    }
  }, 80);
}

// 2. Setup Glowing Custom Cursor
function setupCursor() {
  const cursor = document.getElementById('custom-cursor');
  const dot = document.getElementById('custom-cursor-dot');
  
  document.addEventListener('mousemove', (e) => {
    // Offset for center align
    cursor.style.transform = `translate(${e.clientX - 12}px, ${e.clientY - 12}px)`;
    dot.style.transform = `translate(${e.clientX - 3}px, ${e.clientY - 3}px)`;
  });
  
  // Make interactive items expand the cursor
  const interactives = 'button, input, a, label, .switch, canvas';
  document.querySelectorAll(interactives).forEach(item => {
    item.addEventListener('mouseenter', () => {
      cursor.style.width = '36px';
      cursor.style.height = '36px';
      cursor.style.borderColor = 'var(--neon-teal)';
    });
    item.addEventListener('mouseleave', () => {
      cursor.style.width = '24px';
      cursor.style.height = '24px';
      cursor.style.borderColor = 'rgba(6, 182, 212, 0.5)';
    });
  });
}

// 3. Setup Procedural Audio
function setupAudio() {
  audio = new AudioController();
  
  const soundToggle = document.getElementById('sound-toggle');
  const soundOn = document.getElementById('sound-on-icon');
  const soundOff = document.getElementById('sound-off-icon');
  
  soundToggle.addEventListener('click', () => {
    if (audio.isEnabled) {
      audio.disable();
      soundOn.style.display = 'none';
      soundOff.style.display = 'block';
    } else {
      audio.enable();
      soundOn.style.display = 'block';
      soundOff.style.display = 'none';
      audio.playSuccess();
    }
  });
}

// 4. Setup WebGL Canvas and Models
function setupWebGL() {
  canvas = new ThreeCanvas('canvas-container', handleModelClick);
  
  // Initialize model classes
  models.heart = new HeartModel();
  models.dna = new DnaModel();
  models.brain = new BrainModel();
  
  // Set default model
  canvas.setModel(models.heart);
}

// 5. Setup UI Event Listeners and Controllers
function setupUI() {
  // Navigation Tabs
  const navButtons = document.querySelectorAll('.nav-btn');
  const controlSections = document.querySelectorAll('.model-controls');
  
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (audio.isEnabled) audio.playClick();
      
      navButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const modelId = btn.getAttribute('data-model');
      state.activeModelId = modelId;
      
      // Update sidebar controls visibility
      controlSections.forEach(section => {
        if (section.id === `controls-${modelId}`) {
          section.style.display = 'flex';
        } else {
          section.style.display = 'none';
        }
      });
      
      // Load 3D Model
      canvas.setModel(models[modelId]);
      
      // Update Audio theme
      audio.setModelTheme(modelId);
      
      // Update info cards
      updateInfoCard(modelId);
    });
  });
  
  // General controls
  const rotSpeed = document.getElementById('rotation-speed');
  const rotSpeedVal = document.getElementById('rotation-speed-val');
  rotSpeed.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    state.rotationSpeed = val;
    rotSpeedVal.textContent = `${val}%`;
    canvas.setAutoRotation(val);
  });
  canvas.setAutoRotation(state.rotationSpeed); // Trigger initial
  
  const lightInt = document.getElementById('light-intensity');
  const lightIntVal = document.getElementById('light-intensity-val');
  lightInt.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    state.lightIntensity = val;
    lightIntVal.textContent = `${(val / 100).toFixed(1)}x`;
    canvas.setGlowIntensity(val / 100);
  });
  
  const toggleParticles = document.getElementById('toggle-particles');
  toggleParticles.addEventListener('change', (e) => {
    if (audio.isEnabled) audio.playClick();
    const val = e.target.checked;
    state.particlesEnabled = val;
    
    // Propagate particles setting to all models
    Object.keys(models).forEach(key => {
      models[key].params.particlesEnabled = val;
      if (models[key].setupParticles) {
        models[key].setupParticles();
      }
    });
  });
  
  // Heart specific controls
  const hrSlider = document.getElementById('heart-rate');
  const hrVal = document.getElementById('heart-rate-val');
  const cardiacState = document.getElementById('cardiac-state');
  const ecgBpmIndicator = document.getElementById('ecg-bpm-indicator');
  
  hrSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    state.bpm = val;
    hrVal.textContent = `${val} BPM`;
    ecgBpmIndicator.textContent = `${val} BPM`;
    models.heart.params.bpm = val;
    audio.setBpm(val);
    
    // Update diagnostic reading
    if (val < 60) {
      cardiacState.textContent = 'Bradycardia Detected';
      cardiacState.parentElement.querySelector('.indicator-dot').style.backgroundColor = 'var(--neon-accent-blue)';
      cardiacState.parentElement.querySelector('.indicator-dot').style.boxShadow = '0 0 6px var(--neon-accent-blue)';
    } else if (val > 100) {
      cardiacState.textContent = 'Tachycardia Detected';
      cardiacState.parentElement.querySelector('.indicator-dot').style.backgroundColor = 'var(--neon-accent-red)';
      cardiacState.parentElement.querySelector('.indicator-dot').style.boxShadow = '0 0 6px var(--neon-accent-red)';
    } else {
      cardiacState.textContent = 'Normal Sinus Rhythm';
      cardiacState.parentElement.querySelector('.indicator-dot').style.backgroundColor = 'var(--neon-accent-green)';
      cardiacState.parentElement.querySelector('.indicator-dot').style.boxShadow = '0 0 6px var(--neon-accent-green)';
    }
  });
  
  const systoleSlider = document.getElementById('systole-ratio');
  const systoleVal = document.getElementById('systole-ratio-val');
  systoleSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    systoleVal.textContent = `${val}%`;
    models.heart.params.systoleRatio = val / 100;
  });
  
  // DNA specific controls
  const twistSlider = document.getElementById('dna-twist');
  const twistVal = document.getElementById('dna-twist-val');
  twistSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    twistVal.textContent = `${(val / 10).toFixed(1)}x`;
    models.dna.setTwist(val / 10);
  });
  
  const repSlider = document.getElementById('dna-replication');
  const repVal = document.getElementById('dna-replication-val');
  repSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    repVal.textContent = `${val}%`;
    models.dna.setMutationRate(val / 100);
  });
  
  // Brain specific controls
  const synapseSlider = document.getElementById('synapse-speed');
  const synapseVal = document.getElementById('synapse-speed-val');
  synapseSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    synapseVal.textContent = `${(val / 100).toFixed(1)}x`;
    models.brain.params.synapseSpeed = val / 100;
  });
  
  const densitySlider = document.getElementById('neural-density');
  const densityVal = document.getElementById('neural-density-val');
  densitySlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    densityVal.textContent = `${val}%`;
    models.brain.setDensity(val / 100);
  });
  
  const burstBtn = document.getElementById('btn-neural-burst');
  burstBtn.addEventListener('click', () => {
    if (audio.isEnabled) audio.playSuccess();
    models.brain.triggerBurst();
    
    // Add rapid ripples button hover effect
    const ripple = document.createElement('span');
    ripple.classList.add('btn-ripple');
    burstBtn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
  
  // Reset Camera View Shortcuts
  document.getElementById('btn-reset-cam').addEventListener('click', () => {
    if (audio.isEnabled) audio.playClick();
    canvas.resetCamera();
  });
  
  document.getElementById('btn-toggle-grid').addEventListener('click', () => {
    if (audio.isEnabled) audio.playClick();
    const visible = canvas.toggleGrid();
    document.getElementById('btn-toggle-grid').style.borderColor = visible ? 'var(--neon-cyan)' : 'var(--glass-border)';
  });
  
  // Hotspot Click list binds (syncs details card when buttons clicked manually)
  const hotspotsList = document.getElementById('hotspots-list');
  hotspotsList.addEventListener('click', (e) => {
    const btn = e.target.closest('.hotspot-btn');
    if (!btn) return;
    
    if (audio.isEnabled) audio.playClick();
    
    hotspotsList.querySelectorAll('.hotspot-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    const id = btn.getAttribute('data-id');
    updateHotspotCardDetails(id);
  });
  
  // Info guides question toggle
  const infoToggle = document.getElementById('info-toggle');
  let guidesEnabled = true;
  infoToggle.addEventListener('click', () => {
    if (audio.isEnabled) audio.playClick();
    guidesEnabled = !guidesEnabled;
    document.getElementById('left-controls').style.opacity = guidesEnabled ? 1 : 0;
    document.getElementById('right-info').style.opacity = guidesEnabled ? 1 : 0;
    infoToggle.style.color = guidesEnabled ? 'var(--text-primary)' : 'var(--text-dim)';
  });
}

// 6. Setup ECG Waveform Drawing
function setupECG() {
  ecgCanvas = document.getElementById('ecg-canvas');
  ecgCtx = ecgCanvas.getContext('2d');
  
  function drawECG() {
    requestAnimationFrame(drawECG);
    
    const w = ecgCanvas.width;
    const h = ecgCanvas.height;
    
    // Compute current height point based on heartbeat phase
    const bpm = state.bpm;
    const period = 60 / bpm;
    const time = performance.now() * 0.001;
    const phase = (time / period) % 1.0;
    
    let yVal = h / 2; // Baseline
    
    if (state.activeModelId === 'heart') {
      // Cardiac waveform equation (P-QRS-T complex)
      if (phase < 0.08) {
        // P wave (Atrial Depolarization)
        yVal = h / 2 - Math.sin((phase / 0.08) * Math.PI) * 5;
      } else if (phase >= 0.12 && phase < 0.15) {
        // Q wave
        yVal = h / 2 + ((phase - 0.12) / 0.03) * 6;
      } else if (phase >= 0.15 && phase < 0.19) {
        // R wave (huge ventricular contraction spike)
        const t = (phase - 0.15) / 0.04;
        yVal = (h / 2 + 6) - t * 42;
      } else if (phase >= 0.19 && phase < 0.23) {
        // S wave
        const t = (phase - 0.19) / 0.04;
        yVal = (h / 2 - 36) + t * 44;
      } else if (phase >= 0.23 && phase < 0.27) {
        // Return to baseline from S wave
        const t = (phase - 0.23) / 0.04;
        yVal = (h / 2 + 8) - t * 8;
      } else if (phase >= 0.35 && phase < 0.50) {
        // T wave (Ventricular Repolarization)
        yVal = h / 2 - Math.sin(((phase - 0.35) / 0.15) * Math.PI) * 10;
      }
    } else if (state.activeModelId === 'dna') {
      // DNA sine-wave pattern
      yVal = h / 2 + Math.sin(time * 6.0) * 15 * Math.cos(time * 0.5);
    } else if (state.activeModelId === 'brain') {
      // Brain electroencephalogram (EEG) alpha/beta wave burst
      const isBurst = models.brain.isBursting && (performance.now() - models.brain.burstTime < 1500);
      const amp = isBurst ? 22 : 6;
      const freq = isBurst ? 35 : 12;
      yVal = h / 2 + Math.sin(time * freq) * amp + (Math.random() - 0.5) * (isBurst ? 5 : 2);
    }
    
    // Shift values list and add new
    ecgHistory.push(yVal);
    if (ecgHistory.length > w) {
      ecgHistory.shift();
    }
    
    // Render
    ecgCtx.clearRect(0, 0, w, h);
    
    // Draw background grids (hospital monitor look)
    ecgCtx.strokeStyle = 'rgba(236, 72, 153, 0.04)';
    ecgCtx.lineWidth = 1;
    const gridSpacing = 15;
    for (let x = 0; x < w; x += gridSpacing) {
      ecgCtx.beginPath();
      ecgCtx.moveTo(x, 0);
      ecgCtx.lineTo(x, h);
      ecgCtx.stroke();
    }
    for (let y = 0; y < h; y += gridSpacing) {
      ecgCtx.beginPath();
      ecgCtx.moveTo(0, y);
      ecgCtx.lineTo(w, y);
      ecgCtx.stroke();
    }
    
    // Draw ECG wave path
    ecgCtx.beginPath();
    ecgCtx.strokeStyle = state.activeModelId === 'heart' ? 'var(--neon-pink)' : 
                         state.activeModelId === 'dna' ? 'var(--neon-cyan)' : 'var(--neon-teal)';
    ecgCtx.lineWidth = 2.0;
    
    // Glow filter
    ecgCtx.shadowColor = ecgCtx.strokeStyle;
    ecgCtx.shadowBlur = 8;
    
    for (let i = 0; i < ecgHistory.length; i++) {
      if (i === 0) {
        ecgCtx.moveTo(i, ecgHistory[i]);
      } else {
        ecgCtx.lineTo(i, ecgHistory[i]);
      }
    }
    ecgCtx.stroke();
    ecgCtx.shadowBlur = 0; // Reset shadow for canvas performance
  }
  
  drawECG();
}

// 7. Raycasting / Clicking interactions on Model
function handleModelClick(userData) {
  if (audio.isEnabled) audio.playClick();
  
  // Highlight clicked hotspot button if it exists
  const hotspotBtn = document.querySelector(`.hotspot-btn[data-id="${userData.id}"]`);
  if (hotspotBtn) {
    const list = document.getElementById('hotspots-list');
    list.querySelectorAll('.hotspot-btn').forEach(b => b.classList.remove('active'));
    hotspotBtn.classList.add('active');
  }
  
  // Update card text
  const title = document.getElementById('hotspot-detail-title');
  const desc = document.getElementById('hotspot-detail-desc');
  const card = document.getElementById('hotspot-details-card');
  
  title.textContent = userData.name;
  desc.textContent = userData.desc;
  
  // Flash border to draw attention
  card.style.borderColor = 'var(--neon-cyan)';
  card.style.boxShadow = '0 0 10px rgba(6, 182, 212, 0.2)';
  setTimeout(() => {
    card.style.borderColor = 'rgba(255, 255, 255, 0.04)';
    card.style.boxShadow = 'none';
  }, 400);
}

// 8. Dynamic Info Card and Hotspots Populator
function updateInfoCard(modelId) {
  const title = document.getElementById('info-title');
  const category = document.getElementById('info-category');
  const description = document.getElementById('info-description');
  const hotspotsList = document.getElementById('hotspots-list');
  const monitorHeader = document.querySelector('.ecg-header span');
  
  if (modelId === 'heart') {
    title.textContent = 'THE BEATING HEART';
    category.textContent = 'Cardiovascular';
    category.style.color = 'var(--neon-purple)';
    category.style.borderColor = 'rgba(168, 85, 247, 0.3)';
    category.style.backgroundColor = 'rgba(168, 85, 247, 0.08)';
    description.textContent = 'An interactive, procedurally animated three-dimensional heart. Observe the rhythmic contraction (systole and diastole) driving cellular fluid transport.';
    monitorHeader.textContent = 'ECG MONITOR';
    
    hotspotsList.innerHTML = `
      <button class="hotspot-btn active" data-id="ventricle">
        <span class="hotspot-color" style="background: var(--neon-accent-red);"></span>
        Left Ventricle
      </button>
      <button class="hotspot-btn" data-id="aorta">
        <span class="hotspot-color" style="background: var(--neon-cyan);"></span>
        Aortic Arch
      </button>
      <button class="hotspot-btn" data-id="atrium">
        <span class="hotspot-color" style="background: var(--neon-accent-blue);"></span>
        Right Atrium
      </button>
    `;
    updateHotspotCardDetails('ventricle');
  } 
  else if (modelId === 'dna') {
    title.textContent = 'GENOMICS & HELIX';
    category.textContent = 'Genetics';
    category.style.color = 'var(--neon-cyan)';
    category.style.borderColor = 'rgba(6, 182, 212, 0.3)';
    category.style.backgroundColor = 'rgba(6, 182, 212, 0.08)';
    description.textContent = 'The double helix molecular structure of DNA. Notice the sugar-phosphate backbone and nucleotide base pairs storing genetic codes.';
    monitorHeader.textContent = 'GENE SCANNER';
    
    hotspotsList.innerHTML = `
      <button class="hotspot-btn active" data-id="adenine">
        <span class="hotspot-color" style="background: 0x06b6d4;"></span>
        Adenine
      </button>
      <button class="hotspot-btn" data-id="thymine">
        <span class="hotspot-color" style="background: 0xa855f7;"></span>
        Thymine
      </button>
      <button class="hotspot-btn" data-id="guanine">
        <span class="hotspot-color" style="background: 0xec4899;"></span>
        Guanine
      </button>
      <button class="hotspot-btn" data-id="cytosine">
        <span class="hotspot-color" style="background: 0x14b8a6;"></span>
        Cytosine
      </button>
      <button class="hotspot-btn" data-id="backbone">
        <span class="hotspot-color" style="background: #e2e8f0;"></span>
        Backbone
      </button>
    `;
    updateHotspotCardDetails('adenine');
  } 
  else if (modelId === 'brain') {
    title.textContent = 'NEURAL NETWORK';
    category.textContent = 'Neurology';
    category.style.color = 'var(--neon-teal)';
    category.style.borderColor = 'rgba(20, 184, 166, 0.3)';
    category.style.backgroundColor = 'rgba(20, 184, 166, 0.08)';
    description.textContent = 'Observe simulated action potentials traversing neural synapses, representing signal propagation across distinct lobes of the human brain.';
    monitorHeader.textContent = 'EEG MONITOR';
    
    hotspotsList.innerHTML = `
      <button class="hotspot-btn active" data-id="frontal">
        <span class="hotspot-color" style="background: var(--neon-cyan);"></span>
        Frontal Lobe
      </button>
      <button class="hotspot-btn" data-id="parietal">
        <span class="hotspot-color" style="background: var(--neon-purple);"></span>
        Parietal Lobe
      </button>
      <button class="hotspot-btn" data-id="temporal">
        <span class="hotspot-color" style="background: var(--neon-teal);"></span>
        Temporal Lobe
      </button>
      <button class="hotspot-btn" data-id="occipital">
        <span class="hotspot-color" style="background: var(--neon-pink);"></span>
        Occipital Lobe
      </button>
      <button class="hotspot-btn" data-id="cerebellum">
        <span class="hotspot-color" style="background: var(--neon-accent-blue);"></span>
        Cerebellum
      </button>
    `;
    updateHotspotCardDetails('frontal');
  }
}

// Update the hotspot detail card based on ID
function updateHotspotCardDetails(hotspotId) {
  const title = document.getElementById('hotspot-detail-title');
  const desc = document.getElementById('hotspot-detail-desc');
  
  // Hardcoded descriptors for initial loading of sections
  const descriptors = {
    // Heart
    ventricle: {
      name: 'Left Ventricle',
      desc: 'The thickest of the heart\'s chambers, responsible for pumping oxygenated blood to the tissues of the entire body through the aortic valve.'
    },
    aorta: {
      name: 'Aortic Arch',
      desc: 'The main artery supplying oxygen-rich blood to the body, curving over the top of the heart and branching to the upper torso and brain.'
    },
    atrium: {
      name: 'Right Atrium',
      desc: 'Receives deoxygenated blood returning from bodily organs and pumps it into the right ventricle, which feeds the lungs.'
    },
    
    // DNA
    adenine: {
      name: 'Adenine (A)',
      desc: 'A purine nitrogenous base that encodes genetic information. In double-stranded DNA, Adenine binds exclusively to Thymine via two hydrogen bonds.'
    },
    thymine: {
      name: 'Thymine (T)',
      desc: 'A pyrimidine nitrogenous base. It pairs with Adenine in DNA structures, maintaining the consistent spacing of the double helix rails.'
    },
    guanine: {
      name: 'Guanine (G)',
      desc: 'A purine base that pairs with Cytosine in double-stranded DNA via three hydrogen bonds, creating a stronger bond than A-T.'
    },
    cytosine: {
      name: 'Cytosine (C)',
      desc: 'A pyrimidine base. Cytosine always binds to Guanine, ensuring accurate DNA replication, transcription, and gene expression.'
    },
    backbone: {
      name: 'Phosphate-Sugar Backbone',
      desc: 'Structural strands of the DNA molecule made of alternating deoxyribose sugar and phosphate. Runs anti-parallel on opposite sides.'
    },
    
    // Brain
    frontal: {
      name: 'Frontal Lobe',
      desc: 'Responsible for executive function, decision-making, planning, problem-solving, cognitive controls, and directing voluntary motor movements.'
    },
    parietal: {
      name: 'Parietal Lobe',
      desc: 'Integrates sensory signals including touch, pressure, pain, temperature, spatial orientation, and language processing.'
    },
    temporal: {
      name: 'Temporal Lobe',
      desc: 'Essential for processing auditory information, sensory integration, memory encoding (via hippocampus), and emotional reactions.'
    },
    occipital: {
      name: 'Occipital Lobe',
      desc: 'Houses the visual cortex. Responsible for receiving, decoding, and processing visual inputs such as shapes, movements, and colors.'
    },
    cerebellum: {
      name: 'Cerebellum',
      desc: 'Positioned at the base of the skull. Regulates muscle coordination, precise motor control, balance, posture, and fine motor skills.'
    }
  };
  
  if (descriptors[hotspotId]) {
    title.textContent = descriptors[hotspotId].name;
    desc.textContent = descriptors[hotspotId].desc;
  }
}
