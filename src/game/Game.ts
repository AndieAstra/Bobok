import * as THREE from "three";
import { GameAudio } from "./Audio";
import {
  EXTRA_LIFE_SCORE,
  ROW,
  SCORE,
  START_LIVES,
  TIME_LIMIT,
} from "./constants";
import { Frog } from "./Frog";
import { HomeSystem } from "./Homes";
import { Input } from "./Input";
import { RiverSystem } from "./River";
import { TrafficSystem } from "./Traffic";
import type { Dir, GamePhase } from "./types";
import { createWorld } from "./World";

const HIGH_KEY = "frogger3d-high";

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private input = new Input();
  private audio = new GameAudio();

  private frog: Frog;
  private traffic: TrafficSystem;
  private river: RiverSystem;
  private homes: HomeSystem;

  private phase: GamePhase = "title";
  private score = 0;
  private high = Number(localStorage.getItem(HIGH_KEY) ?? 0);
  private lives = START_LIVES;
  private level = 1;
  private timeLeft = TIME_LIMIT;
  private maxRowReached = 0;
  private nextExtraLife = EXTRA_LIFE_SCORE;
  private messageTimer = 0;
  private phaseTimer = 0;
  private waterMat: THREE.MeshStandardMaterial | null = null;
  private anim = 0;

  private el = {
    score: document.getElementById("score")!,
    level: document.getElementById("level")!,
    high: document.getElementById("high")!,
    lives: document.getElementById("lives")!,
    timer: document.getElementById("timer-fill")!,
    overlay: document.getElementById("overlay")!,
    startBtn: document.getElementById("start-btn")!,
    message: document.getElementById("message")!,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(0, 11.5, -7.2);

    const world = createWorld(this.scene);
    this.waterMat = world.water.material as THREE.MeshStandardMaterial;

    this.frog = new Frog(this.scene);
    this.traffic = new TrafficSystem(this.scene);
    this.river = new RiverSystem(this.scene);
    this.homes = new HomeSystem(this.scene);

    this.el.high.textContent = String(this.high);
    this.el.startBtn.addEventListener("click", () => void this.begin());
    window.addEventListener("resize", this.onResize);

    this.traffic.reset(1);
    this.river.reset(1);
    this.homes.reset();
    this.updateHUD();
    this.loop();
  }

  private async begin(): Promise<void> {
    await this.audio.unlock();
    this.audio.startMusic();
    this.restoreTitleChrome();
    this.el.overlay.classList.add("hidden");
    this.score = 0;
    this.lives = START_LIVES;
    this.level = 1;
    this.nextExtraLife = EXTRA_LIFE_SCORE;
    this.startLevel();
    this.phase = "playing";
    this.spawnFrog();
  }

  private startLevel(): void {
    this.traffic.reset(this.level);
    this.river.reset(this.level);
    this.homes.reset();
    this.timeLeft = Math.max(30, TIME_LIMIT - (this.level - 1) * 1.2);
    this.maxRowReached = 0;
    this.updateHUD();
  }

  private spawnFrog(): void {
    this.frog.reset();
    this.input.clear();
    this.timeLeft = Math.max(30, TIME_LIMIT - (this.level - 1) * 1.2);
    this.maxRowReached = 0;
    this.phase = "playing";
    this.updateHUD();
  }

  private loop = (): void => {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.anim += dt;

    this.traffic.update(dt);
    this.river.update(dt);
    this.homes.update(dt, this.level);

    if (this.waterMat) {
      this.waterMat.opacity = 0.82 + Math.sin(this.anim * 1.3) * 0.04;
    }

    if (this.phase === "playing") {
      this.updatePlaying(dt);
    } else if (this.phase === "dying" || this.phase === "home" || this.phase === "levelclear") {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.afterPhase();
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0) this.el.message.classList.add("hidden");
    }
  };

  private updatePlaying(dt: number): void {
    const dir = this.input.consume();
    if (dir) this.handleHop(dir);

    const { landed, forward } = this.frog.update(dt);

    if (landed) {
      if (forward && this.frog.row > this.maxRowReached) {
        // Score per forward hop toward a new max row (classic-style)
        const steps = this.frog.row - this.maxRowReached;
        this.addScore(SCORE.FORWARD * steps);
        this.maxRowReached = this.frog.row;
      }
      this.resolveLanding();
    }

    if (this.phase !== "playing") return;

    // Ride platforms
    if (this.frog.row >= ROW.RIVER_1 && this.frog.row <= ROW.RIVER_5 && !this.frog.hopping) {
      if (this.river.alligatorMouthAt(this.frog.x, this.frog.row)) {
        this.kill("alligator");
        return;
      }
      const plat = this.river.platformAt(this.frog.x, this.frog.row);
      if (!plat) {
        this.kill("drown");
        return;
      }
      this.frog.ride(plat);
      if ((plat.diveProgress ?? 0) > 0.85) {
        this.kill("drown");
        return;
      }
      if (this.river.ladyNearby(this.frog.x, this.frog.row) && !this.frog.carryingLady) {
        if (this.river.takeLady()) {
          this.frog.attachLady();
          this.audio.lady();
        }
      }
    } else {
      this.frog.ride(null);
    }

    if (this.frog.offscreen) {
      this.kill("edge");
      return;
    }

    if (
      this.frog.row >= ROW.ROAD_1 &&
      this.frog.row <= ROW.ROAD_5 &&
      !this.frog.hopping &&
      this.traffic.hitsFrog(this.frog.x, this.frog.z)
    ) {
      this.kill("car");
      return;
    }

    if (this.frog.row === ROW.MEDIAN && this.river.snakeHits(this.frog.x, this.frog.z)) {
      this.kill("snake");
      return;
    }

    this.timeLeft -= dt;
    this.updateTimerBar();
    if (this.timeLeft <= 0) {
      this.kill("time");
    }
  }

  private handleHop(dir: Dir): void {
    if (this.frog.tryHop(dir)) this.audio.hop();
  }

  private resolveLanding(): void {
    const { row, x } = this.frog;

    if (row === ROW.HOME) {
      const result = this.homes.tryEnter(x);
      if (!result.ok) {
        this.kill(result.reason === "alligator" ? "alligator" : "home");
        return;
      }
      this.onHome(result.fly);
      return;
    }

    if (row >= ROW.RIVER_1 && row <= ROW.RIVER_5) {
      if (this.river.alligatorMouthAt(x, row)) {
        this.kill("alligator");
        return;
      }
      const plat = this.river.platformAt(x, row);
      if (!plat) {
        this.kill("drown");
        return;
      }
      this.frog.ride(plat);
      // Snap onto platform horizontally a bit
      this.frog.x = x;
    }

    if (row >= ROW.ROAD_1 && row <= ROW.ROAD_5 && this.traffic.hitsFrog(this.frog.x, this.frog.z)) {
      this.kill("car");
    }
  }

  private onHome(gotFly: boolean): void {
    this.phase = "home";
    this.frog.mesh.visible = false;
    this.audio.home();

    let gained = SCORE.HOME;
    // Time bonus: 10 points per remaining half-second
    const halfSecs = Math.floor(this.timeLeft * 2);
    gained += halfSecs * SCORE.TIME_HALF_SEC;

    if (gotFly) {
      gained += SCORE.FLY;
      this.audio.fly();
      this.showMessage("FLY BONUS!", "success");
    }
    if (this.frog.carryingLady) {
      gained += SCORE.LADY;
      this.showMessage("LADY FROG!", "success");
    }

    this.addScore(gained);

    if (this.homes.allFilled()) {
      this.phase = "levelclear";
      this.phaseTimer = 2.2;
      this.addScore(SCORE.LEVEL);
      this.audio.levelClear();
      this.showMessage("LEVEL CLEAR!", "success");
    } else {
      this.phaseTimer = 1.1;
      if (!gotFly && !this.frog.carryingLady) this.showMessage("HOME!", "success");
    }
  }

  private kill(reason: string): void {
    if (this.phase !== "playing") return;
    this.phase = "dying";
    this.phaseTimer = 1.15;
    this.frog.ride(null);

    if (reason === "car") this.audio.squash();
    else if (reason === "drown") this.audio.splash();
    else this.audio.die();

    const labels: Record<string, string> = {
      car: "SQUASHED!",
      drown: "SPLASH!",
      time: "TIME UP!",
      edge: "OUT OF BOUNDS!",
      alligator: "CHOMP!",
      snake: "SNAKE!",
      home: "MISS!",
      occupied: "OCCUPIED!",
    };
    this.showMessage(labels[reason] ?? "OUCH!", "danger");

    // Death hop animation
    this.frog.mesh.scale.setScalar(0.01);
    window.setTimeout(() => {
      this.frog.mesh.scale.setScalar(1);
      this.frog.mesh.visible = false;
    }, 200);
  }

  private afterPhase(): void {
    if (this.phase === "dying") {
      this.lives -= 1;
      this.updateHUD();
      if (this.lives <= 0) {
        this.gameOver();
        return;
      }
      this.spawnFrog();
      this.frog.mesh.visible = true;
      return;
    }

    if (this.phase === "levelclear") {
      this.level += 1;
      this.startLevel();
      this.spawnFrog();
      this.frog.mesh.visible = true;
      this.showMessage(`LEVEL ${this.level}`, "success");
      return;
    }

    if (this.phase === "home") {
      this.spawnFrog();
      this.frog.mesh.visible = true;
    }
  }

  private gameOver(): void {
    this.phase = "gameover";
    this.audio.gameOver();
    this.audio.stopMusic();
    this.showMessage("GAME OVER", "danger");
    this.el.overlay.classList.remove("hidden");
    const panel = this.el.overlay.querySelector(".panel")!;
    panel.querySelector("h1")!.textContent = "GAME OVER";
    panel.querySelector(".tagline")!.textContent = `Score ${this.score} · Level ${this.level}`;
    this.el.startBtn.textContent = "Play Again";
  }

  private restoreTitleChrome(): void {
    const panel = this.el.overlay.querySelector(".panel")!;
    panel.querySelector("h1")!.textContent = "3D FROGGER";
    panel.querySelector(".tagline")!.textContent =
      "Cross the road. Ride the river. Fill every home.";
  }

  private addScore(n: number): void {
    this.score += n;
    if (this.score > this.high) {
      this.high = this.score;
      localStorage.setItem(HIGH_KEY, String(this.high));
    }
    if (this.score >= this.nextExtraLife) {
      this.lives += 1;
      this.nextExtraLife += EXTRA_LIFE_SCORE;
      this.audio.extraLife();
      this.showMessage("EXTRA LIFE!", "success");
    }
    this.updateHUD();
  }

  private updateHUD(): void {
    this.el.score.textContent = String(this.score);
    this.el.level.textContent = String(this.level);
    this.el.high.textContent = String(this.high);
    this.el.lives.innerHTML = "";
    const slots = Math.max(START_LIVES, this.lives);
    for (let i = 0; i < slots; i++) {
      const d = document.createElement("div");
      d.className = "life" + (i < this.lives ? "" : " empty");
      this.el.lives.appendChild(d);
    }
    this.updateTimerBar();
  }

  private updateTimerBar(): void {
    const maxT = Math.max(30, TIME_LIMIT - (this.level - 1) * 1.2);
    const pct = Math.max(0, this.timeLeft / maxT);
    this.el.timer.style.transform = `scaleX(${pct})`;
  }

  private showMessage(text: string, kind: "success" | "danger"): void {
    this.el.message.textContent = text;
    this.el.message.className = `message ${kind}`;
    this.messageTimer = 1.2;
  }

  private updateCamera(dt: number): void {
    // Tilted third-person overview that keeps start bank through homes in frame
    const targetX = this.frog.x * 0.22;
    const targetY = 11.5;
    const targetZ = this.frog.z - 7.2;
    const k = 1 - Math.pow(0.0008, dt);
    this.camera.position.x += (targetX - this.camera.position.x) * k;
    this.camera.position.y += (targetY - this.camera.position.y) * k;
    this.camera.position.z += (targetZ - this.camera.position.z) * k;
    this.camera.lookAt(this.frog.x * 0.15, 0.1, this.frog.z + 3.8);
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };
}
