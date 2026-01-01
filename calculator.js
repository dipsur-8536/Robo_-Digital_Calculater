const display = document.getElementById('display-screen');
const robotMsg = document.getElementById('robot-msg');
const robotContainer = document.getElementById('robot-container');

// ---- ROBOT LOGIC ----
let isMuted = false;
robotContainer.style.cursor = 'pointer';
robotContainer.title = "Click Robot to Toggle Sound";

// Allow clicking the robot body to mute (needs pointer-events fix in CSS which we did)
robotContainer.addEventListener('click', () => {
    isMuted = !isMuted;
    robotSay(isMuted ? "Voice Muted" : "Voice Activated", 1500);
});

// -- SPEECH --
function robotSay(text, duration = 2000) {
    // Visual
    robotMsg.textContent = text;
    robotMsg.classList.add('show');
    if (robotMsg.timeoutId) clearTimeout(robotMsg.timeoutId);
    robotMsg.timeoutId = setTimeout(() => robotMsg.classList.remove('show'), duration);

    // Audio
    if (!isMuted && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel(); // Stop current speech
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.pitch = 1.0; 
        utterance.rate = 1.0; 
        window.speechSynthesis.speak(utterance);
    }
}

// -- REALISTIC MOVEMENT & PHYSICS --

// State
let robotState = {
    x: window.innerWidth - 200, // Start top right
    y: 50,
    vx: 0,
    vy: 0,
    targetX: window.innerWidth - 200,
    targetY: 50,
    floatingY: 0, // For the bobbing effect
    floatTime: 0
};

// Config
const MOVE_SPEED = 0.02; // How fast it seeks target (0-1)
const FLOAT_AMPLITUDE = 10;
const FLOAT_SPEED = 0.05;
const EVASION_DIST = 150;
const EVASION_FORCE = 5;

// Main Physics Loop
function updateRobotPhysics() {
    // 1. Idle Roaming: Pick new random target occasionally
    if (Math.random() < 0.005) { // ~Every few seconds
        pickRandomTarget();
    }

    // 2. Bobbing Effect (Floating)
    robotState.floatTime += FLOAT_SPEED;
    robotState.floatingY = Math.sin(robotState.floatTime) * FLOAT_AMPLITUDE;

    // 3. Move towards target (Smooth lerp)
    // We update velocity based on distance to target
    let dx = robotState.targetX - robotState.x;
    let dy = robotState.targetY - robotState.y;
    
    robotState.vx += dx * 0.001; 
    robotState.vy += dy * 0.001;
    
    // Friction to stop infinite oscillation
    robotState.vx *= 0.94;
    robotState.vy *= 0.94;

    // 4. Mouse Evasion (Repulsion force)
    if (lastMouseX && lastMouseY) {
        // Center of robot
        let rx = robotState.x + 75; // 75 is half width
        let ry = robotState.y + 100; // 100 is half height
        
        let dist = Math.hypot(lastMouseX - rx, lastMouseY - ry);
        
        if (dist < EVASION_DIST) {
            let angle = Math.atan2(lastMouseY - ry, lastMouseX - rx);
            // Push away
            robotState.vx -= Math.cos(angle) * 1;
            robotState.vy -= Math.sin(angle) * 1;
            
            // If super close, speak
            if (dist < 50 && Math.random() < 0.05) {
                robotSay("Hey! Personal space!", 1000);
            }
        }
    }

    // Update Position
    robotState.x += robotState.vx;
    robotState.y += robotState.vy;

    // Boundary Checks (Keep on screen)
    if (robotState.x < 0) { robotState.x = 0; robotState.vx *= -1; }
    if (robotState.x > window.innerWidth - 150) { robotState.x = window.innerWidth - 150; robotState.vx *= -1; }
    if (robotState.y < 0) { robotState.y = 0; robotState.vy *= -1; }
    if (robotState.y > window.innerHeight - 200) { robotState.y = window.innerHeight - 200; robotState.vy *= -1; }

    // Apply to DOM
    // We add floatingY to the display Y
    robotContainer.style.transform = `translate(${robotState.x}px, ${robotState.y + robotState.floatingY}px)`;

    requestAnimationFrame(updateRobotPhysics);
}

function pickRandomTarget() {
    // Pick anywhere on screen
    robotState.targetX = Math.random() * (window.innerWidth - 150);
    robotState.targetY = Math.random() * (window.innerHeight - 200);
}

// Track Mouse globally for physics interaction
let lastMouseX = 0;
let lastMouseY = 0;

