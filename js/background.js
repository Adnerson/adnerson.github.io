// The swirling paint background, drawn on the graphics card with WebGL.
// It's drawn at a quarter of the screen size and scaled up, which gives the
// chunky pixels. If WebGL isn't available, the CSS gradient shows instead.

const PIXEL_SIZE = 4;
const MS_PER_FRAME = 33; // about 30 frames a second

const VERTEX_SHADER = `
  attribute vec2 position;
  void main() {
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  uniform vec2 screenSize;
  uniform float time;
  uniform vec3 colorA, colorB, colorC;

  void main() {
    // Centre the picture, then twist it into a spiral that's tighter in the middle
    vec2 point = (gl_FragCoord.xy - 0.5 * screenSize) / min(screenSize.x, screenSize.y);
    float radius = length(point);
    float angle = atan(point.y, point.x) + 2.6 * exp(-radius * 1.4) - radius * 0.9 + time * 0.04;
    point = radius * vec2(cos(angle), sin(angle)) * 3.2;

    // Push the point around with waves a few times so the edges look like wet paint
    for (int i = 0; i < 5; i++) {
      float n = float(i);
      point += 0.62 * sin(point.yx * 1.25 + vec2(time * 0.21 + n * 1.3, 2.1 * n - time * 0.17));
    }

    // Two overlapping sets of stripes decide which colour goes where
    float stripes = 0.5 + 0.5 * sin(point.x * 1.1 + point.y * 0.7);
    float darkStripes = 0.5 + 0.5 * sin(point.x * 0.9 - point.y * 1.3 + 1.7);
    vec3 color = mix(colorA, colorB, smoothstep(0.42, 0.58, stripes));
    color = mix(color, colorC, smoothstep(0.62, 0.78, darkStripes));

    // A light line where the first two colours meet, and slightly darker corners
    float edge = smoothstep(0.09, 0.0, abs(stripes - 0.5));
    color += 0.1 * edge * (1.0 - smoothstep(0.55, 0.7, darkStripes));
    gl_FragColor = vec4(color * (1.0 - 0.12 * radius), 1.0);
  }
`;

const backgroundCanvas = document.getElementById("background");
const gl = backgroundCanvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: true });
const shader = gl && createShaderProgram();

let backgroundTime = 14; // seconds. Starting here gives a nice first frame
let lastFrameAt = 0;
let nextFrame = 0;

if (!shader) backgroundCanvas.hidden = true;

// Returns the compiled program, or null if this device can't run it.
function createShaderProgram() {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ]) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    gl.attachShader(program, part);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // One triangle big enough to cover the whole screen
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  return program;
}

// "#ff8000" becomes [1, 0.5, 0]
function hexToRgb(hex) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
}

function drawBackground() {
  if (!shader) return;

  const width = Math.ceil(innerWidth / PIXEL_SIZE);
  const height = Math.ceil(innerHeight / PIXEL_SIZE);
  if (backgroundCanvas.width !== width || backgroundCanvas.height !== height) {
    backgroundCanvas.width = width;
    backgroundCanvas.height = height;
  }
  gl.viewport(0, 0, width, height);

  const uniform = (name) => gl.getUniformLocation(shader, name);
  const [colorA, colorB, colorC] = TABLE_COLORS[settings.table].map(hexToRgb);
  gl.uniform2f(uniform("screenSize"), width, height);
  gl.uniform1f(uniform("time"), backgroundTime);
  gl.uniform3fv(uniform("colorA"), colorA);
  gl.uniform3fv(uniform("colorB"), colorB);
  gl.uniform3fv(uniform("colorC"), colorC);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  cancelAnimationFrame(nextFrame);
  if (settings.motion) nextFrame = requestAnimationFrame(animateBackground);
}

function animateBackground(now) {
  const elapsed = now - lastFrameAt;
  if (elapsed < MS_PER_FRAME) {
    nextFrame = requestAnimationFrame(animateBackground);
    return;
  }
  // The cap stops the swirl from jumping after the tab has been in the background
  backgroundTime += Math.min(elapsed, 100) / 1000;
  lastFrameAt = now;
  drawBackground();
}

addEventListener("resize", drawBackground);
