 const ORIGINAL_WIDTH = 484;
    const ORIGINAL_HEIGHT = 484;

    const xT = [235, 235, 266, 267, 282, 282, 267, 266, 250, 250, 313, 314, 282, 282, 298, 298, 283, 282, 266, 266, 251, 249, 187, 187, 172, 171, 140, 140, 155, 154, 140, 139, 124, 124, 107, 108, 76, 76, 91, 92, 44, 44, 59, 60, 76, 76, 60, 60, 108, 108, 92, 92, 76, 77, 92, 92, 76, 75, 60, 60, 44, 44, 60, 60, 92, 92, 139, 140, 155, 154, 140, 140, 154, 155, 171, 170, 155, 155, 124, 123, 186, 186, 202, 202, 187, 187, 202, 202, 219, 218, 187, 187, 218, 219, 234, 235, 250];
    const yT = [2, 11, 12, 91, 92, 154, 154, 139, 139, 170, 171, 186, 187, 202, 202, 234, 234, 218, 218, 234, 234, 250, 250, 265, 266, 281, 282, 266, 265, 251, 250, 234, 234, 202, 203, 218, 219, 233, 234, 250, 251, 297, 298, 313, 312, 283, 282, 266, 266, 297, 297, 329, 330, 376, 378, 393, 392, 408, 409, 424, 426, 456, 455, 472, 472, 456, 455, 440, 440, 425, 424, 393, 392, 377, 376, 344, 345, 361, 360, 328, 329, 344, 346, 376, 377, 408, 408, 424, 425, 441, 441, 472, 472, 457, 456, 472, 472];

    const pathPoints = xT.map((x, i) => ({ x, y: yT[i] }));

    const mazeStage = document.getElementById("mazeStage");
    const mazeImg = document.getElementById("mazeImg");
    const canvas = document.getElementById("trailCanvas");
    const ctx = canvas.getContext("2d");

    const runnerSprite = document.getElementById("runnerSprite");
    const godzillaSprite = document.getElementById("godzillaSprite");

    const startBtn = document.getElementById("startBtn");
    const resetBtn = document.getElementById("resetBtn");

    const kaijuOptions = document.querySelectorAll(".kaiju-option");
    let selectedRunnerSprite = "destoroyah.png";

    const SPEED = 1;
    const CHASE_DELAY_FRAMES = 70;

    let animationId = null;
    let running = false;
    let currentSegment = 0;
    let progressOnSegment = 0;
    let scaledPoints = [];

    let runnerPosition = null;
    let godzillaPosition = null;

    let chaseHistory = [];
    let godzillaTrail = [];
    let hasShownWinPopup = false;

    function resizeCanvas() {
      canvas.width = mazeStage.clientWidth;
      canvas.height = mazeStage.clientHeight;
      buildScaledPoints();

      if (!running && scaledPoints.length > 0) {
        resetState();
        redraw();
      }
    }

    function buildScaledPoints() {
      const scaleX = mazeStage.clientWidth / ORIGINAL_WIDTH;
      const scaleY = mazeStage.clientHeight / ORIGINAL_HEIGHT;

      scaledPoints = pathPoints.map(point => ({
        x: point.x * scaleX,
        y: point.y * scaleY
      }));
    }

    function drawTrail() {
      if (godzillaTrail.length < 2) return;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(godzillaTrail[0].x, godzillaTrail[0].y);

      for (let i = 1; i < godzillaTrail.length; i++) {
        ctx.lineTo(godzillaTrail[i].x, godzillaTrail[i].y);
      }

      ctx.strokeStyle = "rgba(57, 213, 255, 0.55)";
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.shadowColor = "rgba(57, 213, 255, 0.85)";
      ctx.shadowBlur = 16;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(godzillaTrail[0].x, godzillaTrail[0].y);

      for (let i = 1; i < godzillaTrail.length; i++) {
        ctx.lineTo(godzillaTrail[i].x, godzillaTrail[i].y);
      }

      ctx.strokeStyle = "#9ff4ff";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.shadowBlur = 0;
      ctx.stroke();

      ctx.restore();
    }

    function placeSprite(sprite, position) {
      if (!position) {
        sprite.style.display = "none";
        return;
      }

      sprite.style.display = "block";
      sprite.style.left = `${position.x}px`;
      sprite.style.top = `${position.y}px`;
    }

    function updateSpriteDirection(sprite, prevX, nextX) {
      if (nextX < prevX) {
        sprite.style.transform = "translate(-50%, -50%) scaleX(-1)";
      } else {
        sprite.style.transform = "translate(-50%, -50%) scaleX(1)";
      }
    }

    function redraw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawTrail();
      placeSprite(runnerSprite, runnerPosition);
      placeSprite(godzillaSprite, godzillaPosition);
    }

    function resetState() {
      if (!scaledPoints.length) return;

      currentSegment = 0;
      progressOnSegment = 0;

      runnerPosition = { ...scaledPoints[0] };
      godzillaPosition = { ...scaledPoints[0] };

      chaseHistory = [{ ...scaledPoints[0] }];
      godzillaTrail = [{ ...scaledPoints[0] }];

      hasShownWinPopup = false;

      runnerSprite.src = selectedRunnerSprite;
      runnerSprite.style.transform = "translate(-50%, -50%) scaleX(1)";
      godzillaSprite.style.transform = "translate(-50%, -50%) scaleX(1)";
    }

    function showWinPopup() {
  if (hasShownWinPopup) return;
  hasShownWinPopup = true;

  Swal.fire({
    html: `
      <div style="text-align:center">
        <img src="godzillaGif.webp" style="
          width:260px;
          image-rendering: pixelated;
          margin-bottom: 10px;
        ">
        <h2 style="
          font-family: Orbitron;
          color:#35e0ff;
          letter-spacing:2px;
          text-shadow:0 0 10px #35e0ff;
          margin:10px 0;
        ">
          YOU CAN'T ESCAPE THE BIG G!
        </h2>
      </div>
    `,
    showConfirmButton: true,
    confirmButtonText: "PONOVI",
    background: "#02060a",
    color: "#d9feff",
    backdrop: "rgba(0,0,0,0.85)",
    allowOutsideClick: false,
    allowEscapeKey: false,
    customClass: {
      popup: "neon-popup",
      confirmButton: "neon-btn"
    }
  }).then((result) => {
    if (result.isConfirmed) {
      resetAnimation();
    }
  });
}

    function step() {
      if (!running) return;

      if (currentSegment >= scaledPoints.length - 1) {
        running = false;
        startBtn.disabled = false;
        redraw();

        setTimeout(() => {
          showWinPopup();
        }, 200);

        return;
      }

      const p1 = scaledPoints[currentSegment];
      const p2 = scaledPoints[currentSegment + 1];

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy);

      if (dist === 0) {
        currentSegment++;
        step();
        return;
      }

      const prevRunnerX = runnerPosition ? runnerPosition.x : p1.x;
      const prevGodzillaX = godzillaPosition ? godzillaPosition.x : p1.x;

      progressOnSegment += SPEED / dist;

      if (progressOnSegment >= 1) {
        runnerPosition = { x: p2.x, y: p2.y };
        currentSegment++;
        progressOnSegment = 0;
      } else {
        runnerPosition = {
          x: p1.x + dx * progressOnSegment,
          y: p1.y + dy * progressOnSegment
        };
      }

      chaseHistory.push({ ...runnerPosition });

      const delayedIndex = Math.max(0, chaseHistory.length - 1 - CHASE_DELAY_FRAMES);
      godzillaPosition = { ...chaseHistory[delayedIndex] };

      const lastTrailPoint = godzillaTrail[godzillaTrail.length - 1];
      if (
        !lastTrailPoint ||
        Math.hypot(godzillaPosition.x - lastTrailPoint.x, godzillaPosition.y - lastTrailPoint.y) > 0.5
      ) {
        godzillaTrail.push({ ...godzillaPosition });
      }

      updateSpriteDirection(runnerSprite, prevRunnerX, runnerPosition.x);
      updateSpriteDirection(godzillaSprite, prevGodzillaX, godzillaPosition.x);

      redraw();
      animationId = requestAnimationFrame(step);
    }

    function startAnimation() {
      if (running || !scaledPoints.length) return;

      resetState();
      running = true;
      startBtn.disabled = true;
      redraw();
      animationId = requestAnimationFrame(step);
    }

    function resetAnimation() {
      running = false;
      startBtn.disabled = false;

      if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
      }

      resetState();
      redraw();
    }

    kaijuOptions.forEach(option => {
      option.addEventListener("click", () => {
        if (running) return;

        kaijuOptions.forEach(btn => btn.classList.remove("active"));
        option.classList.add("active");

        selectedRunnerSprite = option.dataset.sprite;
        runnerSprite.src = selectedRunnerSprite;
      });
    });

    startBtn.addEventListener("click", startAnimation);
    resetBtn.addEventListener("click", resetAnimation);
    window.addEventListener("resize", resizeCanvas);

    mazeImg.addEventListener("load", () => {
      resizeCanvas();
    });

    if (mazeImg.complete) {
      resizeCanvas();
    }