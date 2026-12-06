import './style.css'
const canvas = document.getElementById("noiseCanvas");
const gl = canvas.getContext("webgl");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
gl.viewport(0, 0, canvas.width, canvas.height);

const vertexShaderSource = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
        uv = position * 0.5 + 0.5;
        gl_Position = vec4(position, 0.0, 1.0);
    }
`;

const staticFragmentShaderSource = `
    precision mediump float;
    varying vec2 uv;
    uniform float time;
    
    float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }
    
    void main() {
        // float grain = random(uv + time) * 0.52; // Adjust 0.6 for stronger effect
        float grain = random(uv) * 0.62; // Adjust 0.6 for stronger effect
        vec3 colorNoise = vec3(random(uv + time * 0.9), random(uv + time * 1.1), random(uv + time * 1.3));

        gl_FragColor = vec4(vec3(grain), 1.0);
        // gl_FragColor = vec4(colorNoise, 1.0);
    }
`;
const fragmentShaderSource = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform float time; // frame counter, wrapped in JS so it stays small

    // sin-free hash (Dave Hoskins): stays uniform and doesn't drift, and time
    // is a separate input instead of a diagonal offset on the position
    float hash13(vec3 p3) {
        p3 = fract(p3 * 0.1031);
        p3 += dot(p3, p3.zyx + 31.32);
        return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
        float grain = hash13(vec3(gl_FragCoord.xy, time)) * 0.52; // animated Adjust 0.6 for stronger effect

        gl_FragColor = vec4(vec3(grain), 1.0);
    }
`;
const fragmentShaderSource2 = `
    precision mediump float;
    varying vec2 uv;
    uniform float time;
    
    float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }
    
    void main() {
        // float grain = random(uv + time) * 0.52; // Adjust 0.6 for stronger effect
        // float grain = random(uv) * 0.62; // Adjust 0.6 for stronger effect
        vec3 colorNoise = vec3(random(uv + time * 0.9), random(uv + time * 1.1), random(uv + time * 1.3));

        // gl_FragColor = vec4(vec3(grain), 1.0);
        gl_FragColor = vec4(colorNoise, 1.0);
    }
`;

function createShader(gl, source, type) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        return null;
    }
    return shader;
}

const vertexShader = createShader(gl, vertexShaderSource, gl.VERTEX_SHADER);
const fragmentShader = createShader(gl, fragmentShaderSource, gl.FRAGMENT_SHADER);

const program = gl.createProgram();
gl.attachShader(program, vertexShader);
gl.attachShader(program, fragmentShader);
gl.linkProgram(program);
gl.useProgram(program);

const positionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

const positionAttribute = gl.getAttribLocation(program, "position");
gl.enableVertexAttribArray(positionAttribute);
gl.vertexAttribPointer(positionAttribute, 2, gl.FLOAT, false, 0, 0);

const timeUniform = gl.getUniformLocation(program, "time");

let frame = 0;

function render() {
    // wrap so the hash input never grows large enough to lose precision
    frame = (frame + 1) % 1024;
    gl.uniform1f(timeUniform, frame);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(render); // comment out this for static bg
}

render();
