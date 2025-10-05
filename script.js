let friction = 0.98;
const draggables = [];
const velocities = new Map();

// Panel
const panel = document.getElementById('control-panel');
const toggleBtn = document.getElementById('toggle-panel');
const openPanelBtn = document.getElementById('open-panel');
const frictionSlider = document.getElementById('friction');
const frictionValue = document.getElementById('friction-value');
const toggleCatalogBtn = document.getElementById('toggle-catalog');
const catalog = document.getElementById('catalog');

toggleBtn.addEventListener('click', () => {
  panel.classList.add('minimized');
  openPanelBtn.style.display = 'block';
});
openPanelBtn.addEventListener('click', () => {
  panel.classList.remove('minimized');
  openPanelBtn.style.display = 'none';
});

// Friction slider
frictionSlider.addEventListener('input', () => {
  friction = parseFloat(frictionSlider.value);
  frictionValue.textContent = friction.toFixed(3).replace(/0+$/, '');
});

// Toggle catalog
toggleCatalogBtn.addEventListener('click', () => {
  catalog.style.display = catalog.style.display === 'block' ? 'none' : 'block';
});

// Context menu
const contextMenu = document.createElement('div');
contextMenu.id = 'context-menu';
contextMenu.innerHTML = `
  <button id="delete-image">Delete</button>
  <label>Resize: <span id="resize-value">150</span>px</label>
  <input type="range" id="resize-slider" min="10" max="300" value="150">
`;
document.body.appendChild(contextMenu);

let currentTarget = null;

document.getElementById('delete-image').addEventListener('click', () => {
  if (currentTarget) {
    const index = draggables.indexOf(currentTarget);
    if (index > -1) draggables.splice(index, 1);
    velocities.delete(currentTarget);
    currentTarget.remove();
    contextMenu.style.display = 'none';
  }
});

const resizeSlider = document.getElementById('resize-slider');
const resizeValue = document.getElementById('resize-value');
resizeSlider.addEventListener('input', () => {
  if (currentTarget) {
    currentTarget.style.width = resizeSlider.value + 'px';
    resizeValue.textContent = resizeSlider.value;
  }
});

// Spawn new draggable from catalog
document.querySelectorAll('.catalog-image').forEach(item => {
  item.addEventListener('click', () => {
    const src = item.dataset.src;
    spawnDraggable(src);
  });
});

function spawnDraggable(src) {
  const el = document.createElement('img');
  el.classList.add('draggable');
  el.src = src;
  el.style.width = '150px';
  el.style.left = Math.random() * (window.innerWidth - 150) + 'px';
  el.style.top = Math.random() * (window.innerHeight - 150) + 'px';
  document.body.appendChild(el);
  draggables.push(el);
  velocities.set(el, { vx: 0, vy: 0 });

  makeDraggable(el);
}

function makeDraggable(el) {
  let isDragging = false;
  let offsetX = 0, offsetY = 0;
  let lastX = 0, lastY = 0;

  el.addEventListener('mousedown', e => {
    isDragging = true;
    offsetX = e.clientX - el.offsetLeft;
    offsetY = e.clientY - el.offsetTop;
    lastX = e.clientX;
    lastY = e.clientY;
    velocities.set(el, { vx: 0, vy: 0 });
    e.preventDefault();
    contextMenu.style.display = 'none'; // hide context menu on drag
  });

  document.addEventListener('mousemove', e => {
    if (isDragging) {
      const newX = e.clientX - offsetX;
      const newY = e.clientY - offsetY;

      el.style.left = newX + 'px';
      el.style.top = newY + 'px';

      velocities.set(el, { vx: e.clientX - lastX, vy: e.clientY - lastY });
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
  });

  // Right-click to open context menu
  el.addEventListener('contextmenu', e => {
    e.preventDefault();
    currentTarget = el;
    contextMenu.style.display = 'block';
    contextMenu.style.left = e.clientX + 'px';
    contextMenu.style.top = e.clientY + 'px';
    resizeSlider.value = parseInt(el.style.width);
    resizeValue.textContent = parseInt(el.style.width);
  });
}

// Hide context menu on click outside
document.addEventListener('click', e => {
  if (!e.target.classList.contains('draggable') && !contextMenu.contains(e.target)) {
    contextMenu.style.display = 'none';
    currentTarget = null;
  }
});

// Collision detection with position correction
function checkCollisions() {
  for (let i = 0; i < draggables.length; i++) {
    const a = draggables[i];
    const rectA = a.getBoundingClientRect();
    for (let j = i + 1; j < draggables.length; j++) {
      const b = draggables[j];
      const rectB = b.getBoundingClientRect();
      if (
        rectA.left < rectB.right &&
        rectA.right > rectB.left &&
        rectA.top < rectB.bottom &&
        rectA.bottom > rectB.top
      ) {
        // Swap velocities
        const vA = velocities.get(a);
        const vB = velocities.get(b);
        velocities.set(a, { vx: vB.vx, vy: vB.vy });
        velocities.set(b, { vx: vA.vx, vy: vA.vy });

        // Position correction to prevent sticking
        const overlapX = Math.min(rectA.right - rectB.left, rectB.right - rectA.left);
        const overlapY = Math.min(rectA.bottom - rectB.top, rectB.bottom - rectA.top);

        if (overlapX < overlapY) {
          if (rectA.left < rectB.left) a.style.left = rectA.left - overlapX / 2 + 'px';
          else a.style.left = rectA.left + overlapX / 2 + 'px';
          if (rectB.left < rectA.left) b.style.left = rectB.left - overlapX / 2 + 'px';
          else b.style.left = rectB.left + overlapX / 2 + 'px';
        } else {
          if (rectA.top < rectB.top) a.style.top = rectA.top - overlapY / 2 + 'px';
          else a.style.top = rectA.top + overlapY / 2 + 'px';
          if (rectB.top < rectA.top) b.style.top = rectB.top - overlapY / 2 + 'px';
          else b.style.top = rectB.top + overlapY / 2 + 'px';
        }
      }
    }
  }
}

// Animation loop
function animate() {
  draggables.forEach(el => {
    let v = velocities.get(el);
    if (!v) return;

    let x = el.offsetLeft + v.vx;
    let y = el.offsetTop + v.vy;

    if (x < 0 || x + el.offsetWidth > window.innerWidth) v.vx *= -1;
    if (y < 0 || y + el.offsetHeight > window.innerHeight) v.vy *= -1;

    x = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, x));
    y = Math.max(0, Math.min(window.innerHeight - el.offsetHeight, y));

    v.vx *= friction;
    v.vy *= friction;

    el.style.left = x + 'px';
    el.style.top = y + 'px';

    velocities.set(el, v);
  });

  checkCollisions();

  requestAnimationFrame(animate);
}

animate();