document.addEventListener('mousemove', (e) => {
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    
    // -- EYE TRACKING (Existing logic integrated) --
    // We recalculate eyes based on current DOM position handled in loop, 
    // but calculating here is reactive enough.
    const eyes = document.querySelectorAll('.eye');
    eyes.forEach(eye => {
        const pupil = eye.querySelector('.pupil');
        const rect = eye.getBoundingClientRect();
        const eyeX = rect.left + rect.width / 2;
        const eyeY = rect.top + rect.height / 2;
        
        const angle = Math.atan2(e.clientY - eyeY, e.clientX - eyeX);
        const distance = Math.min(6, Math.hypot(e.clientX - eyeX, e.clientY - eyeY) / 10);
        
        const pupilX = Math.cos(angle) * distance;
        const pupilY = Math.sin(angle) * distance;
        
        pupil.style.transform = `translate(calc(-50% + ${pupilX}px), calc(-50% + ${pupilY}px))`;
    });
});

// Start the loop
requestAnimationFrame(updateRobotPhysics);


// ---- CALCULATOR LOGIC (Standard) ----

function appendToScreen(value) {
    if (value === '.' && display.value.includes('.') && !canAddDecimal()) {
        robotSay("Hey! Only one decimal point allowed.");
        return;
    }
    
    display.value += value;
    display.scrollLeft = display.scrollWidth;
    
    // Robot Feedback
    const messages = ["Typing...", "Got it!", "Nice number.", "Math time!"];
    if(Math.random() > 0.7) {
        robotSay(messages[Math.floor(Math.random() * messages.length)], 1000);
    }
}

function canAddDecimal() {
    const parts = display.value.split(/[\+\-\*\/]/);
    const lastPart = parts[parts.length - 1];
    return !lastPart.includes('.');
}

function clearScreen() {
    display.value = '';
    robotSay("Screen cleared! Clean slate.");
    pickRandomTarget(); // Move robot on clear
}

function deleteChar() {
    display.value = display.value.slice(0, -1);
    robotSay("Oops? Deleting that.");
}

function calculateFunction(func) {
    try {
        let value = eval(display.value); 
        if(isNaN(value)) throw new Error("NaN");

        let result;
        let msg = "Calculating...";
        
        switch(func) {
            case 'sin': result = Math.sin(value); msg = "Calculating Sine wave..."; break;
            case 'cos': result = Math.cos(value); msg = "Calculating Cosine..."; break;
            case 'tan': result = Math.tan(value); msg = "Tangent! Watch out for asymptotes."; break;
            case 'sqrt': 
                if(value < 0) throw new Error("Imaginary");
                result = Math.sqrt(value); 
                msg = "Square root found!";
                break;
            case 'log': result = Math.log10(value); msg = "Logarithm calc..."; break;
            case 'pow': result = Math.pow(value, 2); msg = "Squaring it!"; break;
            default: result = value;
        }
        
        display.value = result;
        robotSay(msg);
        
    } catch (e) {
        handleError();
    }
}

function calculate() {
    try {
        let expression = display.value;
        if (!expression) {
            robotSay("There's nothing to calculate!");
            return;
        }
        let result = eval(expression);
        if (result === Infinity || result === -Infinity) {
            robotSay("Infinity! That's too huge!");
            return;
        }
        if (!Number.isInteger(result)) {
            result = parseFloat(result.toFixed(8)); 
        }
        
        display.value = result;
        
        const successMsg = ["Easy peasy!", "Here is your answer.", "Beep Boop. Done.", "I love math."];
        robotSay(successMsg[Math.floor(Math.random() * successMsg.length)]);
        
        // Robot does a happy flip/jump
        robotState.vy = -5; // Jump up
        
    } catch (e) {
        handleError();
    }
}

function handleError() {
    display.value = 'Error';
    robotContainer.classList.add('robot-shake');
    robotSay("Bzzzt! Syntax Error! Check your math.");
    
    setTimeout(() => {
        robotContainer.classList.remove('robot-shake');
        display.value = '';
    }, 1000);
}

// Keyboard Support
document.addEventListener('keydown', (event) => {
    const key = event.key;
    if (/[0-9\.\+\-\*\/]/.test(key)) {
        event.preventDefault();
        appendToScreen(key);
    } else if (key === 'Enter') {
        event.preventDefault();
        calculate();
    } else if (key === 'Backspace') {
        event.preventDefault();
        deleteChar();
    } else if (key === 'Escape') {
        event.preventDefault();
        clearScreen();
    }
});
