import "./style.css";
import { Game } from "./game/Game";

const canvas = document.getElementById("game-canvas");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Canvas not found");
}

new Game(canvas);
