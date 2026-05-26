
const canvas = document.getElementById('c');
const ctx    = canvas.getContext('2d');
const W      = canvas.width;   
const H      = canvas.height;  
const CELL   = 60;             
const COLS   = W / CELL;       
const ROWS   = H / CELL;       



const maze = [
  [1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,1,0,0,0,0,1],
  [1,0,1,0,1,0,1,1,0,1],
  [1,0,1,0,0,0,1,0,0,1],
  [1,0,1,1,1,0,1,0,1,1],
  [1,0,0,0,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1],
];

// Car object
const car = {
  x:     1.5 * CELL,   // world x (pixels from left)
  y:     1.5 * CELL,   // world y (pixels from top)
  angle: 0,            // rotation in radians
  speed: 0,            // current speed (pixels per frame)
  w:     22,           // width  (used for collision box)
  h:     34,           // height (used for collision box)
};

// Goal tile
const flag = { col: 8, row: 5 };

// Input and game state showing Application
let keys = {};
let won  = false;

document.addEventListener('keydown', e => { keys[e.key] = true;  e.preventDefault(); });
document.addEventListener('keyup',   e => { keys[e.key] = false; });


//APPLICATION STAGE — Collision Detection showing Application

function collidesWall(nx, ny) {
  const hw = car.w / 2;
  const hh = car.h / 2;

  const corners = [
    [nx - hw, ny - hh],
    [nx + hw, ny - hh],
    [nx - hw, ny + hh],
    [nx + hw, ny + hh],
  ];

  return corners.some(([cx, cy]) => {
    //Convert world pixel coords to maze grid indices (Geometry)
    const col = Math.floor(cx / CELL);
    const row = Math.floor(cy / CELL);
    // Out-of-bounds or wall cell = collision(Application)
    return !maze[row] || maze[row][col] === 1;
  });
}


// APPLICATION STAGE — Physics / Input Update (Application)
   
function update() {
  if (won) return;

  const TURN_SPEED = 0.045;
  const ACCEL      = 0.18;
  const FRICTION   = 0.88;
  const MAX_SPEED  = 2.8;

  //  Apply acceleration from arrow keys (Application)
  if (keys['ArrowUp'])   car.speed = Math.min(car.speed + ACCEL,  MAX_SPEED);
  if (keys['ArrowDown']) car.speed = Math.max(car.speed - ACCEL, -MAX_SPEED * 0.6);

  //  Steering only has effect while moving (Application)
  if (car.speed !== 0) {
    if (keys['ArrowLeft'])  car.angle -= TURN_SPEED;
    if (keys['ArrowRight']) car.angle += TURN_SPEED;
  }

  // Apply friction every frame (Application)
  car.speed *= FRICTION;

  // GEOMETRY STAGE — Kinematic transform (Geometry)
     
  const nx = car.x + Math.sin(car.angle) * car.speed;
  const ny = car.y - Math.cos(car.angle) * car.speed;

  // Only commit the new position if it doesn't collide with a wall (Application)
  if (!collidesWall(nx, car.y)) car.x = nx;
  if (!collidesWall(car.x, ny)) car.y = ny;

  // Win condition — check if car is in the flag cell (Application)
  const carCol = Math.floor(car.x / CELL);
  const carRow = Math.floor(car.y / CELL);
  if (carCol === flag.col && carRow === flag.row) won = true;
}


// RASTERIZATION STAGE — Draw Maze (Rasterization)
  
function drawMaze() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {

     //  GEOMETRY STAGE — Grid index to screen pixel coordinate (Geometry)
       
      const x = col * CELL;
      const y = row * CELL;

      if (maze[row][col] === 1) {
        // Wall — dark filled rectangle (Rasterization)
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(x, y, CELL, CELL);
        //  Subtle border stroke over the wall (Rasterization)
        ctx.strokeStyle = '#111128';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
      } else {
        //  Road — grey filled rectangle (Rasterization)
        ctx.fillStyle = '#555568';
        ctx.fillRect(x, y, CELL, CELL);
        ctx.strokeStyle = '#66667a';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x, y, CELL, CELL);
      }
    }
  }
}


  // Draw Car  (Geometry + Rasterization)

function drawCar() {
  ctx.save();

  // GEOMETRY STAGE — Model transform (Geometry)
    
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  const w = car.w, h = car.h;

  //  Car body — rounded rectangle rasterized to pixels (Rasterization)
  ctx.fillStyle = '#e24b4a';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 4);
  ctx.fill();

  //  Windscreen — filled rectangle in car-local space (Rasterization)
  ctx.fillStyle = '#a8d0e6';
  ctx.fillRect(-w / 2 + 3, -h / 2 + 4, w - 6, h * 0.32);

  //  Four wheels — small rectangles at corners (Rasterization)
  ctx.fillStyle = '#1a1a2e';
  const wheels = [
    [-w / 2 - 3, -h / 2 + 2],
    [ w / 2 - 1, -h / 2 + 2],
    [-w / 2 - 3,  h / 2 - 10],
    [ w / 2 - 1,  h / 2 - 10],
  ];
  wheels.forEach(([wx, wy]) => {
    ctx.fillRect(wx, wy, 4, 8);
  });

  ctx.restore(); 
}


//  RASTERIZATION STAGE — Draw HUD & Overlays (Rasterization)
 
function drawHUD() {
  //  Flag emoji at goal tile
  ctx.font = '28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🏁', flag.col * CELL + CELL / 2, flag.row * CELL + CELL / 2);

  //  Start label
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('START', 1.5 * CELL, 1.5 * CELL + 22);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  if (won) {
    //  Semi-transparent overlay — fills entire canvas with alpha blend
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, W, H);

    // Win message — glyph outlines rasterized to canvas pixels
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏁 You made it!', W / 2, H / 2 - 12);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#ccc';
    ctx.fillText('click to restart', W / 2, H / 2 + 20);
    ctx.textAlign = 'left';
  }
}



function loop() {
  //  APPLICATION STAGE — update simulation state
  update();

  //Clear canvas (fills every pixel with the background colour)
  ctx.fillStyle = '#2d5a1b';
  ctx.fillRect(0, 0, W, H);

  // Draw maze tiles (geometry index - pixel conversion happens inside)
  drawMaze();

  //  Transform and draw car
  drawCar();

  // Draw HUD labels and win overlay
  drawHUD();

  requestAnimationFrame(loop);
}

canvas.addEventListener('click', () => {
  if (won) {
    won       = false;
    car.x     = 1.5 * CELL;
    car.y     = 1.5 * CELL;
    car.angle = 0;
    car.speed = 0;
  }
});

loop();
